import {
  AssessmentStatus,
  MilestoneStatus,
  Prisma,
  ResourceCategory,
  ResourceVerificationStatus,
  RoadmapStatus,
  UserRole,
} from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { validateResourceUrl } from "../data/learningResourceCatalogue.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { verifyCsrfToken } from "../middleware/csrf.js";
import { getSkillGapForCareer } from "../services/skillGapService.js";
import { verifyYouTubeVideo } from "../services/youtubeService.js";

const listResourcesQuerySchema = z.object({
  category: z.nativeEnum(ResourceCategory).optional(),
  skill: z.string().trim().max(80).optional(),
  career: z.string().trim().max(100).optional(),
  search: z.string().trim().max(100).optional(),
});

function asStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

export const resourcesRouter = Router();

resourcesRouter.get("/", async (req: Request, res: Response) => {
  const parsed = listResourcesQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid resource filter parameters." });
    return;
  }

  const { category, skill, career, search } = parsed.data;

  try {
    const all = await prisma.learningResource.findMany({
      where: {
        ...(category ? { category } : {}),
      },
      orderBy: [{ category: "asc" }, { title: "asc" }],
    });

    const filtered = all.filter((r) => {
      const rSkills = asStringArray(r.skills);
      const rCareers = asStringArray(r.careerSlugs);

      if (skill && !rSkills.some((s) => s.toLowerCase().includes(skill.toLowerCase()))) {
        return false;
      }
      if (career && career !== "all" && !rCareers.includes(career)) {
        return false;
      }
      if (search) {
        const q = search.toLowerCase();
        const matchesText =
          r.title.toLowerCase().includes(q) ||
          r.source.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          rSkills.some((s) => s.toLowerCase().includes(q));
        if (!matchesText) return false;
      }
      return true;
    });

    res.json({
      categories: Object.values(ResourceCategory),
      resources: filtered,
    });
  } catch (err) {
    console.error("List resources error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load learning resources." });
  }
});

