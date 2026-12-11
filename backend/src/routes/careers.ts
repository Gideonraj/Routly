import { AssessmentStatus } from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { CAREER_DOMAINS } from "../data/careerCatalogue.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";

const listCareersQuerySchema = z.object({
  domain: z.string().trim().max(100).optional(),
  search: z.string().trim().max(100).optional(),
});

const slugParamSchema = z.object({
  slug: z.string().trim().min(1).max(100),
});

const idParamSchema = z.object({
  id: z.string().trim().min(1).max(64),
});

export const careersRouter = Router();

careersRouter.get("/", async (req: Request, res: Response) => {
  const parsed = listCareersQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query parameters." });
    return;
  }

  const { domain, search } = parsed.data;

  try {
    const careers = await prisma.careerPath.findMany({
      where: {
        ...(domain && domain !== "all" ? { domain } : {}),
      },
      orderBy: [{ domain: "asc" }, { title: "asc" }],
    });

    const filtered = search
      ? careers.filter((c) => {
          const q = search.toLowerCase();
          return (
            c.title.toLowerCase().includes(q) ||
            c.domain.toLowerCase().includes(q) ||
            c.description.toLowerCase().includes(q)
          );
        })
      : careers;

    // Optionally enrich with the logged-in user's latest completed assessment scores
    const userId = req.session?.userId;
    const recommendationByCareerId = new Map<
      string,
      {
        recommendationId: string;
        matchScore: number;
        interestScore: number;
        skillReadinessScore: number;
        rank: number;
        reasons: unknown;
        skillHighlights: unknown;
      }
    >();

    if (userId) {
      const latestCompleted = await prisma.assessmentAttempt.findFirst({
        where: { userId, status: AssessmentStatus.COMPLETED },
        orderBy: { completedAt: "desc" },
        include: {
          recommendations: {
            orderBy: { rank: "asc" },
          },
        },
      });

      if (latestCompleted) {
        for (const rec of latestCompleted.recommendations) {
          recommendationByCareerId.set(rec.careerPathId, {
            recommendationId: rec.id,
            matchScore: rec.matchScore,
            interestScore: rec.interestScore,
            skillReadinessScore: rec.skillReadinessScore,
            rank: rec.rank,
            reasons: rec.reasons,
            skillHighlights: rec.skillHighlights,
          });
        }
      }
    }

    const enriched = filtered.map((career) => ({
      ...career,
      recommendation: recommendationByCareerId.get(career.id) || null,
    }));

    // Sort by user's recommendation rank first when available
    if (recommendationByCareerId.size > 0) {
      enriched.sort((a, b) => {
        const rankA = a.recommendation?.rank ?? 999;
        const rankB = b.recommendation?.rank ?? 999;
        if (rankA !== rankB) return rankA - rankB;
        return a.title.localeCompare(b.title);
      });
    }

    res.json({
      domains: CAREER_DOMAINS,
      hasPersonalizedScores: recommendationByCareerId.size > 0,
      careers: enriched,
    });
  } catch (err) {
    console.error("List careers error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load career catalogue." });
  }
});

careersRouter.get("/recommendations", requireAuth, async (req: Request, res: Response) => {
  try {
    const latestCompleted = await prisma.assessmentAttempt.findFirst({
      where: {
        userId: req.user!.id,
        status: AssessmentStatus.COMPLETED,
      },
      orderBy: { completedAt: "desc" },
      include: {
        recommendations: {
          orderBy: { rank: "asc" },
          include: { careerPath: true },
        },
      },
    });

    if (!latestCompleted) {
      res.json({
        hasAssessment: false,
        attempt: null,
        topRecommendations: [],
        allRecommendations: [],
      });
      return;
    }

    res.json({
      hasAssessment: true,
      attempt: {
        id: latestCompleted.id,
        assessmentVersion: latestCompleted.assessmentVersion,
        completedAt: latestCompleted.completedAt,
        summaryData: latestCompleted.summaryData,
      },
      topRecommendations: latestCompleted.recommendations.slice(0, 5),
      allRecommendations: latestCompleted.recommendations,
    });
  } catch (err) {
    console.error("List recommendations error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load career recommendations." });
  }
});

careersRouter.get("/recommendations/:id", requireAuth, async (req: Request, res: Response) => {
  const parsed = idParamSchema.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid recommendation ID." });
    return;
  }

  try {
    const recommendation = await prisma.careerRecommendation.findUnique({
      where: { id: parsed.data.id },
      include: {
        careerPath: true,
        attempt: {
          select: {
            id: true,
            assessmentVersion: true,
            completedAt: true,
            summaryData: true,
          },
        },
      },
    });

    if (!recommendation) {
      res.status(404).json({ error: "Career recommendation not found." });
      return;
    }

    if (recommendation.userId !== req.user!.id) {
      res.status(403).json({ error: "You do not have permission to view this recommendation." });
      return;
    }

    res.json({ recommendation });
  } catch (err) {
    console.error("Fetch recommendation detail error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load career recommendation." });
  }
});

careersRouter.get("/:slug", async (req: Request, res: Response) => {
  const parsed = slugParamSchema.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid career slug." });
    return;
  }

  try {
    const career = await prisma.careerPath.findUnique({
      where: { slug: parsed.data.slug },
    });

    if (!career) {
      res.status(404).json({ error: "Career path not found." });
      return;
    }

    let recommendation = null;
    const userId = req.session?.userId;
    if (userId) {
      const latestCompleted = await prisma.assessmentAttempt.findFirst({
        where: { userId, status: AssessmentStatus.COMPLETED },
        orderBy: { completedAt: "desc" },
        select: { id: true },
      });

      if (latestCompleted) {
        recommendation = await prisma.careerRecommendation.findUnique({
          where: {
            attemptId_careerPathId: {
              attemptId: latestCompleted.id,
              careerPathId: career.id,
            },
          },
        });
      }
    }

    res.json({ career, recommendation });
  } catch (err) {
    console.error("Fetch career detail error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load career details." });
  }
});
