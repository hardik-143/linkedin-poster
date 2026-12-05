#!/usr/bin/env node
// Run by .github/workflows/linkedin-login.yml. Exchanges a LinkedIn authorization code
// for an access token, looks up the member id, and stores both encrypted in auth/.
//
// Env: LINKEDIN_CODE (workflow input), LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET,
//      LINKEDIN_TOKEN_KEY (secrets), LINKEDIN_REDIRECT_URI (must match the app's Auth tab).
// Never prints the token.
import { saveToken } from "./token-store.mjs";

const { LINKEDIN_CODE, LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_TOKEN_KEY } = process.env;
const redirectUri = process.env.LINKEDIN_REDIRECT_URI || "https://github.com/hardik-143/linkedin-poster";
const dir = process.argv[2] || "auth";

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

if (!LINKEDIN_CLIENT_ID || !LINKEDIN_CLIENT_SECRET || !LINKEDIN_TOKEN_KEY) fail("Missing secrets: LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET and LINKEDIN_TOKEN_KEY are all required.");
// Accept either the bare code or the whole address-bar URL.
let code = (LINKEDIN_CODE || "").trim();
if (code.startsWith("http")) code = new URL(code).searchParams.get("code") || "";
if (!code) fail("No code given. Paste the code (or the whole URL LinkedIn sent you to).");

const res = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri, client_id: LINKEDIN_CLIENT_ID, client_secret: LINKEDIN_CLIENT_SECRET }),
});
const tok = await res.json();
if (!res.ok || !tok.access_token) fail(`LinkedIn refused the code (${res.status}: ${tok.error || ""} ${tok.error_description || ""}). Codes expire after a few minutes and work once: sign in again and paste the new one.`);

const me = await (await fetch("https://api.linkedin.com/v2/userinfo", { headers: { Authorization: `Bearer ${tok.access_token}` } })).json();
if (!me.sub) fail("Got a token but could not read your LinkedIn member id. Check that the app has 'Sign In with LinkedIn using OpenID Connect'.");

const expires_at = Date.now() + tok.expires_in * 1000;
await saveToken(dir, LINKEDIN_TOKEN_KEY, { access_token: tok.access_token, person_urn: `urn:li:person:${me.sub}`, expires_at });
console.log(`Connected. Token stored encrypted in ${dir}/token.enc; it expires ${new Date(expires_at).toISOString().slice(0, 10)}.`);
