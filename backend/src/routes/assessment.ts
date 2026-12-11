import { AssessmentStatus, Prisma } from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { z } from "zod";
import {
  ASSESSMENT_QUESTIONS,
  ASSESSMENT_SECTIONS,
  ASSESSMENT_VERSION,
  QUESTION_BY_ID,
  validateAnswerForQuestion,
  type AnswerValue,
} from "../data/assessmentQuestionBank.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { verifyCsrfToken } from "../middleware/csrf.js";
import { enhanceRecommendationsWithGroq } from "../services/aiExplanationService.js";
import { runRecommendationEngine } from "../services/recommendationEngine.js";

const startAttemptSchema = z
  .object({
    forceNew: z.boolean().optional(),
  })
  .strict()
  .optional();

const responseItemSchema = z
  .object({
    questionId: z.string().trim().min(1).max(64),
    answer: z.unknown(),
  })
  .strict();

const saveResponsesSchema = z
  .object({
    responses: z.array(responseItemSchema).min(1).max(40),
  })
  .strict();

const submitAttemptSchema = z
  .object({
    responses: z.array(responseItemSchema).max(40).optional(),
  })
  .strict()
  .optional();

const attemptIdParamSchema = z.object({
  attemptId: z.string().trim().min(1).max(64),
});

function formatResponsesMap(
  responses: Array<{ questionId: string; answerData: Prisma.JsonValue }>,
): Record<string, AnswerValue> {
  const map: Record<string, AnswerValue> = {};
  for (const r of responses) {
    map[r.questionId] = r.answerData as AnswerValue;
  }
  return map;
}

function asStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

export const assessmentRouter = Router();

assessmentRouter.get("/questions", (_req: Request, res: Response) => {
  res.json({
    version: ASSESSMENT_VERSION,
    totalQuestions: ASSESSMENT_QUESTIONS.length,
    sections: ASSESSMENT_SECTIONS,
    questions: ASSESSMENT_QUESTIONS,
  });
});

assessmentRouter.post("/start", requireAuth, verifyCsrfToken, async (req: Request, res: Response) => {
  const parsed = startAttemptSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid start assessment payload." });
    return;
  }

  const forceNew = parsed.data?.forceNew === true;

  try {
    if (!forceNew) {
      const existingInProgress = await prisma.assessmentAttempt.findFirst({
        where: {
          userId: req.user!.id,
          status: AssessmentStatus.IN_PROGRESS,
          assessmentVersion: ASSESSMENT_VERSION,
        },
        orderBy: { updatedAt: "desc" },
        include: {
          responses: {
            select: { questionId: true, answerData: true, updatedAt: true },
          },
        },
      });

      if (existingInProgress) {
        res.status(200).json({
          resumed: true,
          attempt: {
            id: existingInProgress.id,
            assessmentVersion: existingInProgress.assessmentVersion,
            status: existingInProgress.status,
            startedAt: existingInProgress.startedAt,
            updatedAt: existingInProgress.updatedAt,
            responses: formatResponsesMap(existingInProgress.responses),
          },
        });
        return;
      }
    }

    const created = await prisma.assessmentAttempt.create({
      data: {
        userId: req.user!.id,
        assessmentVersion: ASSESSMENT_VERSION,
        status: AssessmentStatus.IN_PROGRESS,
      },
    });

    res.status(201).json({
      resumed: false,
      attempt: {
        id: created.id,
        assessmentVersion: created.assessmentVersion,
        status: created.status,
        startedAt: created.startedAt,
        updatedAt: created.updatedAt,
        responses: {},
      },
    });
  } catch (err) {
    console.error("Start assessment error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to start assessment." });
  }
});

assessmentRouter.put(
  "/:attemptId/responses",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const paramParsed = attemptIdParamSchema.safeParse(req.params);
    if (!paramParsed.success) {
      res.status(400).json({ error: "Invalid attempt ID." });
      return;
    }

    const bodyParsed = saveResponsesSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      const first = bodyParsed.error.issues[0];
      res.status(400).json({ error: first?.message || "Invalid responses payload." });
      return;
    }

    try {
      const attempt = await prisma.assessmentAttempt.findUnique({
        where: { id: paramParsed.data.attemptId },
      });

      if (!attempt) {
        res.status(404).json({ error: "Assessment attempt not found." });
        return;
      }

      if (attempt.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to modify this assessment." });
        return;
      }

      if (attempt.status === AssessmentStatus.COMPLETED) {
        res.status(409).json({ error: "Completed assessments cannot be modified." });
        return;
      }

      // Validate and deduplicate submitted answers
      const normalizedByQuestion = new Map<string, AnswerValue>();
      for (const item of bodyParsed.data.responses) {
        const question = QUESTION_BY_ID.get(item.questionId);
        if (!question) {
          res.status(400).json({ error: `Unknown questionId "${item.questionId}".` });
          return;
        }

        const validation = validateAnswerForQuestion(question, item.answer);
        if (!validation.valid) {
          res.status(400).json({ error: validation.error, questionId: question.id });
          return;
        }

        normalizedByQuestion.set(question.id, validation.normalized);
      }

      await prisma.$transaction(async (tx) => {
        for (const [questionId, normalizedAnswer] of normalizedByQuestion.entries()) {
          await tx.assessmentResponse.upsert({
            where: {
              attemptId_questionId: {
                attemptId: attempt.id,
                questionId,
              },
            },
            create: {
              attemptId: attempt.id,
              questionId,
              answerData: normalizedAnswer as Prisma.InputJsonValue,
            },
            update: {
              answerData: normalizedAnswer as Prisma.InputJsonValue,
            },
          });
        }

        await tx.assessmentAttempt.update({
          where: { id: attempt.id },
          data: { updatedAt: new Date() },
        });
      });

      const saved = await prisma.assessmentResponse.findMany({
        where: { attemptId: attempt.id },
        select: { questionId: true, answerData: true },
      });

      res.json({
        attemptId: attempt.id,
        savedCount: normalizedByQuestion.size,
        totalAnswered: saved.length,
        responses: formatResponsesMap(saved),
      });
    } catch (err) {
      console.error("Save responses error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to save assessment responses." });
    }
  },
);

