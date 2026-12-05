#!/usr/bin/env node
// Posts every due LinkedIn note from the Obsidian vault. Run by .github/workflows/post-linkedin.yml.
//
//   node scripts/post-due.mjs <statusDir>
//
// The queue is the vault itself ("Content Pipeline/Queue/*.md", reached through the vault MCP server with
// VAULT_TOKEN). A note with type: linkedin, status: scheduled and post_date/post_time (IST) in the past is posted
// (text between <!-- post:start --> and <!-- post:end -->, plus the cover image). The note then gets
// status: posted + linkedin_url + posted_at, or post_error + post_attempts (status: failed after 3 tries).
// <statusDir>/_status.json records the last run.
//
// Token: auth/token.enc (written by the "LinkedIn login" workflow, decrypted with the LINKEDIN_TOKEN_KEY secret),
// or LINKEDIN_ACCESS_TOKEN + LINKEDIN_PERSON_URN env as an override. LINKEDIN_API_VERSION optional (YYYYMM).

import fs from "node:fs/promises";
import path from "node:path";
import { loadToken } from "./token-store.mjs";

const API = "https://api.linkedin.com";
let token = process.env.LINKEDIN_ACCESS_TOKEN;
let author = process.env.LINKEDIN_PERSON_URN;
let expiresAt = null;
// LinkedIn retires each monthly API version after about a year and answers 426 NONEXISTENT_VERSION.
// Start from last month (or LINKEDIN_API_VERSION) and step back a month at a time until one is active.
const monthsAgo = (n) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - n); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`; };
const stepBack = (v) => { const d = new Date(Date.UTC(+v.slice(0, 4), +v.slice(4, 6) - 2, 1)); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}`; };
let version = process.env.LINKEDIN_API_VERSION || monthsAgo(1);
const dir = process.argv[2] || "queue";
const MAX_ATTEMPTS = 3;

const headers = (extra = {}) => ({
  Authorization: `Bearer ${token}`,
  "LinkedIn-Version": version,
  "X-Restli-Protocol-Version": "2.0.0",
  ...extra,
});

class AuthError extends Error {}

async function li(url, init) {
  let res = await fetch(url, init);
  for (let tries = 0; res.status === 426 && url.startsWith(API) && tries < 12; tries++) {
    const body = await res.text();
    if (!body.includes("NONEXISTENT_VERSION")) throw new Error(`LinkedIn 426 on ${url.replace(API, "")}: ${body.slice(0, 400)}`);
    const old = version; version = stepBack(version);
    console.log(`LinkedIn API version ${old} is not active; trying ${version}`);
    res = await fetch(url, { ...init, headers: { ...init?.headers, "LinkedIn-Version": version } });
  }
  if (res.status === 401) throw new AuthError(`LinkedIn rejected the token (401). Reconnect and update LINKEDIN_ACCESS_TOKEN.`);
  if (!res.ok) throw new Error(`LinkedIn ${res.status} on ${url.replace(API, "")}: ${(await res.text()).slice(0, 400)}`);
  return res;
}

async function uploadImage(url) {
  const img = await fetch(url);
  if (!img.ok) throw new Error(`Could not download image ${url}: ${img.status}`);
  const bytes = Buffer.from(await img.arrayBuffer());
  const init = await li(`${API}/rest/images?action=initializeUpload`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify({ initializeUploadRequest: { owner: author } }),
  });
  const { value } = await init.json();
  await li(value.uploadUrl, { method: "PUT", headers: { "Content-Type": img.headers.get("content-type") || "image/png" }, body: bytes });
  for (let i = 0; i < 15; i++) {
    const st = await (await li(`${API}/rest/images/${encodeURIComponent(value.image)}`, { headers: headers() })).json();
    if (st.status === "AVAILABLE") return value.image;
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error(`Image ${value.image} did not finish processing`);
}

