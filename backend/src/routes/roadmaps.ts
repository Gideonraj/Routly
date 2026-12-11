import { MilestoneStatus, Prisma, RoadmapStatus, StudyMode } from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrfToken } from "../middleware/csrf.js";
import {
  computeRoadmapProgress,
  generateAndPersistRoadmap,
  type RoadmapTopicItem,
} from "../services/roadmapService.js";
import {
  getModuleWorkspace,
  updateModuleLearningProgress,
} from "../services/moduleLearningService.js";
import { getSkillGapForCareer } from "../services/skillGapService.js";

const generateRoadmapSchema = z
  .object({
    careerSlug: z.string().trim().min(1).max(100),
    weeklyHours: z.number().int().min(3).max(40).optional(),
    studyMode: z.nativeEnum(StudyMode).optional(),
    confirmReplace: z.boolean().optional(),
  })
  .strict();

const updateStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "PAUSED", "COMPLETED", "ARCHIVED"]),
  })
  .strict();

const updateMilestoneSchema = z
  .object({
    status: z.nativeEnum(MilestoneStatus).optional(),
    topicId: z.string().trim().min(1).max(64).optional(),
    topicCompleted: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => data.status !== undefined || (data.topicId !== undefined && data.topicCompleted !== undefined),
    { message: "Provide either status or topicId with topicCompleted." },
  );

const regenerateSchema = z
  .object({
    confirm: z.literal(true, { errorMap: () => ({ message: "Explicit confirmation is required to regenerate a roadmap." }) }),
    weeklyHours: z.number().int().min(3).max(40).optional(),
    studyMode: z.nativeEnum(StudyMode).optional(),
  })
  .strict();

const updateLearningProgressSchema = z
  .object({
    videoProgress: z
      .object({
        resourceId: z.string().trim().min(1).max(120),
        youtubeVideoId: z.string().trim().min(1).max(32),
        progressPercent: z.number().min(0).max(100),
        completed: z.boolean().optional(),
      })
      .strict()
      .optional(),
    resourceToggle: z
      .object({
        resourceId: z.string().trim().min(1).max(120),
        completed: z.boolean(),
      })
      .strict()
      .optional(),
    exerciseToggle: z
      .object({
        exerciseId: z.string().trim().min(1).max(80),
        completed: z.boolean(),
      })
      .strict()
      .optional(),
    quizSubmission: z
      .object({
        answers: z.record(z.string(), z.number().int().min(0).max(10)),
      })
      .strict()
      .optional(),
  })
  .strict()
  .refine(
    (d) =>
      Boolean(d.videoProgress || d.resourceToggle || d.exerciseToggle || d.quizSubmission),
    { message: "Provide at least one progress update field." },
  );

export const roadmapsRouter = Router();

roadmapsRouter.post("/generate", requireAuth, verifyCsrfToken, async (req: Request, res: Response) => {
  const parsed = generateRoadmapSchema.safeParse(req.body);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    res.status(400).json({ error: first?.message || "Invalid roadmap generation payload." });
    return;
  }

  try {
    const result = await generateAndPersistRoadmap({
      userId: req.user!.id,
      careerSlug: parsed.data.careerSlug,
      weeklyHours: parsed.data.weeklyHours,
      studyMode: parsed.data.studyMode,
      confirmReplace: parsed.data.confirmReplace,
    });

    if ("error" in result) {
      res.status(result.status).json({
        error: result.error,
        ...("existingActive" in result ? { existingActive: result.existingActive } : {}),
      });
      return;
    }

    res.status(201).json({ roadmap: result.roadmap });
  } catch (err) {
    console.error("Generate roadmap error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to generate learning roadmap." });
  }
});

roadmapsRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const roadmaps = await prisma.roadmap.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: "desc" },
      include: {
        milestones: { orderBy: { order: "asc" } },
        careerPath: { select: { id: true, slug: true, title: true, domain: true } },
      },
    });

    res.json({
      roadmaps: roadmaps.map((r) => ({
        ...r,
        progress: computeRoadmapProgress(r.milestones),
      })),
    });
  } catch (err) {
    console.error("List roadmaps error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load roadmaps." });
  }
});

roadmapsRouter.get("/active", requireAuth, async (req: Request, res: Response) => {
  try {
    const roadmap = await prisma.roadmap.findFirst({
      where: {
        userId: req.user!.id,
        status: { in: [RoadmapStatus.ACTIVE, RoadmapStatus.PAUSED] },
      },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: {
        milestones: { orderBy: { order: "asc" } },
        careerPath: { select: { id: true, slug: true, title: true, domain: true } },
      },
    });

    if (!roadmap) {
      res.json({ roadmap: null });
      return;
    }

    res.json({
      roadmap: {
        ...roadmap,
        progress: computeRoadmapProgress(roadmap.milestones),
      },
    });
  } catch (err) {
    console.error("Active roadmap error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load active roadmap." });
  }
});