assessmentRouter.post(
  "/:attemptId/submit",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const paramParsed = attemptIdParamSchema.safeParse(req.params);
    if (!paramParsed.success) {
      res.status(400).json({ error: "Invalid attempt ID." });
      return;
    }

    const bodyParsed = submitAttemptSchema.safeParse(req.body ?? {});
    if (!bodyParsed.success) {
      res.status(400).json({ error: "Invalid submit payload." });
      return;
    }

    try {
      const attempt = await prisma.assessmentAttempt.findUnique({
        where: { id: paramParsed.data.attemptId },
        include: {
          responses: {
            select: { questionId: true, answerData: true },
          },
        },
      });

      if (!attempt) {
        res.status(404).json({ error: "Assessment attempt not found." });
        return;
      }

      if (attempt.userId !== req.user!.id) {
        res.status(403).json({ error: "You do not have permission to submit this assessment." });
        return;
      }

      if (attempt.status === AssessmentStatus.COMPLETED) {
        res.status(409).json({ error: "This assessment attempt has already been submitted." });
        return;
      }

      const answersMap = formatResponsesMap(attempt.responses);

      // Merge any final responses provided in the submit payload
      const incoming = bodyParsed.data?.responses || [];
      const incomingValidated = new Map<string, AnswerValue>();
      for (const item of incoming) {
        const question = QUESTION_BY_ID.get(item.questionId);
        if (!question) {
          res.status(400).json({ error: `Unknown questionId "${item.questionId}".` });
          return;
        }
        const validation = validateAnswerForQuestion(question, item.answer);
        if (!validation.valid) {
          res.status(400).json({ error: validation.error, questionId: question.id });
          return;
        }
        incomingValidated.set(question.id, validation.normalized);
        answersMap[question.id] = validation.normalized;
      }

      // Verify all required questions are answered and valid
      const missingQuestionIds: string[] = [];
      for (const question of ASSESSMENT_QUESTIONS) {
        if (!question.required) continue;
        const answer = answersMap[question.id];
        if (answer === undefined) {
          missingQuestionIds.push(question.id);
          continue;
        }
        const check = validateAnswerForQuestion(question, answer);
        if (!check.valid) {
          res.status(400).json({ error: check.error, questionId: question.id });
          return;
        }
      }

      if (missingQuestionIds.length > 0) {
        res.status(400).json({
          error: `Please answer all required questions before submitting (${missingQuestionIds.length} remaining).`,
          missingQuestionIds,
        });
        return;
      }

      // Load student context and career paths from MySQL
      const [userContext, careerPaths] = await Promise.all([
        prisma.user.findUnique({
          where: { id: req.user!.id },
          select: {
            studentProfile: {
              select: { branch: true, currentYear: true, educationLevel: true },
            },
            careerPreference: {
              select: {
                preferredDomains: true,
                preferredRoles: true,
                preferredWorkMode: true,
                weeklyStudyHours: true,
              },
            },
          },
        }),
        prisma.careerPath.findMany({
          select: { id: true, slug: true },
        }),
      ]);

      const careerIdBySlug = new Map(careerPaths.map((c) => [c.slug, c.id]));
      if (careerIdBySlug.size === 0) {
        res.status(503).json({
          error: "Career catalogue is not initialized. Please seed career paths first.",
        });
        return;
      }

      // 1. Run deterministic scoring engine (independent of AI)
      const deterministicResult = runRecommendationEngine(answersMap, {
        profile: userContext?.studentProfile,
        preferences: userContext?.careerPreference
          ? {
              preferredDomains: asStringArray(userContext.careerPreference.preferredDomains),
              preferredRoles: asStringArray(userContext.careerPreference.preferredRoles),
              preferredWorkMode: userContext.careerPreference.preferredWorkMode,
              weeklyStudyHours: userContext.careerPreference.weeklyStudyHours,
            }
          : null,
      });

      // 2. Optionally enhance explanations via Groq (never fails submission, never alters scores)
      const finalResult = await enhanceRecommendationsWithGroq(deterministicResult);

      // 3. Persist atomically inside a Prisma transaction
      const completedAt = new Date();
      const savedRecommendations = await prisma.$transaction(async (tx) => {
        for (const [questionId, normalizedAnswer] of incomingValidated.entries()) {
          await tx.assessmentResponse.upsert({
            where: {
              attemptId_questionId: {
                attemptId: attempt.id,
                questionId,
              },
            },
            create: {
              attemptId: attempt.id,
              questionId,
              answerData: normalizedAnswer as Prisma.InputJsonValue,
            },
            update: {
              answerData: normalizedAnswer as Prisma.InputJsonValue,
            },
          });
        }

        await tx.assessmentAttempt.update({
          where: { id: attempt.id },
          data: {
            status: AssessmentStatus.COMPLETED,
            completedAt,
            summaryData: finalResult.summaryData as unknown as Prisma.InputJsonValue,
          },
        });

        await tx.careerRecommendation.deleteMany({
          where: { attemptId: attempt.id },
        });

        const createdRecs = [];
        for (const rec of finalResult.allRanked) {
          const careerPathId = careerIdBySlug.get(rec.slug);
          if (!careerPathId) continue;

          const created = await tx.careerRecommendation.create({
            data: {
              userId: req.user!.id,
              attemptId: attempt.id,
              careerPathId,
              matchScore: rec.matchScore,
              interestScore: rec.interestScore,
              skillReadinessScore: rec.skillReadinessScore,
              rank: rec.rank,
              reasons: {
                bullets: rec.reasons,
                nextSteps: rec.nextSteps,
              } as Prisma.InputJsonValue,
              skillHighlights: rec.skillHighlights as unknown as Prisma.InputJsonValue,
            },
            include: {
              careerPath: true,
            },
          });
          createdRecs.push(created);
        }

        return createdRecs;
      });

      res.status(200).json({
        attempt: {
          id: attempt.id,
          assessmentVersion: attempt.assessmentVersion,
          status: AssessmentStatus.COMPLETED,
          completedAt,
          summaryData: finalResult.summaryData,
        },
        topRecommendations: savedRecommendations.slice(0, 5),
        totalRanked: savedRecommendations.length,
      });
    } catch (err) {
      console.error("Submit assessment error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to complete assessment submission." });
    }
  },
);

