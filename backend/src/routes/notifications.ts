import { NotificationType, Prisma } from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrfToken } from "../middleware/csrf.js";
import {
  DEFAULT_NOTIFICATION_CATEGORIES,
  getOrCreateNotificationPreferences,
  syncStudentNotifications,
} from "../services/notificationService.js";

const hhmmRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const updateNotifPrefsSchema = z
  .object({
    remindersEnabled: z.boolean(),
    preferredReminderTime: z.string().regex(hhmmRegex, "Use HH:MM format."),
    preferredStudyDays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
    categories: z.record(z.nativeEnum(NotificationType), z.boolean()).optional(),
  })
  .strict();

export const notificationsRouter = Router();

notificationsRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    await syncStudentNotifications(req.user!.id);

    const notifications = await prisma.studentNotification.findMany({
      where: {
        userId: req.user!.id,
        dismissed: false,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    res.json({
      unreadCount,
      notifications,
    });
  } catch (err) {
    console.error("List notifications error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load notifications." });
  }
});

notificationsRouter.patch(
  "/read-all",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    try {
      const result = await prisma.studentNotification.updateMany({
        where: {
          userId: req.user!.id,
          dismissed: false,
          isRead: false,
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });
      res.json({ updatedCount: result.count });
    } catch (err) {
      console.error("Mark all read error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to mark notifications as read." });
    }
  },
);

notificationsRouter.patch(
  "/:id/read",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    try {
      const existing = await prisma.studentNotification.findUnique({
        where: { id: req.params.id },
      });
      if (!existing) {
        res.status(404).json({ error: "Notification not found." });
        return;
      }
      if (existing.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to update this notification." });
        return;
      }

      const updated = await prisma.studentNotification.update({
        where: { id: existing.id },
        data: { isRead: true, readAt: new Date() },
      });
      res.json({ notification: updated });
    } catch (err) {
      console.error("Mark read error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to mark notification as read." });
    }
  },
);

notificationsRouter.delete(
  "/:id",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    try {
      const existing = await prisma.studentNotification.findUnique({
        where: { id: req.params.id },
      });
      if (!existing) {
        res.status(404).json({ error: "Notification not found." });
        return;
      }
      if (existing.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to dismiss this notification." });
        return;
      }

      await prisma.studentNotification.update({
        where: { id: existing.id },
        data: { dismissed: true, isRead: true, readAt: existing.readAt ?? new Date() },
      });
      res.json({ dismissed: true, id: existing.id });
    } catch (err) {
      console.error("Dismiss notification error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to dismiss notification." });
    }
  },
);

notificationsRouter.get("/preferences", requireAuth, async (req: Request, res: Response) => {
  try {
    const preferences = await getOrCreateNotificationPreferences(req.user!.id);
    res.json({ preferences });
  } catch (err) {
    console.error("Load notification prefs error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load notification preferences." });
  }
});

notificationsRouter.put(
  "/preferences",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = updateNotifPrefsSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid notification preferences." });
      return;
    }

    try {
      const uniqueDays = Array.from(new Set(parsed.data.preferredStudyDays)).sort((a, b) => a - b);
      const mergedCategories = {
        ...DEFAULT_NOTIFICATION_CATEGORIES,
        ...(parsed.data.categories || {}),
      };

      const preferences = await prisma.notificationPreference.upsert({
        where: { userId: req.user!.id },
        create: {
          userId: req.user!.id,
          remindersEnabled: parsed.data.remindersEnabled,
          preferredReminderTime: parsed.data.preferredReminderTime,
          preferredStudyDays: uniqueDays as Prisma.InputJsonValue,
          categories: mergedCategories as unknown as Prisma.InputJsonValue,
        },
        update: {
          remindersEnabled: parsed.data.remindersEnabled,
          preferredReminderTime: parsed.data.preferredReminderTime,
          preferredStudyDays: uniqueDays as Prisma.InputJsonValue,
          categories: mergedCategories as unknown as Prisma.InputJsonValue,
        },
      });

      res.json({ preferences });
    } catch (err) {
      console.error("Save notification prefs error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to save notification preferences." });
    }
  },
);
