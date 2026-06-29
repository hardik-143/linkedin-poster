import { config } from "./config";
import { listDuePosts, updatePostStatus } from "./db";
import { publishToLinkedIn } from "./linkedin";
import type { PostRecord } from "./types";

let timer: NodeJS.Timeout | null = null;

/** Publishes a single post and records the outcome. Safe to call directly
 * for "post now" so the UI gets an immediate result, or from the polling
 * loop below for posts whose scheduled time has arrived. */
export async function publishPost(post: PostRecord): Promise<void> {
  updatePostStatus(post.id, { status: "publishing" });
  try {
    const { postUrn } = await publishToLinkedIn(post.text, post.imagePaths);
    updatePostStatus(post.id, {
      status: "published",
      publishedAt: Date.now(),
      linkedinPostUrn: postUrn,
      error: null,
    });
  } catch (err) {
    updatePostStatus(post.id, {
      status: "failed",
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

async function tick(): Promise<void> {
  const due = listDuePosts(Date.now());
  for (const post of due) {
    await publishPost(post);
  }
}

export function startScheduler(): void {
  if (timer) return;
  // Run once immediately so anything already due doesn't wait a full interval.
  void tick();
  timer = setInterval(() => {
    void tick();
  }, config.schedulerIntervalMs);
}

export function stopScheduler(): void {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}
