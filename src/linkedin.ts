import fs from "node:fs/promises";
import path from "node:path";
import { config } from "./config";
import { getPlatformToken, savePlatformToken } from "./db";
import type { LinkedInImageUploadInit, LinkedInTokenResponse, LinkedInUserInfo } from "./types";

const AUTH_BASE = "https://www.linkedin.com/oauth/v2";
const API_BASE = "https://api.linkedin.com";

const SCOPES = ["openid", "profile", "w_member_social"];

/** Builds the URL the browser redirects to so the user can grant access. */
export function getAuthorizationUrl(state: string): string {
  const url = new URL(`${AUTH_BASE}/authorization`);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.linkedin.clientId);
  url.searchParams.set("redirect_uri", config.linkedin.redirectUri);
  url.searchParams.set("scope", SCOPES.join(" "));
  url.searchParams.set("state", state);
  return url.toString();
}

function restHeaders(accessToken: string): Record<string, string> {
  return {
    Authorization: `Bearer ${accessToken}`,
    "LinkedIn-Version": config.linkedin.apiVersion,
    "X-Restli-Protocol-Version": "2.0.0",
  };
}

async function linkedinFetch(url: string, init: RequestInit): Promise<Response> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`LinkedIn API ${res.status} ${res.statusText} calling ${url}: ${body}`);
  }
  return res;
}

/** Exchanges the OAuth callback's authorization code for tokens, then stores them. */
export async function completeAuthorization(code: string): Promise<void> {
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: config.linkedin.redirectUri,
    client_id: config.linkedin.clientId,
    client_secret: config.linkedin.clientSecret,
  });

  const res = await linkedinFetch(`${AUTH_BASE}/accessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const tokenResponse = (await res.json()) as LinkedInTokenResponse;

  const userInfo = await fetchUserInfo(tokenResponse.access_token);
  const now = Date.now();

  savePlatformToken({
    platform: "linkedin",
    accessToken: tokenResponse.access_token,
    refreshToken: tokenResponse.refresh_token ?? null,
    expiresAt: now + tokenResponse.expires_in * 1000,
    refreshExpiresAt: tokenResponse.refresh_token_expires_in
      ? now + tokenResponse.refresh_token_expires_in * 1000
      : null,
    accountId: `urn:li:person:${userInfo.sub}`,
    displayName: userInfo.name,
    metadata: {},
  });
}

async function fetchUserInfo(accessToken: string): Promise<LinkedInUserInfo> {
  const res = await linkedinFetch(`${API_BASE}/v2/userinfo`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  return (await res.json()) as LinkedInUserInfo;
}

async function refreshAccessToken(refreshToken: string): Promise<LinkedInTokenResponse> {
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: config.linkedin.clientId,
    client_secret: config.linkedin.clientSecret,
  });
  const res = await linkedinFetch(`${AUTH_BASE}/accessToken`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  return (await res.json()) as LinkedInTokenResponse;
}

/**
 * Returns a usable access token, refreshing it first if it's within five
 * minutes of expiry. Throws if there's no connected account or the refresh
 * token itself has expired, both of which mean a fresh /auth/linkedin login
 * is required.
 */
export async function getValidAccessToken(): Promise<{ accessToken: string; personUrn: string }> {
  const token = getPlatformToken("linkedin");
  if (!token) {
    throw new Error("Not connected to LinkedIn yet. Visit /auth/linkedin first.");
  }

  const fiveMinutes = 5 * 60 * 1000;
  if (token.expiresAt - Date.now() > fiveMinutes) {
    return { accessToken: token.accessToken, personUrn: token.accountId };
  }

  if (!token.refreshToken) {
    throw new Error("Access token expired and no refresh token is stored. Reconnect at /auth/linkedin.");
  }
  if (token.refreshExpiresAt && token.refreshExpiresAt < Date.now()) {
    throw new Error("Refresh token has expired. Reconnect at /auth/linkedin.");
  }

  const refreshed = await refreshAccessToken(token.refreshToken);
  const now = Date.now();
  const saved = savePlatformToken({
    platform: "linkedin",
    accessToken: refreshed.access_token,
    refreshToken: refreshed.refresh_token ?? token.refreshToken,
    expiresAt: now + refreshed.expires_in * 1000,
    refreshExpiresAt: refreshed.refresh_token_expires_in
      ? now + refreshed.refresh_token_expires_in * 1000
      : token.refreshExpiresAt,
    accountId: token.accountId,
    displayName: token.displayName,
    metadata: token.metadata,
  });
  return { accessToken: saved.accessToken, personUrn: saved.accountId };
}

function contentTypeForPath(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  return "image/jpeg";
}

/**
 * Registers one image with LinkedIn, uploads the bytes, and waits until
 * LinkedIn reports it as processed. Returns the image URN to reference from
 * a post. LinkedIn's image pipeline is asynchronous, so a short poll after
 * upload is normal and expected, not a sign anything went wrong.
 */
async function uploadImage(accessToken: string, personUrn: string, filePath: string): Promise<string> {
  const initRes = await linkedinFetch(`${API_BASE}/rest/images?action=initializeUpload`, {
    method: "POST",
    headers: { ...restHeaders(accessToken), "Content-Type": "application/json" },
    body: JSON.stringify({ initializeUploadRequest: { owner: personUrn } }),
  });
  const initBody = (await initRes.json()) as { value: LinkedInImageUploadInit };
  const { uploadUrl, image } = initBody.value;

  const fileBuffer = await fs.readFile(filePath);
  await linkedinFetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": contentTypeForPath(filePath) },
    body: fileBuffer,
  });

  await waitUntilImageReady(accessToken, image);
  return image;
}

async function waitUntilImageReady(accessToken: string, imageUrn: string, attempts = 10): Promise<void> {
  const encoded = encodeURIComponent(imageUrn);
  for (let attempt = 0; attempt < attempts; attempt++) {
    const res = await linkedinFetch(`${API_BASE}/rest/images/${encoded}`, {
      headers: restHeaders(accessToken),
    });
    const body = (await res.json()) as { status?: string };
    if (body.status === "AVAILABLE") return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Image ${imageUrn} did not finish processing in time`);
}

