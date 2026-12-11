import { Prisma, StudyMode, StudyTaskStatus } from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrfToken } from "../middleware/csrf.js";
import {
  DAY_LABELS,
  formatHHMM,
  generateAndPersistStudySchedule,
  getOrCreateStudyPreferences,
  hasTimeOverlap,
  parseHHMM,
} from "../services/studyPlannerService.js";

const hhmmRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const commitmentSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    startTime: z.string().regex(hhmmRegex, "Use HH:MM format."),
    endTime: z.string().regex(hhmmRegex, "Use HH:MM format."),
    label: z.string().trim().max(80).optional(),
  })
  .strict()
  .refine((c) => parseHHMM(c.endTime) > parseHHMM(c.startTime), {
    message: "Commitment endTime must be after startTime.",
  });

const preferencesSchema = z
  .object({
    weeklyStudyHours: z.number().int().min(2).max(40),
    preferredDays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
    sessionDurationMinutes: z.number().int().min(30).max(180),
    preferredStartTime: z.string().regex(hhmmRegex, "Use HH:MM format."),
    studyMode: z.nativeEnum(StudyMode),
    existingCommitments: z.array(commitmentSchema).max(20).optional(),
  })
  .strict();

const generateScheduleSchema = z
  .object({
    studyMode: z.nativeEnum(StudyMode).optional(),
    weeklyStudyHours: z.number().int().min(2).max(40).optional(),
    preferredDays: z.array(z.number().int().min(0).max(6)).min(1).max(7).optional(),
    sessionDurationMinutes: z.number().int().min(30).max(180).optional(),
    preferredStartTime: z.string().regex(hhmmRegex, "Use HH:MM format.").optional(),
    confirmOverwrite: z.boolean().optional(),
  })
  .strict()
  .optional();

const updateTaskSchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6).optional(),
    startTime: z.string().regex(hhmmRegex, "Use HH:MM format.").optional(),
    durationMinutes: z.number().int().min(15).max(180).optional(),
    topic: z.string().trim().min(2).max(180).optional(),
  })
  .strict()
  .refine(
    (d) =>
      d.dayOfWeek !== undefined ||
      d.startTime !== undefined ||
      d.durationMinutes !== undefined ||
      d.topic !== undefined,
    { message: "Provide at least one field to update." },
  );

const updateTaskStatusSchema = z
  .object({
    status: z.nativeEnum(StudyTaskStatus),
  })
  .strict();

function buildScheduleSummary(
  tasks: Array<{ durationMinutes: number; status: StudyTaskStatus }>,
) {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === StudyTaskStatus.COMPLETED).length;
  const skippedTasks = tasks.filter((t) => t.status === StudyTaskStatus.SKIPPED).length;
  const plannedMinutes = tasks.reduce((sum, t) => sum + t.durationMinutes, 0);
  const completedMinutes = tasks
    .filter((t) => t.status === StudyTaskStatus.COMPLETED)
    .reduce((sum, t) => sum + t.durationMinutes, 0);
  const completionPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return {
    totalTasks,
    completedTasks,
    skippedTasks,
    pendingTasks: totalTasks - completedTasks - skippedTasks,
    plannedMinutes,
    completedMinutes,
    completionPercent,
  };
}

export const studyPlannerRouter = Router();

studyPlannerRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const [preferences, activeSchedule] = await Promise.all([
      getOrCreateStudyPreferences(req.user!.id),
      prisma.studySchedule.findFirst({
        where: { userId: req.user!.id, isActive: true },
        orderBy: { updatedAt: "desc" },
        include: {
          tasks: {
            orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
            include: { milestone: { select: { id: true, title: true, phaseTitle: true } } },
          },
          roadmap: { select: { id: true, title: true, targetRole: true, careerSlug: true } },
        },
      }),
    ]);

    res.json({
      preferences,
      schedule: activeSchedule,
      summary: buildScheduleSummary(activeSchedule?.tasks || []),
    });
  } catch (err) {
    console.error("Load study planner error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load study planner." });
  }
});

studyPlannerRouter.get("/week", requireAuth, async (req: Request, res: Response) => {
  try {
    const activeSchedule = await prisma.studySchedule.findFirst({
      where: { userId: req.user!.id, isActive: true },
      orderBy: { updatedAt: "desc" },
      include: {
        tasks: {
          orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
          include: { milestone: { select: { id: true, title: true, phaseTitle: true } } },
        },
      },
    });

    const days = DAY_LABELS.map((label, dayOfWeek) => ({
      dayOfWeek,
      label,
      tasks: (activeSchedule?.tasks || []).filter((t) => t.dayOfWeek === dayOfWeek),
    }));

    res.json({
      scheduleId: activeSchedule?.id ?? null,
      studyMode: activeSchedule?.studyMode ?? null,
      weekStartDate: activeSchedule?.weekStartDate ?? null,
      days,
      summary: buildScheduleSummary(activeSchedule?.tasks || []),
    });
  } catch (err) {
    console.error("Load weekly schedule error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load weekly schedule." });
  }
});

