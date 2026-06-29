export type Platform = "linkedin";

export type PostStatus = "scheduled" | "publishing" | "published" | "failed" | "canceled";

export interface TokenRecord {
  platform: Platform;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number; // epoch ms
  refreshExpiresAt: number | null; // epoch ms
  accountId: string;
  displayName: string;
  metadata: Record<string, unknown>;
  updatedAt: number; // epoch ms
}

export interface PostRecord {
  id: string;
  text: string;
  imagePaths: string[]; // absolute file paths on disk, in display order
  status: PostStatus;
  scheduledFor: number; // epoch ms; equal to createdAt for "post now"
  publishedAt: number | null;
  linkedinPostUrn: string | null;
  error: string | null;
  createdAt: number;
}

export interface CreatePostInput {
  text: string;
  scheduledFor: number; // epoch ms
  imagePaths: string[];
}

export interface LinkedInTokenResponse {
  access_token: string;
  expires_in: number; // seconds
  refresh_token?: string;
  refresh_token_expires_in?: number; // seconds
  scope?: string;
}

export interface LinkedInUserInfo {
  sub: string;
  name: string;
}

export interface LinkedInImageUploadInit {
  uploadUrl: string;
  image: string; // image URN
}

export interface ApiStatusResponse {
  connected: boolean;
  displayName?: string;
  expiresAt?: number;
}

export interface AnalyticsBucket {
  label: string;
  total: number;
  published: number;
  failed: number;
  scheduled: number;
}

export interface AnalyticsCount {
  label: string;
  count: number;
}

export interface ApiAnalyticsResponse {
  summary: {
    total: number;
    published: number;
    scheduled: number;
    failed: number;
    canceled: number;
    publishing: number;
    successRate: number;
    postsThisWeek: number;
    postsThisMonth: number;
    totalImages: number;
    averageImages: number;
    averageTextLength: number;
  };
  contentMix: {
    textOnly: number;
    imageOnly: number;
    textAndImages: number;
    multiImage: number;
  };
  weekly: AnalyticsBucket[];
  hourly: AnalyticsBucket[];
  failureReasons: AnalyticsCount[];
  nextScheduled: Array<Pick<PostRecord, "id" | "text" | "scheduledFor" | "imagePaths">>;
}
