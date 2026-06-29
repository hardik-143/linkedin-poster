import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express, { type Request, type Response, type Router } from "express";
import multer from "multer";
import { buildAnalytics } from "./analytics";
import { config } from "./config";
import { cancelPost, createPost, getToken, listPosts } from "./db";
import { completeAuthorization, getAuthorizationUrl } from "./linkedin";
import { publishPost } from "./scheduler";
import type { ApiStatusResponse } from "./types";

fs.mkdirSync(config.uploadDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, config.uploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || ".jpg";
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024, files: 9 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are allowed"));
      return;
    }
    cb(null, true);
  },
});

// Short-lived in-memory store for OAuth state tokens (CSRF protection).
// A handful of entries at a time; no need for persistence across restarts.
const pendingStates = new Set<string>();

export function buildRouter(): Router {
  const router = express.Router();

  router.get("/auth/linkedin", (_req: Request, res: Response) => {
    const state = crypto.randomUUID();
    pendingStates.add(state);
    res.redirect(getAuthorizationUrl(state));
  });

  router.get("/auth/linkedin/callback", async (req: Request, res: Response) => {
    const code = req.query.code;
    const state = req.query.state;
    const error = req.query.error_description ?? req.query.error;

    if (error) {
      res.status(400).send(`LinkedIn declined authorization: ${String(error)}`);
      return;
    }
    if (typeof state !== "string" || !pendingStates.delete(state)) {
      res.status(400).send("Invalid or expired OAuth state. Start over at /auth/linkedin.");
      return;
    }
    if (typeof code !== "string") {
      res.status(400).send("Missing authorization code from LinkedIn.");
      return;
    }

    try {
      await completeAuthorization(code);
      res.redirect("/?connected=1");
    } catch (err) {
      res.status(502).send(`Failed to complete LinkedIn authorization: ${String(err)}`);
    }
  });

  router.get("/api/status", (_req: Request, res: Response) => {
    const token = getToken();
    const body: ApiStatusResponse = token
      ? { connected: true, displayName: token.displayName, expiresAt: token.expiresAt }
      : { connected: false };
    res.json(body);
  });

  router.get("/api/posts", (_req: Request, res: Response) => {
    res.json(listPosts());
  });

  router.get("/api/analytics", (_req: Request, res: Response) => {
    res.json(buildAnalytics(listPosts()));
  });

  router.post("/api/posts", upload.array("images", 9), async (req: Request, res: Response) => {
    const text = typeof req.body.text === "string" ? req.body.text.trim() : "";
    const scheduledForRaw = typeof req.body.scheduledFor === "string" ? req.body.scheduledFor : "";
    const publishNow = scheduledForRaw === "" || req.body.publishNow === "true";

    if (!text && (!req.files || (req.files as Express.Multer.File[]).length === 0)) {
      res.status(400).json({ error: "Post needs text, an image, or both." });
      return;
    }
    if (text.length > 3000) {
      res.status(400).json({ error: "LinkedIn caps post text at 3000 characters." });
      return;
    }

    const imagePaths = ((req.files as Express.Multer.File[]) ?? []).map((f) => f.path);
    const scheduledFor = publishNow ? Date.now() : new Date(scheduledForRaw).getTime();

    if (!publishNow && Number.isNaN(scheduledFor)) {
      res.status(400).json({ error: "scheduledFor must be a valid date/time." });
      return;
    }
    if (!publishNow && scheduledFor <= Date.now()) {
      res.status(400).json({ error: "Scheduled time must be in the future." });
      return;
    }

    const post = createPost({ text, scheduledFor, imagePaths });

    if (publishNow) {
      await publishPost(post);
    }

    res.status(201).json(post);
  });

  router.delete("/api/posts/:id", (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      res.status(400).json({ error: "Missing post id." });
      return;
    }
    const canceled = cancelPost(id);
    if (!canceled) {
      res.status(409).json({ error: "Post is not in a cancelable state, or doesn't exist." });
      return;
    }
    res.status(204).send();
  });

  router.use("/uploads", express.static(config.uploadDir));

  return router;
}