async function publish(item) {
  if (/\[/.test(item.text)) throw new Error("Text still contains [ ] placeholder brackets; refusing to post.");
  if (item.text.length > 3000) throw new Error(`Text is ${item.text.length} characters; LinkedIn allows 3000.`);
  const ids = [];
  for (const url of item.images || []) ids.push(await uploadImage(url));
  const content = ids.length === 0 ? undefined : ids.length === 1 ? { media: { id: ids[0] } } : { multiImage: { images: ids.map((id) => ({ id })) } };
  const res = await li(`${API}/rest/posts`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify({
      author,
      commentary: escapeLittleText(item.text),
      visibility: "PUBLIC",
      distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
      ...(content ? { content } : {}),
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false,
    }),
  });
  const urn = res.headers.get("x-restli-id") || res.headers.get("x-linkedin-id");
  if (!urn) throw new Error("LinkedIn accepted the post but returned no id");
  return urn;
}

// The Posts API reads commentary as "little text": these characters must be escaped or the text is cut/garbled.
// Hashtags become {hashtag|\#|tag} so they stay clickable.
function escapeLittleText(s) {
  return s
    .replace(/[\\|{}@\[\]()<>#*_~]/g, (c) => "\\" + c)
    .replace(/\\#([\p{L}\p{N}\\_]+)/gu, (_, tag) => `{hashtag|\\#|${tag.replace(/\\_/g, "_")}}`);
}

/* ---------- vault (the queue) ---------- */
// The vault is the only queue: a LinkedIn note in "Content Pipeline/Queue" with status "scheduled" and a
// post_date/post_time (IST) that has passed gets posted, and the result is written back into the same note.
const VAULT_URL = process.env.VAULT_URL || "https://vault-mcp.dhardik1430.workers.dev/mcp";
const QDIR = "Content Pipeline/Queue";

async function vault(name, args) {
  const res = await fetch(VAULT_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.VAULT_TOKEN}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }),
  });
  if (res.status === 401 || res.status === 403) throw new AuthError(`The vault refused VAULT_TOKEN (${res.status}).`);
  if (!res.ok) throw new Error(`Vault ${res.status} on ${name}`);
  const j = await res.json();
  if (j.error) throw new Error(`Vault ${name}: ${j.error.message}`);
  const text = (j.result?.content || []).map((c) => c.text || "").join("\n");
  if (j.result?.isError) throw new Error(`Vault ${name}: ${text}`);
  return text;
}

function parseNote(raw) {
  const s = raw.replace(/^<!--[^\n]*-->\n/, "");
  const m = s.match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) return null;
  const fm = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  const a = s.indexOf("<!-- post:start -->"), b = s.indexOf("<!-- post:end -->");
  const text = a >= 0 && b > a ? s.slice(a + "<!-- post:start -->".length, b).trim() : "";
  return { block: m[0], fmText: m[1], fm, text };
}

// Sets frontmatter keys (null removes one) in a single guarded edit; fails if the note changed meanwhile.
async function setFields(p, changes) {
  const note = parseNote(await vault("vault_read", { path: p }));
  let lines = note.fmText.split("\n");
  for (const [k, v] of Object.entries(changes)) {
    const i = lines.findIndex((l) => l.startsWith(k + ":"));
    if (v === null) { if (i >= 0) lines.splice(i, 1); continue; }
    const line = `${k}: ${String(v).replace(/\n/g, " ")}`;
    if (i >= 0) lines[i] = line; else lines.push(line);
  }
  await vault("vault_edit", { path: p, old_text: note.block, new_text: `---\n${lines.join("\n")}\n---\n` });
}

