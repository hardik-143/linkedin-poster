/**
 * Prints the values GitHub Actions needs to post on your behalf.
 *
 *   pnpm export-token
 *
 * Run it after "Connect LinkedIn" in the local dashboard. Copy the two values
 * into GitHub: repo Settings -> Secrets and variables -> Actions -> New
 * repository secret. Never commit or paste them anywhere else.
 */
import { getPlatformToken } from "./db";

const token = getPlatformToken("linkedin");
if (!token) {
  console.error("No LinkedIn token yet. Run `pnpm dev`, open http://localhost:4790 and click Connect LinkedIn first.");
  process.exit(1);
}

const expires = new Date(token.expiresAt);
const daysLeft = Math.floor((token.expiresAt - Date.now()) / 86_400_000);

console.log("\nAdd these as GitHub Actions secrets on hardik-143/linkedin-poster:\n");
console.log("LINKEDIN_ACCESS_TOKEN");
console.log(token.accessToken);
console.log("\nLINKEDIN_PERSON_URN");
console.log(token.accountId);
console.log(`\nToken expires: ${expires.toISOString().slice(0, 10)} (${daysLeft} days from now).`);
console.log("LinkedIn gives personal apps no refresh token: reconnect and run this again before that date.\n");
