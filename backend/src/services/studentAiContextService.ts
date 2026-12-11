import { AssessmentStatus, MilestoneStatus, Prisma, RoadmapStatus, StudyTaskStatus } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { computeRoadmapProgress, type RoadmapTopicItem } from "./roadmapService.js";
import { getSkillGapForCareer } from "./skillGapService.js";

export interface StudentContextSummary {
  studentName: string;
  branch: string | null;
  currentYear: string | null;
  topCareer: {
    title: string;
    slug: string;
    domain: string;
    matchScore: number;
    interestScore: number;
    skillReadinessScore: number;
  } | null;
  topFiveCareers: Array<{ title: string; matchScore: number; domain: string }>;
  skillCoveragePercent: number | null;
  missingSkills: string[];
  skillsToImprove: string[];
  existingSkills: string[];
  activeRoadmap: {
    title: string;
    targetRole: string;
    progressPercent: number;
    completedMilestones: number;
    totalMilestones: number;
    nextMilestoneTitle: string | null;
    nextPendingTopic: string | null;
    studyMode: string;
  } | null;
  weeklyStudyHours: number | null;
  learningStyles: string[];
  completedStudyTasksThisWeek: number;
  totalStudyTasksThisWeek: number;
}

function asStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

/**
 * Retrieves ONLY the authenticated user's own learning context from MySQL.
 * Never accepts or trusts a client-provided userId.
 */