studyPlannerRouter.post(
  "/generate",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = generateScheduleSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid schedule generation payload." });
      return;
    }

    try {
      const result = await generateAndPersistStudySchedule({
        userId: req.user!.id,
        ...parsed.data,
      });

      if ("error" in result) {
        res.status(result.status).json({
          error: result.error,
          requiresConfirmation: result.requiresConfirmation,
        });
        return;
      }

      res.status(201).json({
        schedule: result.schedule,
        summary: buildScheduleSummary(result.schedule.tasks),
      });
    } catch (err) {
      console.error("Generate schedule error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to generate study schedule." });
    }
  },
);

studyPlannerRouter.patch(
  "/tasks/:taskId",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid task update payload." });
      return;
    }

    try {
      const task = await prisma.studyTask.findUnique({ where: { id: req.params.taskId } });
      if (!task) {
        res.status(404).json({ error: "Study task not found." });
        return;
      }
      if (task.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to edit this study task." });
        return;
      }

      const nextDay = parsed.data.dayOfWeek ?? task.dayOfWeek;
      const nextStartTime = parsed.data.startTime ?? task.startTime;
      const nextDuration = parsed.data.durationMinutes ?? task.durationMinutes;
      const nextStartMin = parseHHMM(nextStartTime);
      const nextEndMin = nextStartMin + nextDuration;

      if (nextEndMin > 23 * 60 + 55) {
        res.status(400).json({ error: "Task end time must stay within the same day (before 23:55)." });
        return;
      }

      // Overlap prevention against sibling tasks in the same schedule on nextDay
      const siblingTasks = await prisma.studyTask.findMany({
        where: {
          scheduleId: task.scheduleId,
          dayOfWeek: nextDay,
          id: { not: task.id },
        },
        select: { id: true, startTime: true, endTime: true, topic: true },
      });

      const conflict = siblingTasks.find((other) =>
        hasTimeOverlap(nextStartMin, nextEndMin, parseHHMM(other.startTime), parseHHMM(other.endTime)),
      );
      if (conflict) {
        res.status(409).json({
          error: `Time slot overlaps with "${conflict.topic}" (${conflict.startTime}–${conflict.endTime}).`,
        });
        return;
      }

      const updated = await prisma.$transaction(async (tx) => {
        const nextTask = await tx.studyTask.update({
          where: { id: task.id },
          data: {
            dayOfWeek: nextDay,
            startTime: nextStartTime,
            endTime: formatHHMM(nextEndMin),
            durationMinutes: nextDuration,
            ...(parsed.data.topic !== undefined ? { topic: parsed.data.topic } : {}),
            isManuallyEdited: true,
          },
          include: { milestone: { select: { id: true, title: true, phaseTitle: true } } },
        });

        await tx.studySchedule.update({
          where: { id: task.scheduleId },
          data: { isManuallyEdited: true },
        });

        return nextTask;
      });

      res.json({ task: updated });
    } catch (err) {
      console.error("Update study task error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to update study task." });
    }
  },
);

studyPlannerRouter.patch(
  "/tasks/:taskId/status",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = updateTaskStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid task status." });
      return;
    }

    try {
      const task = await prisma.studyTask.findUnique({ where: { id: req.params.taskId } });
      if (!task) {
        res.status(404).json({ error: "Study task not found." });
        return;
      }
      if (task.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to update this study task." });
        return;
      }

      const updated = await prisma.studyTask.update({
        where: { id: task.id },
        data: {
          status: parsed.data.status,
          completedAt: parsed.data.status === StudyTaskStatus.COMPLETED ? new Date() : null,
        },
        include: { milestone: { select: { id: true, title: true, phaseTitle: true } } },
      });

      res.json({ task: updated });
    } catch (err) {
      console.error("Update task status error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to update study task status." });
    }
  },
);

studyPlannerRouter.get("/preferences", requireAuth, async (req: Request, res: Response) => {
  try {
    const preferences = await getOrCreateStudyPreferences(req.user!.id);
    res.json({ preferences });
  } catch (err) {
    console.error("Load study preferences error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load study preferences." });
  }
});

