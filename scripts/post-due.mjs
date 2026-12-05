#!/usr/bin/env node
// Posts every due item in a queue folder to LinkedIn. Run by .github/workflows/post-linkedin.yml.
//
//   node scripts/post-due.mjs <queueDir>
//
// Queue item (queue/<slug>.json, written by the content pipeline on branch content-assets):
//   { "id": "<vault path>", "text": "...", "images": ["https://..."], "post_at": "2026-12-07T09:40:00+05:30",
//     "status": "pending" }
// After a run the item gets status "posted" (+ post_urn, post_url, posted_at) or "failed" (+ error, attempts).
// A failed item is retried on later runs up to 3 attempts, unless LinkedIn rejected the token.
// queue/_status.json records the last run so the pipeline can spot an expired token.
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

async function main() {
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
    // Checks the token and finds an active API version without posting anything.
    await li(`${API}/rest/images?action=initializeUpload`, { method: "POST", headers: headers({ "Content-Type": "application/json" }),
      body: JSON.stringify({ initializeUploadRequest: { owner: author } }) });
    console.log(`probe ok: token works, API version ${version} is active`);
    return;
  }
  await fs.mkdir(dir, { recursive: true });
  const now = Date.now();
  const status = { last_run: new Date().toISOString(), posted: [], failed: [], token_ok: true,
    token_expires: expiresAt ? new Date(expiresAt).toISOString().slice(0, 10) : null, api_version: null, gave_up: [] };
  if (expiresAt && expiresAt < now) status.token_ok = false;
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json") && !f.startsWith("_"));

  for (const f of files) {
    const p = path.join(dir, f);
    const item = JSON.parse(await fs.readFile(p, "utf8"));
    const retry = item.status === "failed" && (item.attempts || 0) < MAX_ATTEMPTS && !item.auth_error;
    if (!(item.status === "pending" || retry)) continue;
    if (!(Date.parse(item.post_at) <= now)) continue;
    try {
      const urn = await publish(item);
      Object.assign(item, { status: "posted", post_urn: urn, post_url: `https://www.linkedin.com/feed/update/${urn}/`, posted_at: new Date().toISOString(), error: null });
      status.posted.push(f);
      console.log(`posted ${f} -> ${item.post_url}`);
    } catch (e) {
      item.attempts = (item.attempts || 0) + 1;
      Object.assign(item, { status: "failed", error: String(e.message || e), auth_error: e instanceof AuthError });
      status.failed.push(f);
      if (e instanceof AuthError) status.token_ok = false;
      if (item.auth_error || item.attempts >= MAX_ATTEMPTS) status.gave_up.push(f);
      console.error(`failed ${f}: ${item.error}`);
    }
    await fs.writeFile(p, JSON.stringify(item, null, 2) + "\n");
    if (!status.token_ok) break;
  }
  status.api_version = version;
  await fs.writeFile(path.join(dir, "_status.json"), JSON.stringify(status, null, 2) + "\n");
  // A red run makes GitHub email the repo owner: only when an item is given up on or the token is dead.
  if (status.gave_up.length || !status.token_ok) {
    console.error(`::error::LinkedIn posting gave up on: ${status.gave_up.join(", ") || "(token)"}. See queue/*.json "error".`);
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
