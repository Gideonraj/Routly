import { AssessmentStatus, MilestoneStatus, RoadmapStatus, StudyTaskStatus } from "@prisma/client";
import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { computeRoadmapProgress } from "../services/roadmapService.js";
import { getSkillGapForCareer, type CareerSkillGapAnalysis } from "../services/skillGapService.js";

function computeActivityStreakDays(dates: Date[]): number {
  if (dates.length === 0) return 0;

  const dayKeys = new Set(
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

  let cursor: Date | null = null;
  if (dayKeys.has(today.getTime())) {
    cursor = today;
  } else if (dayKeys.has(yesterday.getTime())) {
    cursor = yesterday;
  } else {
    return 0;
  }

  let streak = 0;
  while (dayKeys.has(cursor.getTime())) {
    streak += 1;
    cursor = new Date(cursor);
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export const dashboardRouter = Router();

dashboardRouter.get("/", requireAuth, async (req: Request, res: Response) => {
  const userId = req.user!.id;

  try {
    const [
      studentProfile,
      latestCompletedAssessment,
      allRoadmaps,
      activeSchedule,
      completedTasksAllTime,
      completedMilestonesAllTime,
    ] = await Promise.all([
      prisma.studentProfile.findUnique({
        where: { userId },
        select: { branch: true, currentYear: true, institution: true, educationLevel: true },
      }),
      prisma.assessmentAttempt.findFirst({
        where: { userId, status: AssessmentStatus.COMPLETED },
        orderBy: { completedAt: "desc" },
        include: {
          recommendations: {
            orderBy: { rank: "asc" },
            take: 5,
            include: { careerPath: true },
          },
        },
      }),
      prisma.roadmap.findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        include: {
          milestones: { orderBy: { order: "asc" } },
          careerPath: { select: { slug: true, title: true, domain: true } },
        },
      }),
      prisma.studySchedule.findFirst({
        where: { userId, isActive: true },
        orderBy: { updatedAt: "desc" },
        include: {
          tasks: {
            orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
            include: { milestone: { select: { id: true, title: true } } },
          },
        },
      }),
      prisma.studyTask.findMany({
        where: { userId, status: StudyTaskStatus.COMPLETED },
        select: { completedAt: true },
      }),
      prisma.roadmapMilestone.findMany({
        where: {
          status: MilestoneStatus.COMPLETED,
          roadmap: { userId },
        },
        select: { completedAt: true },
      }),
    ]);

    const topRec = latestCompletedAssessment?.recommendations[0] || null;

    const activeRoadmap =
      allRoadmaps.find((r) => r.status === RoadmapStatus.ACTIVE) ||
      allRoadmaps.find((r) => r.status === RoadmapStatus.PAUSED) ||
      null;

    const targetCareerSlug = activeRoadmap?.careerSlug || topRec?.careerPath.slug || null;
    let skillGap: CareerSkillGapAnalysis | null = null;
    if (targetCareerSlug) {
      skillGap = await getSkillGapForCareer(userId, targetCareerSlug, false);
    }

    // Active roadmap summary
    let learningRoadmap = null;
    if (activeRoadmap) {
      const progress = computeRoadmapProgress(activeRoadmap.milestones);
      const nextMilestone =
        activeRoadmap.milestones.find((m) => m.status !== MilestoneStatus.COMPLETED) || null;
      learningRoadmap = {
        id: activeRoadmap.id,
        title: activeRoadmap.title,
        targetRole: activeRoadmap.targetRole,
        careerSlug: activeRoadmap.careerSlug,
        status: activeRoadmap.status,
        studyMode: activeRoadmap.studyMode,
        estimatedWeeks: activeRoadmap.estimatedWeeks,
        weeklyHours: activeRoadmap.weeklyHours,
        progress,
        currentPhase: nextMilestone?.phaseTitle || "All phases completed",
        nextMilestone: nextMilestone
          ? {
              id: nextMilestone.id,
              title: nextMilestone.title,
              phaseTitle: nextMilestone.phaseTitle,
              status: nextMilestone.status,
              estimatedHours: nextMilestone.estimatedHours,
            }
          : null,
      };
    }

    // Study planner summary (today's tasks & upcoming)
    const jsDay = new Date().getDay(); // 0=Sun..6=Sat
    const todayDow = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun
    const scheduleTasks = activeSchedule?.tasks || [];
    const todayTasks = scheduleTasks.filter((t) => t.dayOfWeek === todayDow);
    const upcomingTasks = scheduleTasks
      .filter((t) => t.status === StudyTaskStatus.PENDING && t.dayOfWeek >= todayDow)
      .slice(0, 5);
    const weeklyPlannedMinutes = scheduleTasks.reduce((s, t) => s + t.durationMinutes, 0);
    const weeklyCompletedMinutes = scheduleTasks
      .filter((t) => t.status === StudyTaskStatus.COMPLETED)
      .reduce((s, t) => s + t.durationMinutes, 0);

    // Real persisted activity streak
    const activityDates: Date[] = [];
    for (const t of completedTasksAllTime) {
      if (t.completedAt) activityDates.push(t.completedAt);
    }
    for (const m of completedMilestonesAllTime) {
      if (m.completedAt) activityDates.push(m.completedAt);
    }
    const streakDays = computeActivityStreakDays(activityDates);

    res.json({
      student: {
        id: req.user!.id,
        name: req.user!.name,
        email: req.user!.email,
        role: req.user!.role,
        branch: studentProfile?.branch ?? null,
        currentYear: studentProfile?.currentYear ?? null,
        selectedCareer: activeRoadmap?.targetRole || topRec?.careerPath.title || null,
      },
      careerIntelligence: topRec
        ? {
            hasAssessment: true,
            completedAt: latestCompletedAssessment?.completedAt ?? null,
            topCareer: {
              slug: topRec.careerPath.slug,
              title: topRec.careerPath.title,
              domain: topRec.careerPath.domain,
              matchScore: topRec.matchScore,
              interestScore: topRec.interestScore,
              skillReadinessScore: topRec.skillReadinessScore,
            },
            recommendationCount: latestCompletedAssessment?.recommendations.length ?? 0,
          }
        : {
            hasAssessment: false,
            completedAt: null,
            topCareer: null,
            recommendationCount: 0,
          },
      skillDevelopment: skillGap
        ? {
            careerSlug: skillGap.careerSlug,
            careerTitle: skillGap.careerTitle,
            coveragePercent: skillGap.coveragePercent,
            gapPercent: skillGap.gapPercent,
            learningPriority: skillGap.learningPriority,
            existingCount: skillGap.existingSkills.length,
            improveCount: skillGap.skillsToImprove.length,
            missingCount: skillGap.missingSkills.length,
            highPriorityMissing: skillGap.missingSkills.slice(0, 4).map((s) => s.skill),
          }
        : null,
      learningRoadmap,
      studyPlanner: activeSchedule
        ? {
            scheduleId: activeSchedule.id,
            title: activeSchedule.title,
            studyMode: activeSchedule.studyMode,
            weeklyPlannedMinutes,
            weeklyCompletedMinutes,
            totalTasks: scheduleTasks.length,
            completedTasksCount: scheduleTasks.filter(
              (t) => t.status === StudyTaskStatus.COMPLETED,
            ).length,
            todayTasks,
            upcomingTasks,
          }
        : null,
      progressOverview: {
        completedMilestonesCount: completedMilestonesAllTime.length,
        completedStudyTasksCount: completedTasksAllTime.length,
        streakDays,
        roadmapHistory: allRoadmaps.slice(0, 5).map((r) => ({
          id: r.id,
          title: r.title,
          targetRole: r.targetRole,
          status: r.status,
          progressPercent: computeRoadmapProgress(r.milestones).progressPercent,
          updatedAt: r.updatedAt,
        })),
      },
    });
  } catch (err) {
    console.error("Dashboard load error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load student dashboard." });
  }
});
