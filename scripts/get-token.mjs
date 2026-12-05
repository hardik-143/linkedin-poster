#!/usr/bin/env node
// One-shot LinkedIn login that prints the values for the GitHub Actions secrets.
// No dependencies, no database: works on any Node >= 18 (including Node 26).
//
//   node scripts/get-token.mjs        (or: pnpm get-token)
//
// Reads LINKEDIN_CLIENT_ID / LINKEDIN_CLIENT_SECRET from .env (or the environment).
// The app's Auth tab must list the redirect URL http://localhost:4790/auth/linkedin/callback.
// Nothing is written to disk; copy the printed values into GitHub and close the terminal.

import http from "node:http";
import fs from "node:fs";
import crypto from "node:crypto";
import { exec } from "node:child_process";

if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const clientId = process.env.LINKEDIN_CLIENT_ID;
const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;
const redirectUri = process.env.LINKEDIN_REDIRECT_URI || "http://localhost:4790/auth/linkedin/callback";
if (!clientId || !clientSecret) {
  console.error("Set LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in .env first.");
  process.exit(1);
}

const state = crypto.randomBytes(16).toString("hex");
const authUrl = new URL("https://www.linkedin.com/oauth/v2/authorization");
authUrl.search = new URLSearchParams({
  response_type: "code",
  client_id: clientId,
  redirect_uri: redirectUri,
  scope: "openid profile w_member_social",
  state,
}).toString();

const port = Number(new URL(redirectUri).port || 80);
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, redirectUri);
  if (url.pathname !== new URL(redirectUri).pathname) { res.writeHead(404).end(); return; }
  const send = (msg) => { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(`<p style="font:16px system-ui">${msg}</p>`); };
  try {
    if (url.searchParams.get("state") !== state) throw new Error("State mismatch; start again.");
    if (url.searchParams.get("error")) throw new Error(url.searchParams.get("error_description") || url.searchParams.get("error"));
    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code: url.searchParams.get("code"), redirect_uri: redirectUri, client_id: clientId, client_secret: clientSecret }),
    });
    const tok = await tokenRes.json();
    if (!tokenRes.ok) throw new Error(`Token exchange failed: ${JSON.stringify(tok)}`);
    const me = await (await fetch("https://api.linkedin.com/v2/userinfo", { headers: { Authorization: `Bearer ${tok.access_token}` } })).json();
    if (!me.sub) throw new Error(`Could not read your profile id: ${JSON.stringify(me)}`);
    const expires = new Date(Date.now() + tok.expires_in * 1000).toISOString().slice(0, 10);
    send(`Connected as ${String(me.name || "").replace(/[<>&]/g, "")}. Go back to the terminal.`);
    console.log("\nAdd these as GitHub Actions secrets on hardik-143/linkedin-poster");
    console.log("(Settings -> Secrets and variables -> Actions -> New repository secret):\n");
    console.log("LINKEDIN_ACCESS_TOKEN");
    console.log(tok.access_token);
    console.log("\nLINKEDIN_PERSON_URN");
    console.log(`urn:li:person:${me.sub}`);
    console.log(`\nToken expires: ${expires}. Run this again before then and update the secret.\n`);
  } catch (e) {
    send(`Failed: ${String(e.message).replace(/[<>&]/g, "")}`);
    console.error(e.message);
    process.exitCode = 1;
  }
  server.close();
});

server.listen(port, () => {
  console.log(`Opening LinkedIn sign-in... if no browser opens, visit:\n${authUrl}\n`);
  const opener = process.platform === "darwin" ? "open" : process.platform === "win32" ? "start" : "xdg-open";
  exec(`${opener} "${authUrl}"`);
});