resourcesRouter.get("/recommended", requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  try {
    const [allResources, activeRoadmap, latestAssessment] = await Promise.all([
      prisma.learningResource.findMany({ orderBy: { title: "asc" } }),
      prisma.roadmap.findFirst({
        where: { userId, status: { in: [RoadmapStatus.ACTIVE, RoadmapStatus.PAUSED] } },
        orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
        include: { milestones: { orderBy: { order: "asc" } } },
      }),
      prisma.assessmentAttempt.findFirst({
        where: { userId, status: AssessmentStatus.COMPLETED },
        orderBy: { completedAt: "desc" },
        include: {
          recommendations: {
            orderBy: { rank: "asc" },
            take: 3,
            include: { careerPath: { select: { slug: true, title: true } } },
          },
        },
      }),
    ]);

    const targetSlug =
      activeRoadmap?.careerSlug || latestAssessment?.recommendations[0]?.careerPath.slug || null;
    const targetTitle =
      activeRoadmap?.targetRole || latestAssessment?.recommendations[0]?.careerPath.title || null;

    const skillGap = targetSlug ? await getSkillGapForCareer(userId, targetSlug, false) : null;
    const missingSkills = new Set(
      (skillGap?.missingSkills || []).map((s) => s.skill.toLowerCase()),
    );
    const improveSkills = new Set(
      (skillGap?.skillsToImprove || []).map((s) => s.skill.toLowerCase()),
    );

    const incompleteMilestoneSkills = new Set<string>();
    const nextMilestone = activeRoadmap?.milestones.find(
      (m) => m.status !== MilestoneStatus.COMPLETED,
    );
    for (const m of activeRoadmap?.milestones || []) {
      if (m.status !== MilestoneStatus.COMPLETED) {
        for (const s of asStringArray(m.skills)) {
          incompleteMilestoneSkills.add(s.toLowerCase());
        }
      }
    }

    const summaryData = latestAssessment?.summaryData as
      | { learningPreferences?: string[] }
      | null
      | undefined;
    const learningStyles = new Set(
      Array.isArray(summaryData?.learningPreferences) ? summaryData.learningPreferences : [],
    );

    const scored = allResources.map((res) => {
      const rSkills = asStringArray(res.skills);
      const rCareers = asStringArray(res.careerSlugs);
      const rStyles = asStringArray(res.learningStyles);

      let score = 0;
      const matchReasons: string[] = [];

      const matchedRoadmapSkills = rSkills.filter((s) =>
        incompleteMilestoneSkills.has(s.toLowerCase()),
      );
      if (matchedRoadmapSkills.length > 0) {
        score += 45 + matchedRoadmapSkills.length * 10;
        matchReasons.push(`Supports pending roadmap skill: ${matchedRoadmapSkills.join(", ")}`);
      }

      const matchedMissing = rSkills.filter((s) => missingSkills.has(s.toLowerCase()));
      if (matchedMissing.length > 0) {
        score += 35 + matchedMissing.length * 8;
        matchReasons.push(`Addresses missing skill: ${matchedMissing.join(", ")}`);
      }

      const matchedImprove = rSkills.filter((s) => improveSkills.has(s.toLowerCase()));
      if (matchedImprove.length > 0) {
        score += 20;
        matchReasons.push(`Strengthens skill: ${matchedImprove.join(", ")}`);
      }

      if (targetSlug && rCareers.includes(targetSlug)) {
        score += 20;
        if (targetTitle && matchReasons.length === 0) {
          matchReasons.push(`Aligned with ${targetTitle}`);
        }
      }

      if (rStyles.some((st) => learningStyles.has(st))) {
        score += 10;
      }

      return {
        ...res,
        relevanceScore: score,
        matchReasons,
        matchesRoadmap: matchedRoadmapSkills.length > 0,
      };
    });

    const ranked = scored
      .filter((r) => r.relevanceScore > 0)
      .sort((a, b) => b.relevanceScore - a.relevanceScore);

    res.json({
      targetCareer: targetSlug ? { slug: targetSlug, title: targetTitle } : null,
      nextMilestoneTitle: nextMilestone?.title ?? null,
      recommendedForYou: ranked.slice(0, 8),
      basedOnRoadmap: ranked.filter((r) => r.matchesRoadmap).slice(0, 6),
    });
  } catch (err) {
    console.error("Recommended resources error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load recommended resources." });
  }
});

resourcesRouter.get("/:id", async (req: Request, res: Response) => {
  try {
    const resource = await prisma.learningResource.findFirst({
      where: {
        OR: [{ id: req.params.id }, { slug: req.params.id }],
      },
    });
    if (!resource) {
      res.status(404).json({ error: "Learning resource not found." });
      return;
    }
    res.json({ resource });
  } catch (err) {
    console.error("Get resource error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load resource." });
  }
});

// Admin Resource Management Endpoints
const adminResourceBodySchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    source: z.string().trim().min(2).max(120),
    category: z.nativeEnum(ResourceCategory),
    url: z.string().trim().url().max(500),
    description: z.string().trim().min(10).max(1500),
    skills: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
    careerSlugs: z.array(z.string().trim().min(1).max(100)).default([]),
    learningStyles: z.array(z.string().trim().min(1).max(60)).default([]),
    difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]).default("Beginner"),
    language: z.string().trim().min(2).max(40).default("English"),
    youtubeVideoId: z.string().trim().max(32).nullable().optional(),
    channelName: z.string().trim().max(120).nullable().optional(),
    thumbnailUrl: z.string().trim().max(500).nullable().optional(),
    duration: z.string().trim().max(32).nullable().optional(),
    embeddable: z.boolean().optional(),
    moduleKeywords: z.array(z.string().trim().min(1).max(60)).optional(),
    verificationStatus: z.nativeEnum(ResourceVerificationStatus).optional(),
  })
  .strict();

const adminUpdateResourceSchema = adminResourceBodySchema.partial();

