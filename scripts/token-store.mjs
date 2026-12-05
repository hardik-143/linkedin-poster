// Encrypted LinkedIn token kept in the repo (branch content-assets, auth/token.enc).
// AES-256-GCM with a key derived from the LINKEDIN_TOKEN_KEY secret, so the public
// repo only ever holds ciphertext. auth/token-meta.json (plain) holds just the expiry
// date, so the content pipeline can warn before it runs out.
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const keyFrom = (pass) => crypto.scryptSync(pass, "linkedin-poster/token-store/v1", 32);

export async function saveToken(dir, pass, data) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", keyFrom(pass), iv);
  const body = Buffer.concat([c.update(JSON.stringify(data), "utf8"), c.final()]);
  const blob = Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "token.enc"), blob + "\n");
  await fs.writeFile(
    path.join(dir, "token-meta.json"),
    JSON.stringify({ expires: new Date(data.expires_at).toISOString().slice(0, 10), renewed: new Date().toISOString().slice(0, 10) }, null, 2) + "\n",
  );
}

export async function loadToken(dir, pass) {
  const raw = Buffer.from((await fs.readFile(path.join(dir, "token.enc"), "utf8")).trim(), "base64");
  const d = crypto.createDecipheriv("aes-256-gcm", keyFrom(pass), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8"));
}
