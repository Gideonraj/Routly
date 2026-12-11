import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const SAFE_REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{8,64}$/;

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const incomingId = req.get("x-request-id")?.trim();
  const requestId =
    incomingId && SAFE_REQUEST_ID_PATTERN.test(incomingId)
      ? incomingId
      : crypto.randomUUID();

  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  const startedAt = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    const status = res.statusCode;
    const level = status >= 500 ? "error" : status >= 400 ? "warn" : "info";

    // Log strictly sanitized operational metadata (never headers, cookies, tokens, or bodies)
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      requestId,
      method: req.method,
      route: req.path,
      status,
      durationMs: Math.round(durationMs * 10) / 10,
    };

    if (level === "error") {
      console.error(JSON.stringify(entry));
    } else if (level === "warn") {
      console.warn(JSON.stringify(entry));
    } else {
      console.log(JSON.stringify(entry));
    }
  });

  next();
}