resourcesRouter.post(
  "/verify-youtube",
  requireAuth,
  requireRole(UserRole.ADMIN),
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const input = typeof req.body?.urlOrId === "string" ? req.body.urlOrId : "";
    if (!input.trim()) {
      res.status(400).json({ error: "Provide a YouTube URL or video ID." });
      return;
    }
    const result = await verifyYouTubeVideo(input);
    res.status(result.valid ? 200 : 400).json({ verification: result });
  },
);

resourcesRouter.post(
  "/",
  requireAuth,
  requireRole(UserRole.ADMIN),
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = adminResourceBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid resource payload." });
      return;
    }

    const data = parsed.data;
    const urlCheck = validateResourceUrl(data.url);
    if (!urlCheck.valid) {
      res.status(400).json({ error: "Only valid HTTPS resource URLs are permitted." });
      return;
    }

    try {
      let youtubeVideoId = data.youtubeVideoId ?? null;
      let channelName = data.channelName ?? null;
      let thumbnailUrl = data.thumbnailUrl ?? null;
      let duration = data.duration ?? null;
      let embeddable = data.embeddable ?? true;
      let verificationStatus = data.verificationStatus ?? ResourceVerificationStatus.FORMAT_VALIDATED;

      if (data.category === ResourceCategory.VIDEO || youtubeVideoId) {
        const yt = await verifyYouTubeVideo(youtubeVideoId || data.url);
        if (!yt.valid || !yt.videoId) {
          res.status(400).json({ error: yt.error || "Unable to verify YouTube video." });
          return;
        }
        youtubeVideoId = yt.videoId;
        channelName = channelName || yt.channelName || data.source;
        thumbnailUrl = thumbnailUrl || yt.thumbnailUrl;
        duration = duration || yt.duration || null;
        embeddable = yt.embeddable;
        verificationStatus = ResourceVerificationStatus.VERIFIED;
      }

      const slugBase = data.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 90);
      const slug = `${slugBase}-${Date.now().toString(36)}`;

      const created = await prisma.learningResource.create({
        data: {
          slug,
          title: data.title,
          source: data.source,
          category: data.category,
          url: data.url,
          description: data.description,
          skills: data.skills,
          careerSlugs: data.careerSlugs,
          learningStyles: data.learningStyles,
          difficulty: data.difficulty,
          language: data.language,
          youtubeVideoId,
          channelName,
          thumbnailUrl,
          duration,
          embeddable,
          moduleKeywords: data.moduleKeywords ?? [],
          verificationStatus,
          lastVerifiedAt:
            verificationStatus === ResourceVerificationStatus.VERIFIED ? new Date() : null,
        },
      });

      res.status(201).json({ resource: created });
    } catch (err) {
      console.error("Create resource error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to create learning resource." });
    }
  },
);

resourcesRouter.patch(
  "/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = adminUpdateResourceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid resource update payload." });
      return;
    }

    try {
      const existing = await prisma.learningResource.findUnique({ where: { id: req.params.id } });
      if (!existing) {
        res.status(404).json({ error: "Learning resource not found." });
        return;
      }

      const updated = await prisma.learningResource.update({
        where: { id: existing.id },
        data: {
          ...parsed.data,
          ...(parsed.data.verificationStatus === ResourceVerificationStatus.VERIFIED
            ? { lastVerifiedAt: new Date() }
            : {}),
        },
      });

      res.json({ resource: updated });
    } catch (err) {
      console.error("Update resource error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to update learning resource." });
    }
  },
);

resourcesRouter.delete(
  "/:id",
  requireAuth,
  requireRole(UserRole.ADMIN),
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    try {
      const existing = await prisma.learningResource.findUnique({ where: { id: req.params.id } });
      if (!existing) {
        res.status(404).json({ error: "Learning resource not found." });
        return;
      }
      await prisma.learningResource.delete({ where: { id: existing.id } });
      res.json({ deleted: true });
    } catch (err) {
      console.error("Delete resource error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to delete learning resource." });
    }
  },
);
