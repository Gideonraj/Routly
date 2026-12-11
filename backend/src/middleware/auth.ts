import type { UserRole } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { getClearCookieOptions, SESSION_COOKIE_NAME } from "../config/session.js";
import { prisma } from "../lib/prisma.js";

export const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  emailVerified: true,
  createdAt: true,
  updatedAt: true,
} as const;

export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const userId = req.session?.userId;

  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: SAFE_USER_SELECT,
    });

    if (!user || !user.isActive) {
      req.session.destroy(() => {});
      res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
      res.status(401).json({ error: "Session is invalid or expired." });
      return;
    }

    req.user = user;
    next();
  } catch (err) {
    console.error("Auth lookup error:", err instanceof Error ? err.message : "Unknown error");
    res.status(503).json({ error: "Authentication service is temporarily unavailable." });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({ error: "You do not have permission to access this resource." });
      return;
    }

    next();
  };
}
