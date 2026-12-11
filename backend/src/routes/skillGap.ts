import { Router, type Request, type Response } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrfToken } from "../middleware/csrf.js";
import {
  getSkillGapForCareer,
  getTopRecommendedSkillGaps,
} from "../services/skillGapService.js";

const slugParamSchema = z.object({
  careerSlug: z.string().trim().min(1).max(100),
});

export const skillGapRouter = Router();

skillGapRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  try {
    const result = await getTopRecommendedSkillGaps(req.user!.id);
    res.json(result);
  } catch (err) {
    console.error("Skill gap list error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to compute skill gap analysis." });
  }
});

skillGapRouter.get("/:careerSlug", requireAuth, async (req: Request, res: Response) => {
  const parsed = slugParamSchema.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid career slug." });
    return;
  }

  try {
    const analysis = await getSkillGapForCareer(req.user!.id, parsed.data.careerSlug, false);
    if (!analysis) {
      res.status(404).json({ error: "Career path not found." });
      return;
    }
    res.json({ analysis });
  } catch (err) {
    console.error("Skill gap detail error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load skill gap for this career." });
  }
});

skillGapRouter.post(
  "/:careerSlug/refresh",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = slugParamSchema.safeParse(req.params);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid career slug." });
      return;
    }

    try {
      const analysis = await getSkillGapForCareer(req.user!.id, parsed.data.careerSlug, true);
      if (!analysis) {
        res.status(404).json({ error: "Career path not found." });
        return;
      }
      res.json({ analysis, refreshed: true });
    } catch (err) {
      console.error("Skill gap refresh error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to refresh skill gap analysis." });
    }
  },
);