/**
 * The Posts API reads commentary as "little text": | { } @ [ ] ( ) < > # \ * _ ~
 * must be escaped or the post is cut short. Hashtags become {hashtag|\#|tag}
 * so they stay clickable.
 */
export function escapeLittleText(s: string): string {
  return s
    .replace(/[\\|{}@[\]()<>#*_~]/g, (c) => "\\" + c)
    .replace(/\\#([\p{L}\p{N}\\_]+)/gu, (_m, tag: string) => `{hashtag|\\#|${tag.replace(/\\_/g, "_")}}`);
}

export interface PublishResult {
  postUrn: string;
}

/** Uploads any attached images, then creates the LinkedIn post itself. */
export async function publishToLinkedIn(
  text: string,
  imagePaths: string[],
): Promise<PublishResult> {
  const { accessToken, personUrn } = await getValidAccessToken();

  const imageUrns: string[] = [];
  for (const filePath of imagePaths) {
    imageUrns.push(await uploadImage(accessToken, personUrn, filePath));
  }

  const content =
    imageUrns.length === 0
      ? undefined
      : imageUrns.length === 1
        ? { media: { id: imageUrns[0] } }
        : { multiImage: { images: imageUrns.map((id) => ({ id })) } };

  const res = await linkedinFetch(`${API_BASE}/rest/posts`, {
    method: "POST",
    headers: { ...restHeaders(accessToken), "Content-Type": "application/json" },
    body: JSON.stringify({
      author: personUrn,
      commentary: escapeLittleText(text),
      visibility: "PUBLIC",
      distribution: {
        feedDistribution: "MAIN_FEED",
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      ...(content ? { content } : {}),
      lifecycleState: "PUBLISHED",
      isReshareDisabledByAuthor: false,
    }),
  });

  const postUrn = res.headers.get("x-restli-id") ?? res.headers.get("x-linkedin-id");
  if (!postUrn) {
    throw new Error("LinkedIn accepted the post but didn't return an id header");
  }
  return { postUrn };
}
