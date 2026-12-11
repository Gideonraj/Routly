import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export function ensureCsrfToken(req: Request): string {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString("hex");
  }
  return req.session.csrfToken;
}

export function rotateCsrfToken(req: Request): string {
  const token = crypto.randomBytes(32).toString("hex");
  req.session.csrfToken = token;
  return token;
}

export function verifyCsrfToken(req: Request, res: Response, next: NextFunction): void {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    next();
    return;
  }

  const sessionToken = req.session?.csrfToken;
  const headerToken = req.get("x-csrf-token");

  if (!sessionToken || !headerToken) {
    res.status(403).json({ error: "Invalid or missing CSRF token." });
    return;
  }

  const sessionBuf = Buffer.from(sessionToken, "utf8");
  const headerBuf = Buffer.from(headerToken, "utf8");

  if (sessionBuf.length !== headerBuf.length || !crypto.timingSafeEqual(sessionBuf, headerBuf)) {
    res.status(403).json({ error: "Invalid or missing CSRF token." });
    return;
  }

  next();
}

export function verifyCsrfIfAuthenticated(req: Request, res: Response, next: NextFunction): void {
  if (!req.session?.userId) {
    next();
    return;
  }
  verifyCsrfToken(req, res, next);
}