export async function buildStudentAiContext(userId: string): Promise<{
  summary: StudentContextSummary;
  promptContextBlock: string;
}> {
  const [user, latestAssessment, activeRoadmap, activeSchedule] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        studentProfile: { select: { branch: true, currentYear: true, educationLevel: true } },
        careerPreference: { select: { weeklyStudyHours: true, preferredWorkMode: true } },
      },
    }),
    prisma.assessmentAttempt.findFirst({
      where: { userId, status: AssessmentStatus.COMPLETED },
      orderBy: { completedAt: "desc" },
      include: {
        recommendations: {
          orderBy: { rank: "asc" },
          take: 5,
          include: { careerPath: { select: { slug: true, title: true, domain: true } } },
        },
      },
    }),
    prisma.roadmap.findFirst({
      where: { userId, status: { in: [RoadmapStatus.ACTIVE, RoadmapStatus.PAUSED] } },
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: { milestones: { orderBy: { order: "asc" } } },
    }),
    prisma.studySchedule.findFirst({
      where: { userId, isActive: true },
      orderBy: { updatedAt: "desc" },
      include: { tasks: { select: { status: true } } },
    }),
  ]);

  const topRec = latestAssessment?.recommendations[0] || null;
  const targetSlug = activeRoadmap?.careerSlug || topRec?.careerPath.slug || null;
  const skillGap = targetSlug ? await getSkillGapForCareer(userId, targetSlug, false) : null;

  const summaryData = latestAssessment?.summaryData as
    | { learningPreferences?: string[]; weeklyStudyCommitment?: string }
    | null
    | undefined;
  const learningStyles = Array.isArray(summaryData?.learningPreferences)
    ? summaryData.learningPreferences
    : [];

  let activeRoadmapSummary: StudentContextSummary["activeRoadmap"] = null;
  if (activeRoadmap) {
    const prog = computeRoadmapProgress(activeRoadmap.milestones);
    const nextMilestone =
      activeRoadmap.milestones.find((m) => m.status !== MilestoneStatus.COMPLETED) || null;
    let nextPendingTopic: string | null = null;
    if (nextMilestone && Array.isArray(nextMilestone.topics)) {
      const topics = nextMilestone.topics as unknown as RoadmapTopicItem[];
      nextPendingTopic = topics.find((t) => !t.completed)?.title ?? null;
    }
    activeRoadmapSummary = {
      title: activeRoadmap.title,
      targetRole: activeRoadmap.targetRole,
      progressPercent: prog.progressPercent,
      completedMilestones: prog.completedMilestones,
      totalMilestones: prog.totalMilestones,
      nextMilestoneTitle: nextMilestone?.title ?? null,
      nextPendingTopic,
      studyMode: activeRoadmap.studyMode,
    };
  }

  const scheduleTasks = activeSchedule?.tasks || [];
  const completedTasks = scheduleTasks.filter((t) => t.status === StudyTaskStatus.COMPLETED).length;

  const summary: StudentContextSummary = {
    studentName: user?.name || "Student",
    branch: user?.studentProfile?.branch ?? null,
    currentYear: user?.studentProfile?.currentYear ?? null,
    topCareer: topRec
      ? {
          title: topRec.careerPath.title,
          slug: topRec.careerPath.slug,
          domain: topRec.careerPath.domain,
          matchScore: topRec.matchScore,
          interestScore: topRec.interestScore,
          skillReadinessScore: topRec.skillReadinessScore,
        }
      : null,
    topFiveCareers: (latestAssessment?.recommendations || []).map((r) => ({
      title: r.careerPath.title,
      matchScore: r.matchScore,
      domain: r.careerPath.domain,
    })),
    skillCoveragePercent: skillGap?.coveragePercent ?? null,
    missingSkills: skillGap ? skillGap.missingSkills.map((s) => s.skill) : [],
    skillsToImprove: skillGap ? skillGap.skillsToImprove.map((s) => s.skill) : [],
    existingSkills: skillGap ? skillGap.existingSkills.map((s) => s.skill) : [],
    activeRoadmap: activeRoadmapSummary,
    weeklyStudyHours: activeRoadmap?.weeklyHours ?? user?.careerPreference?.weeklyStudyHours ?? null,
    learningStyles: asStringArray(learningStyles as unknown as Prisma.JsonValue),
    completedStudyTasksThisWeek: completedTasks,
    totalStudyTasksThisWeek: scheduleTasks.length,
  };

  // Safe, structured context block for server-side prompt injection defense
  const contextLines: string[] = [
    "<verified_student_context>",
    `Student: ${summary.studentName}${summary.currentYear ? ` (${summary.currentYear})` : ""}${summary.branch ? `, Branch: ${summary.branch}` : ""}`,
  ];

  if (summary.topCareer) {
    contextLines.push(
      `Top Recommended Career: ${summary.topCareer.title} (${summary.topCareer.domain}) — Official Match: ${summary.topCareer.matchScore}% (Interest: ${summary.topCareer.interestScore}%, Skill Readiness: ${summary.topCareer.skillReadinessScore}%).`,
    );
    if (summary.topFiveCareers.length > 1) {
      contextLines.push(
        `Other Top Recommendations: ${summary.topFiveCareers
          .slice(1)
          .map((c) => `${c.title} (${c.matchScore}%)`)
          .join(", ")}.`,
      );
    }
  } else {
    contextLines.push("Assessment Status: Not completed yet.");
  }

  if (summary.skillCoveragePercent !== null) {
    contextLines.push(
      `Skill Gap Coverage: ${summary.skillCoveragePercent}%. Existing: ${summary.existingSkills.join(", ") || "none yet"}. To Improve: ${summary.skillsToImprove.join(", ") || "none"}. Missing Required: ${summary.missingSkills.join(", ") || "none"}.`,
    );
  }

  if (summary.activeRoadmap) {
    contextLines.push(
      `Active Roadmap: ${summary.activeRoadmap.title} (${summary.activeRoadmap.studyMode} mode, ${summary.activeRoadmap.progressPercent}% complete, ${summary.activeRoadmap.completedMilestones}/${summary.activeRoadmap.totalMilestones} milestones). Next Milestone: ${summary.activeRoadmap.nextMilestoneTitle || "All completed"}. Next Pending Topic: ${summary.activeRoadmap.nextPendingTopic || "None"}.`,
    );
  }

  if (summary.weeklyStudyHours) {
    contextLines.push(
      `Study Schedule: ~${summary.weeklyStudyHours} hrs/week; ${summary.completedStudyTasksThisWeek}/${summary.totalStudyTasksThisWeek} study sessions completed this week.`,
    );
  }

  if (summary.learningStyles.length > 0) {
    contextLines.push(`Preferred Learning Style: ${summary.learningStyles.join(", ")}.`);
  }

  contextLines.push("</verified_student_context>");

  return {
    summary,
    promptContextBlock: contextLines.join("\n"),
  };
}
