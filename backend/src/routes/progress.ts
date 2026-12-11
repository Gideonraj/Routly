import { AssessmentStatus, MilestoneStatus, RoadmapStatus, StudyTaskStatus } from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { computeRoadmapProgress } from "../services/roadmapService.js";
import { getSkillGapForCareer } from "../services/skillGapService.js";
import { DAY_LABELS } from "../services/studyPlannerService.js";

function computeStreakDays(dates: Date[]): number {
  if (dates.length === 0) return 0;
  const keys = new Set(
    dates.map((d) => {
      const copy = new Date(d);
      copy.setHours(0, 0, 0, 0);
      return copy.getTime();
    }),
  );

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  let cursor: Date | null = keys.has(today.getTime())
    ? today
    : keys.has(yesterday.getTime())
      ? yesterday
      : null;

  if (!cursor) return 0;
  let streak = 0;
  while (keys.has(cursor.getTime())) {
    streak += 1;
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const progressRouter = Router();

progressRouter.get("/weekly", requireAuth, async (req: Request, res: Response) => {
  try {
    const activeSchedule = await prisma.studySchedule.findFirst({
      where: { userId: req.user!.id, isActive: true },
      orderBy: { updatedAt: "desc" },
      include: { tasks: true },
    });

    const tasks = activeSchedule?.tasks || [];
    const daily = DAY_LABELS.map((day, idx) => {
      const dayTasks = tasks.filter((t) => t.dayOfWeek === idx);
      const plannedMinutes = dayTasks.reduce((s, t) => s + t.durationMinutes, 0);
      const completedMinutes = dayTasks
        .filter((t) => t.status === StudyTaskStatus.COMPLETED)
        .reduce((s, t) => s + t.durationMinutes, 0);
      return {
        day,
        dayOfWeek: idx,
        plannedHours: Number((plannedMinutes / 60).toFixed(2)),
        completedHours: Number((completedMinutes / 60).toFixed(2)),
        totalTasks: dayTasks.length,
        completedTasks: dayTasks.filter((t) => t.status === StudyTaskStatus.COMPLETED).length,
      };
    });

    res.json({
      hasSchedule: Boolean(activeSchedule),
      studyMode: activeSchedule?.studyMode ?? null,
      daily,
    });
  } catch (err) {
    console.error("Weekly progress error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load weekly study analytics." });
  }
});

progressRouter.get("/skills", requireAuth, async (req: Request, res: Response) => {
  try {
    const snapshots = await prisma.skillGapSnapshot.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: "desc" },
      include: { careerPath: { select: { slug: true, title: true, domain: true } } },
    });

    res.json({
      snapshots: snapshots.map((s) => ({
        id: s.id,
        careerSlug: s.careerPath.slug,
        careerTitle: s.careerPath.title,
        domain: s.careerPath.domain,
        coveragePercent: s.coveragePercent,
        gapPercent: s.gapPercent,
        computedAt: s.computedAt,
        updatedAt: s.updatedAt,
      })),
    });
  } catch (err) {
    console.error("Skills progress error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load skill analytics." });
  }
});

progressRouter.get("/roadmaps", requireAuth, async (req: Request, res: Response) => {
  try {
    const roadmaps = await prisma.roadmap.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: "desc" },
      include: { milestones: { orderBy: { order: "asc" } } },
    });

    res.json({
      roadmaps: roadmaps.map((r) => ({
        id: r.id,
        title: r.title,
        targetRole: r.targetRole,
        status: r.status,
        studyMode: r.studyMode,
        estimatedWeeks: r.estimatedWeeks,
        progress: computeRoadmapProgress(r.milestones),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
    });
  } catch (err) {
    console.error("Roadmaps progress error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load roadmap analytics." });
  }
});

progressRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  try {
    const [
      allRoadmaps,
      activeSchedule,
      allCompletedTasks,
      allCompletedMilestones,
      completedAttempts,
      skillSnapshots,
    ] = await Promise.all([
      prisma.roadmap.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        include: { milestones: { orderBy: { order: "asc" } } },
      }),
      prisma.studySchedule.findFirst({
        where: { userId, isActive: true },
        orderBy: { updatedAt: "desc" },
        include: { tasks: true },
      }),
      prisma.studyTask.findMany({
        where: { userId, status: StudyTaskStatus.COMPLETED },
        select: { completedAt: true, durationMinutes: true },
      }),
      prisma.roadmapMilestone.findMany({
        where: { status: MilestoneStatus.COMPLETED, roadmap: { userId } },
        select: { completedAt: true },
      }),
      prisma.assessmentAttempt.findMany({
        where: { userId, status: AssessmentStatus.COMPLETED },
        orderBy: { completedAt: "asc" },
        include: {
          recommendations: {
            where: { rank: 1 },
            include: { careerPath: { select: { slug: true, title: true } } },
          },
        },
      }),
      prisma.skillGapSnapshot.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        include: { careerPath: { select: { slug: true, title: true } } },
      }),
    ]);

    const activeRoadmap =
      allRoadmaps.find((r) => r.status === RoadmapStatus.ACTIVE) ||
      allRoadmaps.find((r) => r.status === RoadmapStatus.PAUSED) ||
      null;

    const totalMilestonesAll = allRoadmaps.reduce((s, r) => s + r.milestones.length, 0);
    const completedMilestonesCount = allCompletedMilestones.length;
    const pendingMilestonesCount = Math.max(0, totalMilestonesAll - completedMilestonesCount);

    const scheduleTasks = activeSchedule?.tasks || [];
    const plannedMinutes = scheduleTasks.reduce((s, t) => s + t.durationMinutes, 0);
    const completedMinutesThisWeek = scheduleTasks
      .filter((t) => t.status === StudyTaskStatus.COMPLETED)
      .reduce((s, t) => s + t.durationMinutes, 0);
    const completedTasksThisWeek = scheduleTasks.filter(
      (t) => t.status === StudyTaskStatus.COMPLETED,
    ).length;

    const weeklyActivity = DAY_LABELS.map((day, idx) => {
      const dayTasks = scheduleTasks.filter((t) => t.dayOfWeek === idx);
      const planned = dayTasks.reduce((s, t) => s + t.durationMinutes, 0);
      const completed = dayTasks
        .filter((t) => t.status === StudyTaskStatus.COMPLETED)
        .reduce((s, t) => s + t.durationMinutes, 0);
      return {
        day,
        plannedHours: Number((planned / 60).toFixed(2)),
        completedHours: Number((completed / 60).toFixed(2)),
      };
    });

    const latestAttempt = completedAttempts[completedAttempts.length - 1] || null;
    const topRec = latestAttempt?.recommendations[0] || null;
    const targetSlug = activeRoadmap?.careerSlug || topRec?.careerPath.slug || null;
    const activeSkillGap = targetSlug ? await getSkillGapForCareer(userId, targetSlug, false) : null;

    const activityDates: Date[] = [];
    for (const t of allCompletedTasks) if (t.completedAt) activityDates.push(t.completedAt);
    for (const m of allCompletedMilestones) if (m.completedAt) activityDates.push(m.completedAt);

    res.json({
      learningOverview: {
        completedMilestones: completedMilestonesCount,
        pendingMilestones: pendingMilestonesCount,
        completedStudySessions: allCompletedTasks.length,
        plannedWeeklyHours: Number((plannedMinutes / 60).toFixed(1)),
        completedWeeklyHours: Number((completedMinutesThisWeek / 60).toFixed(1)),
      },
      skillDevelopment: activeSkillGap
        ? {
            careerTitle: activeSkillGap.careerTitle,
            coveragePercent: activeSkillGap.coveragePercent,
            gapPercent: activeSkillGap.gapPercent,
            existingCount: activeSkillGap.existingSkills.length,
            improveCount: activeSkillGap.skillsToImprove.length,
            missingCount: activeSkillGap.missingSkills.length,
            snapshots: skillSnapshots.map((s) => ({
              careerTitle: s.careerPath.title,
              coveragePercent: s.coveragePercent,
              updatedAt: s.updatedAt,
            })),
          }
        : null,
      roadmapProgress: {
        activeRoadmap: activeRoadmap
          ? {
              id: activeRoadmap.id,
              title: activeRoadmap.title,
              status: activeRoadmap.status,
              progress: computeRoadmapProgress(activeRoadmap.milestones),
              currentPhase:
                activeRoadmap.milestones.find((m) => m.status !== MilestoneStatus.COMPLETED)
                  ?.phaseTitle || "All phases completed",
            }
          : null,
        historicalRoadmaps: allRoadmaps.map((r) => ({
          id: r.id,
          title: r.title,
          targetRole: r.targetRole,
          status: r.status,
          progressPercent: computeRoadmapProgress(r.milestones).progressPercent,
          updatedAt: r.updatedAt,
        })),
      },
      studyConsistency: {
        completedSessionsThisWeek: completedTasksThisWeek,
        totalSessionsThisWeek: scheduleTasks.length,
        completionPercent:
          scheduleTasks.length > 0
            ? Math.round((completedTasksThisWeek / scheduleTasks.length) * 100)
            : 0,
        streakDays: computeStreakDays(activityDates),
        weeklyActivity,
      },
      careerReadiness: {
        // Kept explicitly separate — never combined into a misleading composite score
        topCareerTitle: topRec?.careerPath.title ?? null,
        interestCompatibility: topRec?.interestScore ?? null,
        skillReadiness: topRec?.skillReadinessScore ?? null,
        skillCoverage: activeSkillGap?.coveragePercent ?? null,
        assessmentHistory: completedAttempts.map((a, idx) => ({
          attemptNumber: idx + 1,
          completedAt: a.completedAt,
          topCareer: a.recommendations[0]?.careerPath.title ?? null,
          matchScore: a.recommendations[0]?.matchScore ?? null,
          interestScore: a.recommendations[0]?.interestScore ?? null,
          skillReadinessScore: a.recommendations[0]?.skillReadinessScore ?? null,
        })),
      },
    });
  } catch (err) {
    console.error("Progress analytics error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load learning analytics." });
  }
});