roadmapsRouter.get("/:id", requireAuth, async (req: Request, res: Response) => {
  try {
    const roadmap = await prisma.roadmap.findUnique({
      where: { id: req.params.id },
      include: {
        milestones: { orderBy: { order: "asc" } },
        careerPath: { select: { id: true, slug: true, title: true, domain: true } },
      },
    });

    if (!roadmap) {
      res.status(404).json({ error: "Roadmap not found." });
      return;
    }
    if (roadmap.userId !== req.user!.id) {
      res.status(403).json({ error: "You do not have permission to access this roadmap." });
      return;
    }

    res.json({
      roadmap: {
        ...roadmap,
        progress: computeRoadmapProgress(roadmap.milestones),
      },
    });
  } catch (err) {
    console.error("Get roadmap error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load roadmap." });
  }
});

roadmapsRouter.patch(
  "/:id/status",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = updateStatusSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid roadmap status." });
      return;
    }

    try {
      const roadmap = await prisma.roadmap.findUnique({ where: { id: req.params.id } });
      if (!roadmap) {
        res.status(404).json({ error: "Roadmap not found." });
        return;
      }
      if (roadmap.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to modify this roadmap." });
        return;
      }

      const nextStatus = parsed.data.status as RoadmapStatus;

      const updated = await prisma.$transaction(async (tx) => {
        if (nextStatus === RoadmapStatus.ACTIVE) {
          await tx.roadmap.updateMany({
            where: {
              userId: req.user!.id,
              status: RoadmapStatus.ACTIVE,
              id: { not: roadmap.id },
            },
            data: { status: RoadmapStatus.PAUSED },
          });
        }

        return tx.roadmap.update({
          where: { id: roadmap.id },
          data: { status: nextStatus },
          include: {
            milestones: { orderBy: { order: "asc" } },
            careerPath: { select: { id: true, slug: true, title: true, domain: true } },
          },
        });
      });

      res.json({
        roadmap: {
          ...updated,
          progress: computeRoadmapProgress(updated.milestones),
        },
      });
    } catch (err) {
      console.error("Update roadmap status error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to update roadmap status." });
    }
  },
);

roadmapsRouter.patch(
  "/:id/milestones/:milestoneId",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = updateMilestoneSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid milestone update payload." });
      return;
    }

    try {
      const roadmap = await prisma.roadmap.findUnique({
        where: { id: req.params.id },
        include: { milestones: { orderBy: { order: "asc" } } },
      });

      if (!roadmap) {
        res.status(404).json({ error: "Roadmap not found." });
        return;
      }
      if (roadmap.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to update this roadmap." });
        return;
      }

      const milestone = roadmap.milestones.find((m) => m.id === req.params.milestoneId);
      if (!milestone) {
        res.status(404).json({ error: "Milestone not found." });
        return;
      }

      let nextTopics: RoadmapTopicItem[] = Array.isArray(milestone.topics)
        ? (milestone.topics as unknown as RoadmapTopicItem[]).map((t) => ({ ...t }))
        : [];
      let nextStatus: MilestoneStatus = milestone.status;

      if (parsed.data.topicId !== undefined && parsed.data.topicCompleted !== undefined) {
        const found = nextTopics.find((t) => t.id === parsed.data.topicId);
        if (!found) {
          res.status(404).json({ error: "Topic not found in this milestone." });
          return;
        }
        found.completed = parsed.data.topicCompleted;

        const completedCount = nextTopics.filter((t) => t.completed).length;
        if (completedCount === nextTopics.length && nextTopics.length > 0) {
          nextStatus = MilestoneStatus.COMPLETED;
        } else if (completedCount > 0) {
          nextStatus = MilestoneStatus.IN_PROGRESS;
        } else {
          nextStatus = MilestoneStatus.NOT_STARTED;
        }
      }

      if (parsed.data.status !== undefined) {
        nextStatus = parsed.data.status;
        if (nextStatus === MilestoneStatus.COMPLETED) {
          nextTopics = nextTopics.map((t) => ({ ...t, completed: true }));
        } else if (nextStatus === MilestoneStatus.NOT_STARTED) {
          nextTopics = nextTopics.map((t) => ({ ...t, completed: false }));
        }
      }

      const updatedRoadmap = await prisma.$transaction(async (tx) => {
        await tx.roadmapMilestone.update({
          where: { id: milestone.id },
          data: {
            status: nextStatus,
            completedAt: nextStatus === MilestoneStatus.COMPLETED ? new Date() : null,
            topics: nextTopics as unknown as Prisma.InputJsonValue,
          },
        });

        const refreshedMilestones = await tx.roadmapMilestone.findMany({
          where: { roadmapId: roadmap.id },
          orderBy: { order: "asc" },
        });

        const allDone =
          refreshedMilestones.length > 0 &&
          refreshedMilestones.every((m) => m.status === MilestoneStatus.COMPLETED);

        const nextRoadmapStatus = allDone
          ? RoadmapStatus.COMPLETED
          : roadmap.status === RoadmapStatus.COMPLETED
            ? RoadmapStatus.ACTIVE
            : roadmap.status;

        return tx.roadmap.update({
          where: { id: roadmap.id },
          data: { status: nextRoadmapStatus },
          include: {
            milestones: { orderBy: { order: "asc" } },
            careerPath: { select: { id: true, slug: true, title: true, domain: true } },
          },
        });
      });

      // Refresh skill gap snapshot when milestone completion changes
      if (roadmap.careerSlug) {
        await getSkillGapForCareer(req.user!.id, roadmap.careerSlug, true).catch(() => {});
      }

      res.json({
        roadmap: {
          ...updatedRoadmap,
          progress: computeRoadmapProgress(updatedRoadmap.milestones),
        },
      });
    } catch (err) {
      console.error("Update milestone error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to update milestone." });
    }
  },
);

