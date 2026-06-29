import Database from "better-sqlite3";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config";
import type { CreatePostInput, Platform, PostRecord, PostStatus, TokenRecord } from "./types";

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

const db = new Database(config.dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS tokens (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at INTEGER NOT NULL,
    refresh_expires_at INTEGER,
    person_urn TEXT NOT NULL,
    display_name TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS platform_tokens (
    platform TEXT PRIMARY KEY,
    access_token TEXT NOT NULL,
    refresh_token TEXT,
    expires_at INTEGER NOT NULL,
    refresh_expires_at INTEGER,
    account_id TEXT NOT NULL,
    display_name TEXT NOT NULL,
    metadata TEXT NOT NULL DEFAULT '{}',
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS posts (
    id TEXT PRIMARY KEY,
    text TEXT NOT NULL,
    image_paths TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL,
    scheduled_for INTEGER NOT NULL,
    published_at INTEGER,
    linkedin_post_urn TEXT,
    target_platforms TEXT NOT NULL DEFAULT '["linkedin"]',
    publish_results TEXT NOT NULL DEFAULT '{}',
    error TEXT,
    created_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_posts_status_schedule
    ON posts (status, scheduled_for);
`);

// ---- tokens ----------------------------------------------------------

interface PlatformTokenRow {
  platform: Platform;
  access_token: string;
  refresh_token: string | null;
  expires_at: number;
  refresh_expires_at: number | null;
  account_id: string;
  display_name: string;
  metadata: string;
  updated_at: number;
}

interface LegacyTokenRow {
  access_token: string;
  refresh_token: string | null;
  expires_at: number;
  refresh_expires_at: number | null;
  person_urn: string;
  display_name: string;
  updated_at: number;
}

function rowToPlatformToken(row: PlatformTokenRow): TokenRecord {
  return {
    platform: row.platform,
    accessToken: row.access_token,
    refreshToken: row.refresh_token,
    expiresAt: row.expires_at,
    refreshExpiresAt: row.refresh_expires_at,
    accountId: row.account_id,
    displayName: row.display_name,
    metadata: JSON.parse(row.metadata) as Record<string, unknown>,
    updatedAt: row.updated_at,
  };
}

function migrateLegacyLinkedInToken(): void {
  const existing = db
    .prepare<[Platform], PlatformTokenRow>("SELECT * FROM platform_tokens WHERE platform = ?")
    .get("linkedin");
  if (existing) return;

  const legacy = db.prepare<[], LegacyTokenRow>("SELECT * FROM tokens WHERE id = 1").get();
  if (!legacy) return;

  db.prepare(
    `INSERT INTO platform_tokens
      (platform, access_token, refresh_token, expires_at, refresh_expires_at, account_id, display_name, metadata, updated_at)
     VALUES
      ('linkedin', @accessToken, @refreshToken, @expiresAt, @refreshExpiresAt, @accountId, @displayName, '{}', @updatedAt)`,
  ).run({
    accessToken: legacy.access_token,
    refreshToken: legacy.refresh_token,
    expiresAt: legacy.expires_at,
    refreshExpiresAt: legacy.refresh_expires_at,
    accountId: legacy.person_urn,
    displayName: legacy.display_name,
    updatedAt: legacy.updated_at,
  });
}

migrateLegacyLinkedInToken();

export function getPlatformToken(platform: Platform): TokenRecord | null {
  const row = db
    .prepare<[Platform], PlatformTokenRow>("SELECT * FROM platform_tokens WHERE platform = ?")
    .get(platform);
  return row ? rowToPlatformToken(row) : null;
}

export function savePlatformToken(token: Omit<TokenRecord, "updatedAt">): TokenRecord {
  const updatedAt = Date.now();
  db.prepare(
    `INSERT INTO platform_tokens
       (platform, access_token, refresh_token, expires_at, refresh_expires_at, account_id, display_name, metadata, updated_at)
     VALUES
       (@platform, @accessToken, @refreshToken, @expiresAt, @refreshExpiresAt, @accountId, @displayName, @metadata, @updatedAt)
     ON CONFLICT(platform) DO UPDATE SET
       access_token = excluded.access_token,
       refresh_token = excluded.refresh_token,
       expires_at = excluded.expires_at,
       refresh_expires_at = excluded.refresh_expires_at,
       account_id = excluded.account_id,
       display_name = excluded.display_name,
       metadata = excluded.metadata,
       updated_at = excluded.updated_at`,
  ).run({
    platform: token.platform,
    accessToken: token.accessToken,
    refreshToken: token.refreshToken,
    expiresAt: token.expiresAt,
    refreshExpiresAt: token.refreshExpiresAt,
    accountId: token.accountId,
    displayName: token.displayName,
    metadata: JSON.stringify(token.metadata),
    updatedAt,
  });
  const saved = getPlatformToken(token.platform);
  if (!saved) throw new Error(`Failed to read back saved ${token.platform} token`);
  return saved;
}

export function getToken(): TokenRecord | null {
  return getPlatformToken("linkedin");
}

export function saveToken(token: Omit<TokenRecord, "platform" | "updatedAt" | "metadata">): TokenRecord {
  return savePlatformToken({ ...token, platform: "linkedin", metadata: {} });
}

export function clearPlatformToken(platform: Platform): void {
  db.prepare("DELETE FROM platform_tokens WHERE platform = ?").run(platform);
}

// ---- posts -------------------------------------------------------------

interface PostRow {
  id: string;
  text: string;
  image_paths: string;
  status: PostStatus;
  scheduled_for: number;
  published_at: number | null;
  linkedin_post_urn: string | null;
  error: string | null;
  created_at: number;
}

function rowToPost(row: PostRow): PostRecord {
  return {
    id: row.id,
    text: row.text,
    imagePaths: JSON.parse(row.image_paths) as string[],
    status: row.status,
    scheduledFor: row.scheduled_for,
    publishedAt: row.published_at,
    linkedinPostUrn: row.linkedin_post_urn,
    error: row.error,
    createdAt: row.created_at,
  };
}

export function createPost(input: CreatePostInput): PostRecord {
  const id = crypto.randomUUID();
  const createdAt = Date.now();
  // A post scheduled for "now" still goes through the normal scheduled state;
  // the route layer decides whether to publish inline or let the worker pick it up.
  db.prepare(
    `INSERT INTO posts (id, text, image_paths, status, scheduled_for, created_at)
     VALUES (@id, @text, @imagePaths, 'scheduled', @scheduledFor, @createdAt)`,
  ).run({
    id,
    text: input.text,
    imagePaths: JSON.stringify(input.imagePaths),
    scheduledFor: input.scheduledFor,
    createdAt,
  });
  const created = getPost(id);
  if (!created) throw new Error("Failed to read back created post");
  return created;
}

export function getPost(id: string): PostRecord | null {
  const row = db.prepare<[string], PostRow>("SELECT * FROM posts WHERE id = ?").get(id);
  return row ? rowToPost(row) : null;
}

export function listPosts(): PostRecord[] {
  const rows = db
    .prepare<[], PostRow>("SELECT * FROM posts ORDER BY created_at DESC")
    .all();
  return rows.map(rowToPost);
}

export function listDuePosts(now: number): PostRecord[] {
  const rows = db
    .prepare<
      [number],
      PostRow
    >("SELECT * FROM posts WHERE status = 'scheduled' AND scheduled_for <= ? ORDER BY scheduled_for ASC")
    .all(now);
  return rows.map(rowToPost);
}

export function updatePostStatus(
  id: string,
  fields: Partial<Pick<PostRecord, "status" | "publishedAt" | "linkedinPostUrn" | "error">>,
): void {
  const current = getPost(id);
  if (!current) return;
  const next = { ...current, ...fields };
  db.prepare(
    `UPDATE posts SET status = @status, published_at = @publishedAt,
       linkedin_post_urn = @linkedinPostUrn, error = @error WHERE id = @id`,
  ).run({
    id,
    status: next.status,
    publishedAt: next.publishedAt,
    linkedinPostUrn: next.linkedinPostUrn,
    error: next.error,
  });
}

export function cancelPost(id: string): boolean {
  const result = db
    .prepare("UPDATE posts SET status = 'canceled' WHERE id = ? AND status = 'scheduled'")
    .run(id);
  return result.changes > 0;
}

export default db;
