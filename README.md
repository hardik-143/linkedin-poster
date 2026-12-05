# linkedin-poster

A self-hosted LinkedIn poster: post immediately or schedule for later, with a
small dashboard UI. Runs entirely on your machine. Talks directly to
LinkedIn's own Posts API with no third-party scheduler in the loop.

## Why this exists, and the one thing to know going in

LinkedIn's API has no native scheduling. There is no `scheduledPublishTime`
field. Scheduling here works by storing the post locally in SQLite and a
background loop (`src/scheduler.ts`) checks every 30 seconds for posts whose
time has come, then publishes them. **That means this process has to be
running at the moment a scheduled post is due.** If your laptop is asleep or
the process isn't running, that post just waits. It'll publish the next time
the process is up and checks in.

## 1. Create the LinkedIn app

1. Go to <https://www.linkedin.com/developers/apps> and create an app.
   You'll need to associate it with a LinkedIn Company Page you administer.
2. On the app's **Products** tab, request:
   - **Sign In with LinkedIn using OpenID Connect** for `openid` and `profile`
   - **Share on LinkedIn** for `w_member_social`
3. On the **Auth** tab, add this exact redirect URL:
   `http://localhost:4790/auth/linkedin/callback`
4. Copy the **Client ID** and **Client Secret** from the Auth tab.

## 2. Configure

```bash
cp .env.example .env
```

Fill in `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET`. Everything else in
`.env.example` has a sensible default for local use.

## 3. Install and run

```bash
pnpm install
pnpm run dev
```

Open <http://localhost:4790>. Click **Connect LinkedIn**, authorize, and
you're back on the dashboard.

## 4. Using it

- **Post now**: write your text, optionally attach 1-9 images, click
  **Post now**.
- **Schedule**: switch to "Schedule for later", pick a date/time, click
  **Schedule post**.
- **Cancel**: any post still in `Scheduled` status has a Cancel button.
- Failed posts show the raw error LinkedIn returned.

## Known constraints

- LinkedIn limits post text to 3000 characters.
- Access tokens expire in 60 days, refresh tokens in 365. The app refreshes
  access tokens automatically when they're within five minutes of expiring.
- Images go through LinkedIn's async pipeline. Upload, then a short poll until
  LinkedIn reports the image `AVAILABLE`, then it's safe to reference in a post.
- `LINKEDIN_API_VERSION` in `.env` is a year-month string. If calls start
  failing with a version-related error, bump this.

## Project structure

```
src/
  config.ts     env loading
  db.ts         SQLite schema + queries
  linkedin.ts   OAuth, token refresh, image upload, post creation
  scheduler.ts  the background loop that fires due posts
  routes.ts     Express routes (auth callback, /api/posts, /api/status)
  server.ts     entry point
public/
  index.html / styles.css / app.js   the dashboard, no build step
```

## Posting from GitHub Actions (nothing runs on your computer)

`.github/workflows/post-linkedin.yml` runs every 15 minutes (`scripts/post-due.mjs`, no dependencies). It reads the
Obsidian vault through the vault MCP server (secret `VAULT_TOKEN`), posts every note in `Content Pipeline/Queue` with
`type: linkedin`, `status: scheduled` and a `post_date`/`post_time` (IST) in the past, and writes `status: posted` +
`linkedin_url` (or `post_error`, and `status: failed` after 3 tries) back into the note. The run turns red when it gives
up on a post or the token is dead. `queue/_status.json` on branch `content-assets` records the last run (`token_ok`,
`token_expires`, `api_version`). The LinkedIn API version is picked automatically (last month's, stepping back if
retired). Run the workflow by hand with "probe" ticked to check the token, API version and vault without posting.

The LinkedIn token is created by the **LinkedIn login** workflow and stored encrypted in `auth/token.enc` on
`content-assets` (AES-256-GCM, key from the `LINKEDIN_TOKEN_KEY` secret). `auth/token-meta.json` holds only the
expiry date.

One-time setup (GitHub → this repo → Settings → Secrets and variables → Actions → New repository secret):
- `LINKEDIN_CLIENT_ID`: `78ms2fjt8z8300`
- `LINKEDIN_CLIENT_SECRET`: from the LinkedIn app's Auth tab
- `LINKEDIN_TOKEN_KEY`: any long random string (it encrypts the token; never change it, or log in again after)

The LinkedIn app's Auth tab must list the redirect URL `https://github.com/hardik-143/linkedin-poster`.

Log in (now, then every 60 days: LinkedIn gives personal apps no refresh token):
1. Open https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=78ms2fjt8z8300&redirect_uri=https%3A%2F%2Fgithub.com%2Fhardik-143%2Flinkedin-poster&scope=openid%20profile%20w_member_social&state=login and click **Allow**.
2. You land on this repo's page. Copy the whole address-bar URL.
3. Actions → **LinkedIn login** → Run workflow → paste it → Run. (The code works once and expires within minutes.)

Optional: repository variable `LINKEDIN_API_VERSION` (YYYYMM) if LinkedIn retires the default version.
The local dashboard (`pnpm dev`) is separate and needs Node ≤ 24 (`better-sqlite3` 11); see `.nvmrc`.