studyPlannerRouter.put(
  "/preferences",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = preferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid study preferences." });
      return;
    }

    try {
      const uniqueDays = Array.from(new Set(parsed.data.preferredDays)).sort((a, b) => a - b);
      const preferences = await prisma.studySchedulePreference.upsert({
        where: { userId: req.user!.id },
        create: {
          userId: req.user!.id,
          weeklyStudyHours: parsed.data.weeklyStudyHours,
          preferredDays: uniqueDays as Prisma.InputJsonValue,
          sessionDurationMinutes: parsed.data.sessionDurationMinutes,
          preferredStartTime: parsed.data.preferredStartTime,
          studyMode: parsed.data.studyMode,
          existingCommitments: (parsed.data.existingCommitments || []) as unknown as Prisma.InputJsonValue,
        },
        update: {
          weeklyStudyHours: parsed.data.weeklyStudyHours,
          preferredDays: uniqueDays as Prisma.InputJsonValue,
          sessionDurationMinutes: parsed.data.sessionDurationMinutes,
          preferredStartTime: parsed.data.preferredStartTime,
          studyMode: parsed.data.studyMode,
          ...(parsed.data.existingCommitments !== undefined
            ? {
                existingCommitments:
                  parsed.data.existingCommitments as unknown as Prisma.InputJsonValue,
              }
            : {}),
        },
      });

      res.json({ preferences });
    } catch (err) {
      console.error("Save study preferences error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to save study preferences." });
    }
  },
);

// --- Study Commitments CRUD ---
studyPlannerRouter.get("/commitments", requireAuth, async (req: Request, res: Response) => {
  try {
    const commitments = await prisma.studyCommitment.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    });
    res.json({ commitments });
  } catch (err) {
    console.error("List commitments error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load study commitments." });
  }
});

studyPlannerRouter.post(
  "/commitments",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = commitmentSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid commitment details." });
      return;
    }

    const { dayOfWeek, startTime, endTime, label } = parsed.data;
    const startMin = parseHHMM(startTime);
    const endMin = parseHHMM(endTime);

    try {
      const existingSameDay = await prisma.studyCommitment.findMany({
        where: { userId: req.user!.id, dayOfWeek },
      });

      const overlap = existingSameDay.find((c) =>
        hasTimeOverlap(startMin, endMin, parseHHMM(c.startTime), parseHHMM(c.endTime)),
      );
      if (overlap) {
        res.status(409).json({
          error: `Overlaps existing commitment "${overlap.label || "Busy"}" (${overlap.startTime}–${overlap.endTime}).`,
        });
        return;
      }

      const commitment = await prisma.studyCommitment.create({
        data: {
          userId: req.user!.id,
          dayOfWeek,
          startTime,
          endTime,
          label: label || null,
        },
      });

      res.status(201).json({
        commitment,
        scheduleRegenerationRecommended: true,
      });
    } catch (err) {
      console.error("Create commitment error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to save study commitment." });
    }
  },
);

studyPlannerRouter.patch(
  "/commitments/:id",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = commitmentSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid commitment details." });
      return;
    }

    try {
      const existing = await prisma.studyCommitment.findUnique({ where: { id: req.params.id } });
      if (!existing) {
        res.status(404).json({ error: "Commitment not found." });
        return;
      }
      if (existing.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to edit this commitment." });
        return;
      }

      const { dayOfWeek, startTime, endTime, label } = parsed.data;
      const siblings = await prisma.studyCommitment.findMany({
        where: { userId: req.user!.id, dayOfWeek, id: { not: existing.id } },
      });

      const overlap = siblings.find((c) =>
        hasTimeOverlap(parseHHMM(startTime), parseHHMM(endTime), parseHHMM(c.startTime), parseHHMM(c.endTime)),
      );
      if (overlap) {
        res.status(409).json({
          error: `Overlaps existing commitment "${overlap.label || "Busy"}" (${overlap.startTime}–${overlap.endTime}).`,
        });
        return;
      }

      const commitment = await prisma.studyCommitment.update({
        where: { id: existing.id },
        data: { dayOfWeek, startTime, endTime, label: label || null },
      });

      res.json({ commitment, scheduleRegenerationRecommended: true });
    } catch (err) {
      console.error("Update commitment error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to update commitment." });
    }
  },
);

studyPlannerRouter.delete(
  "/commitments/:id",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    try {
      const existing = await prisma.studyCommitment.findUnique({ where: { id: req.params.id } });
      if (!existing) {
        res.status(404).json({ error: "Commitment not found." });
        return;
      }
      if (existing.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to delete this commitment." });
        return;
      }

      await prisma.studyCommitment.delete({ where: { id: existing.id } });
      res.json({ deleted: true, id: existing.id, scheduleRegenerationRecommended: true });
    } catch (err) {
      console.error("Delete commitment error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to delete commitment." });
    }
  },
);
