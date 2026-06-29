import type { AnalyticsBucket, ApiAnalyticsResponse, PostRecord, PostStatus } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(ms: number): number {
  const date = new Date(ms);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function startOfWeek(ms: number): number {
  const date = new Date(startOfDay(ms));
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + mondayOffset);
  return date.getTime();
}

function startOfMonth(ms: number): number {
  const date = new Date(ms);
  date.setDate(1);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

function bucketLabel(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function newBucket(label: string): AnalyticsBucket {
  return { label, total: 0, published: 0, failed: 0, scheduled: 0 };
}

function countStatus(bucket: AnalyticsBucket, status: PostStatus): void {
  bucket.total += 1;
  if (status === "published") bucket.published += 1;
  if (status === "failed") bucket.failed += 1;
  if (status === "scheduled") bucket.scheduled += 1;
}

function postActivityTime(post: PostRecord): number {
  return post.publishedAt ?? post.scheduledFor ?? post.createdAt;
}

export function buildAnalytics(posts: PostRecord[], now = Date.now()): ApiAnalyticsResponse {
  const total = posts.length;
  const published = posts.filter((post) => post.status === "published").length;
  const scheduled = posts.filter((post) => post.status === "scheduled").length;
  const failed = posts.filter((post) => post.status === "failed").length;
  const canceled = posts.filter((post) => post.status === "canceled").length;
  const publishing = posts.filter((post) => post.status === "publishing").length;
  const completed = published + failed + canceled;
  const totalImages = posts.reduce((sum, post) => sum + post.imagePaths.length, 0);
  const totalTextLength = posts.reduce((sum, post) => sum + post.text.length, 0);
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);

  const contentMix = {
    textOnly: posts.filter((post) => post.text && post.imagePaths.length === 0).length,
    imageOnly: posts.filter((post) => !post.text && post.imagePaths.length > 0).length,
    textAndImages: posts.filter((post) => post.text && post.imagePaths.length > 0).length,
    multiImage: posts.filter((post) => post.imagePaths.length > 1).length,
  };

  const weekly = Array.from({ length: 8 }, (_, index) => {
    const start = weekStart - (7 - index) * 7 * DAY_MS;
    return { start, bucket: newBucket(bucketLabel(start)) };
  });
  const hourly = Array.from({ length: 24 }, (_, hour) => newBucket(`${String(hour).padStart(2, "0")}:00`));

  const failureMap = new Map<string, number>();

  for (const post of posts) {
    const activityTime = postActivityTime(post);
    const week = weekly.find(({ start }) => activityTime >= start && activityTime < start + 7 * DAY_MS);
    if (week) countStatus(week.bucket, post.status);

    const hour = new Date(activityTime).getHours();
    const hourBucket = hourly[hour];
    if (hourBucket) countStatus(hourBucket, post.status);

    if (post.status === "failed" && post.error) {
      failureMap.set(post.error, (failureMap.get(post.error) ?? 0) + 1);
    }
  }

  const nextScheduled = posts
    .filter((post) => post.status === "scheduled")
    .sort((a, b) => a.scheduledFor - b.scheduledFor)
    .slice(0, 5)
    .map(({ id, text, scheduledFor, imagePaths }) => ({ id, text, scheduledFor, imagePaths }));

  return {
    summary: {
      total,
      published,
      scheduled,
      failed,
      canceled,
      publishing,
      successRate: completed === 0 ? 0 : Math.round((published / completed) * 100),
      postsThisWeek: posts.filter((post) => postActivityTime(post) >= weekStart).length,
      postsThisMonth: posts.filter((post) => postActivityTime(post) >= monthStart).length,
      totalImages,
      averageImages: total === 0 ? 0 : Math.round((totalImages / total) * 10) / 10,
      averageTextLength: total === 0 ? 0 : Math.round(totalTextLength / total),
    },
    contentMix,
    weekly: weekly.map(({ bucket }) => bucket),
    hourly,
    failureReasons: [...failureMap.entries()]
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5),
    nextScheduled,
  };
}
