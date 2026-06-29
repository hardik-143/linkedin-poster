import "dotenv/config";
import path from "node:path";

function required(name: string, value: string | undefined): string {
  if (!value) {
    throw new Error(
      `Missing required environment variable ${name}. Copy .env.example to .env and fill it in.`,
    );
  }
  return value;
}

const port = Number(process.env.PORT ?? 4790);

export const config = {
  port,
  linkedin: {
    clientId: required("LINKEDIN_CLIENT_ID", process.env.LINKEDIN_CLIENT_ID),
    clientSecret: required("LINKEDIN_CLIENT_SECRET", process.env.LINKEDIN_CLIENT_SECRET),
    redirectUri: required("LINKEDIN_REDIRECT_URI", process.env.LINKEDIN_REDIRECT_URI),
    apiVersion: process.env.LINKEDIN_API_VERSION ?? "202506",
  },
  dbPath: path.resolve(process.cwd(), process.env.DB_PATH ?? "./data/linkedin-poster.db"),
  uploadDir: path.resolve(process.cwd(), process.env.UPLOAD_DIR ?? "./uploads"),
  schedulerIntervalMs: Number(process.env.SCHEDULER_INTERVAL_MS ?? 30000),
} as const;