assessmentRouter.get("/latest", requireAuth, async (req: Request, res: Response) => {
  try {
    const [inProgressAttempt, latestCompleted] = await Promise.all([
      prisma.assessmentAttempt.findFirst({
        where: {
          userId: req.user!.id,
          status: AssessmentStatus.IN_PROGRESS,
        },
        orderBy: { updatedAt: "desc" },
        include: {
          responses: { select: { questionId: true, answerData: true } },
        },
      }),
      prisma.assessmentAttempt.findFirst({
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
      }),
    ]);

    res.json({
      inProgressAttempt: inProgressAttempt
        ? {
            id: inProgressAttempt.id,
            assessmentVersion: inProgressAttempt.assessmentVersion,
            status: inProgressAttempt.status,
            startedAt: inProgressAttempt.startedAt,
            updatedAt: inProgressAttempt.updatedAt,
            responses: formatResponsesMap(inProgressAttempt.responses),
          }
        : null,
      latestCompletedAttempt: latestCompleted
        ? {
            id: latestCompleted.id,
            assessmentVersion: latestCompleted.assessmentVersion,
            status: latestCompleted.status,
            startedAt: latestCompleted.startedAt,
            completedAt: latestCompleted.completedAt,
            summaryData: latestCompleted.summaryData,
            topRecommendations: latestCompleted.recommendations.slice(0, 5),
            totalRanked: latestCompleted.recommendations.length,
          }
        : null,
    });
  } catch (err) {
    console.error("Fetch latest assessment error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load assessment status." });
  }
});

assessmentRouter.get("/history", requireAuth, async (req: Request, res: Response) => {
  try {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: {
        _count: { select: { responses: true } },
        recommendations: {
          where: { rank: { lte: 3 } },
          orderBy: { rank: "asc" },
          include: {
            careerPath: { select: { slug: true, title: true, domain: true } },
          },
        },
      },
    });

    res.json({
      attempts: attempts.map((a) => ({
        id: a.id,
        assessmentVersion: a.assessmentVersion,
        status: a.status,
        startedAt: a.startedAt,
        completedAt: a.completedAt,
        answeredCount: a._count.responses,
        topMatches: a.recommendations.map((r) => ({
          id: r.id,
          rank: r.rank,
          matchScore: r.matchScore,
          slug: r.careerPath.slug,
          title: r.careerPath.title,
          domain: r.careerPath.domain,
        })),
      })),
    });
  } catch (err) {
    console.error("Fetch assessment history error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load assessment history." });
  }
});