async function main() {
  if (!process.env.VAULT_TOKEN) throw new Error("Missing the VAULT_TOKEN secret: the poster reads scheduled posts from the vault.");
  if ((!token || !author) && process.env.LINKEDIN_TOKEN_KEY) {
    try {
      const t = await loadToken(process.env.AUTH_DIR || "auth", process.env.LINKEDIN_TOKEN_KEY);
      token = t.access_token; author = t.person_urn; expiresAt = t.expires_at;
    } catch (e) {
      throw new Error(`No usable token in auth/token.enc (${e.code === "ENOENT" ? "not created yet: run the LinkedIn login workflow" : "cannot decrypt: LINKEDIN_TOKEN_KEY changed?"}).`);
    }
  }
  if (!token || !author) throw new Error("No LinkedIn token: run the 'LinkedIn login' workflow (and set the LINKEDIN_TOKEN_KEY secret).");

  if (process.env.PROBE) {
    // Checks the LinkedIn token, the API version and the vault, without posting anything.
    await li(`${API}/rest/images?action=initializeUpload`, { method: "POST", headers: headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({ initializeUploadRequest: { owner: author } }) });
    const n = (await vault("vault_list", { folder: QDIR })).split("\n").filter((l) => l.endsWith(".md")).length;
    console.log(`probe ok: token works, API version ${version} is active, vault reachable (${n} queue notes)`);
    return;
  }

  const now = Date.now();
  const status = { last_run: new Date().toISOString(), posted: [], failed: [], gave_up: [], token_ok: true,
    token_expires: expiresAt ? new Date(expiresAt).toISOString().slice(0, 10) : null, api_version: null };
  if (expiresAt && expiresAt < now) status.token_ok = false;

  const files = (await vault("vault_list", { folder: QDIR })).split("\n").map((l) => l.trim()).filter((l) => l.endsWith(".md"));
  for (const f of files) {
    if (!status.token_ok) break;
    const p = `${QDIR}/${f}`;
    const note = parseNote(await vault("vault_read", { path: p }));
    if (!note || note.fm.type !== "linkedin" || note.fm.status !== "scheduled") continue;
    const due = Date.parse(`${note.fm.post_date}T${(note.fm.post_time || "09:40").slice(0, 5)}:00+05:30`);
    if (!(due <= now)) continue;
    const item = { text: note.text, images: /^https:\/\//.test(note.fm.cover || "") && note.fm.linkedin_media !== "none" ? [note.fm.cover] : [] };

    // Claim it first, so a crash after LinkedIn accepts the post can never post it twice.
    try { await setFields(p, { status: "posting" }); } catch (e) { console.error(`skipped ${f}: could not claim it (${e.message})`); continue; }
    try {
      const urn = await publish(item);
      const url = `https://www.linkedin.com/feed/update/${urn}/`;
      await setFields(p, { status: "posted", linkedin_url: url, posted_at: new Date().toISOString(), logged: "false", post_error: null, post_attempts: null });
      status.posted.push(f);
      console.log(`posted ${f} -> ${url}`);
    } catch (e) {
      const attempts = (+note.fm.post_attempts || 0) + 1;
      const giveUp = e instanceof AuthError || attempts >= MAX_ATTEMPTS || /placeholder|3000/.test(e.message);
      const err = String(e.message || e).replace(/"/g, "'").slice(0, 300);
      await setFields(p, { status: giveUp ? "failed" : "scheduled", post_error: `"${err}"`, post_attempts: attempts })
        .catch((w) => console.error(`could not record the failure in ${f}: ${w.message}`));
      status.failed.push(f);
      if (giveUp) status.gave_up.push(f);
      if (e instanceof AuthError) status.token_ok = false;
      console.error(`failed ${f} (attempt ${attempts}): ${err}`);
    }
  }

  status.api_version = version;
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "_status.json"), JSON.stringify(status, null, 2) + "\n");
  // A red run makes GitHub email the repo owner: only when a post is given up on or the token is dead.
  if (status.gave_up.length || !status.token_ok) {
    console.error(`::error::LinkedIn posting gave up on: ${status.gave_up.join(", ") || "(token)"}. The error is in each note's post_error.`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
