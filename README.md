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

## Posting from GitHub Actions (no laptop needed)

`.github/workflows/post-linkedin.yml` runs every 15 minutes and posts each item in `queue/*.json` on branch
`content-assets` whose `post_at` has passed (`scripts/post-due.mjs`, no dependencies). Results are written back
into the same file (`status`, `post_url`) and `queue/_status.json`.

One-time setup:
1. Put `LINKEDIN_CLIENT_ID` and `LINKEDIN_CLIENT_SECRET` in `.env`.
2. `node scripts/get-token.mjs` (no install needed, any Node ≥ 18) opens LinkedIn sign-in and prints
   `LINKEDIN_ACCESS_TOKEN` and `LINKEDIN_PERSON_URN`. (`pnpm export-token` does the same from the dashboard's
   database, but the dashboard needs Node ≤ 24: `better-sqlite3` 11 does not build on Node 25+; see `.nvmrc`.)
3. GitHub → this repo → Settings → Secrets and variables → Actions → add both as repository secrets.
4. Optional: repository variable `LINKEDIN_API_VERSION` (YYYYMM) if LinkedIn retires the default version.

LinkedIn gives personal apps a 60-day token and no refresh token: repeat steps 1–3 before it expires.
A 401 shows up as `"token_ok": false` in `queue/_status.json`.