roadmapsRouter.post(
  "/:id/regenerate",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = regenerateSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Explicit confirmation is required." });
      return;
    }

    try {
      const existing = await prisma.roadmap.findUnique({ where: { id: req.params.id } });
      if (!existing) {
        res.status(404).json({ error: "Roadmap not found." });
        return;
      }
      if (existing.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to regenerate this roadmap." });
        return;
      }
      if (!existing.careerSlug) {
        res.status(400).json({ error: "Cannot regenerate a roadmap without an associated career path." });
        return;
      }

      const result = await generateAndPersistRoadmap({
        userId: req.user!.id,
        careerSlug: existing.careerSlug,
        weeklyHours: parsed.data.weeklyHours ?? existing.weeklyHours,
        studyMode: parsed.data.studyMode ?? existing.studyMode,
        confirmReplace: true,
      });

      if ("error" in result) {
        res.status(result.status).json({ error: result.error });
        return;
      }

      res.status(201).json({
        roadmap: result.roadmap,
        archivedRoadmapId: existing.id,
      });
    } catch (err) {
      console.error("Regenerate roadmap error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to regenerate roadmap." });
    }
  },
);

roadmapsRouter.get(
  "/:id/milestones/:milestoneId/workspace",
  requireAuth,
  async (req: Request, res: Response) => {
    try {
      const roadmap = await prisma.roadmap.findUnique({
        where: { id: req.params.id },
        include: { milestones: { orderBy: { order: "asc" } } },
      });

      if (!roadmap) {
        res.status(404).json({ error: "Roadmap not found." });
        return;
      }
      if (roadmap.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to access this roadmap." });
        return;
      }

      const milestone = roadmap.milestones.find((m) => m.id === req.params.milestoneId);
      if (!milestone) {
        res.status(404).json({ error: "Module not found in this roadmap." });
        return;
      }

      const workspace = await getModuleWorkspace({
        userId: req.user!.id,
        roadmapId: roadmap.id,
        milestone,
        careerSlug: roadmap.careerSlug,
      });

      res.json({ workspace });
    } catch (err) {
      console.error("Module workspace error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to load module learning workspace." });
    }
  },
);

roadmapsRouter.patch(
  "/:id/milestones/:milestoneId/progress",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = updateLearningProgressSchema.safeParse(req.body);
    if (!parsed.success) {
      const first = parsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid progress update payload." });
      return;
    }

    try {
      const roadmap = await prisma.roadmap.findUnique({
        where: { id: req.params.id },
        include: { milestones: { orderBy: { order: "asc" } } },
      });

      if (!roadmap) {
        res.status(404).json({ error: "Roadmap not found." });
        return;
      }
      if (roadmap.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to update this roadmap." });
        return;
      }

      const milestone = roadmap.milestones.find((m) => m.id === req.params.milestoneId);
      if (!milestone) {
        res.status(404).json({ error: "Module not found in this roadmap." });
        return;
      }

      const workspace = await updateModuleLearningProgress({
        userId: req.user!.id,
        roadmapId: roadmap.id,
        milestone,
        careerSlug: roadmap.careerSlug,
        ...parsed.data,
      });

      res.json({ workspace });
    } catch (err) {
      console.error("Update module progress error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to save module learning progress." });
    }
  },
);
