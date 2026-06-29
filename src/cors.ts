import type { Request, Response, NextFunction } from "express";
 
// Lets the browser dashboard (served from another origin) call this local
// server. This is a local-only tool, so the policy is permissive on purpose.
// If you ever expose it beyond localhost, lock the origin down.
export function cors(req: Request, res: Response, next: NextFunction): void {
  res.header("Access-Control-Allow-Origin", req.headers.origin ?? "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type");
  // Chrome Private Network Access: a non-local page calling localhost gets a
  // preflight that requires this header on the response.
  res.header("Access-Control-Allow-Private-Network", "true");
  if (req.method === "OPTIONS") {
    res.sendStatus(204);
    return;
  }
  next();
}
 