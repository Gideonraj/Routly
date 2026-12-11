import { AssessmentStatus, MilestoneStatus, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";

export type SkillLevel = "None" | "Beginner" | "Intermediate" | "Advanced";
export type SkillCategoryStatus = "existing" | "improve" | "missing" | "additional";
export type SkillPriority = "high" | "medium" | "low";

export interface SkillBreakdownItem {
  skill: string;
  isRequired: boolean;
  currentLevel: SkillLevel;
  targetLevel: SkillLevel;
  status: SkillCategoryStatus;
  priority: SkillPriority;
  source: "assessment_self_reported" | "roadmap_milestone" | "not_yet_demonstrated";
}

export interface CareerSkillGapAnalysis {
  careerSlug: string;
  careerTitle: string;
  domain: string;
  careerPathId: string;
  matchScore: number | null;
  coveragePercent: number;
  gapPercent: number;
  learningPriority: "beginner" | "intermediate" | "advanced";
  existingSkills: SkillBreakdownItem[];
  skillsToImprove: SkillBreakdownItem[];
  missingSkills: SkillBreakdownItem[];
  additionalSkills: SkillBreakdownItem[];
  allSkills: SkillBreakdownItem[];
  disclaimer: string;
  computedAt: string;
}

export interface DeterministicSkillGapInput {
  career: {
    id: string;
    slug: string;
    title: string;
    domain: string;
    requiredSkills: string[];
    preferredSkills: string[];
  };
  matchScore?: number | null;
  selfReportedSkills: string[];
  completedMilestoneSkills?: string[];
  codingComfort?: number; // 1..5
  projectExposure?: string; // exploring | coursework | personal_projects | internship_or_prod
}

const SKILL_DISCLAIMER =
  "Skill levels are estimates derived from your self-reported assessment answers and completed Routly milestones. They guide your study priorities and do not represent formal professional certification.";

function asStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function inferCurrentLevel(
  skill: string,
  selfReportedSet: Set<string>,
  completedMilestoneSet: Set<string>,
  codingComfort: number,
  projectExposure: string,
): { level: SkillLevel; source: SkillBreakdownItem["source"] } {
  const key = skill.toLowerCase();
  const inCompleted = completedMilestoneSet.has(key);
  const inSelfReported = selfReportedSet.has(key);

  if (!inSelfReported && !inCompleted) {
    return { level: "None", source: "not_yet_demonstrated" };
  }

  if (inCompleted && (inSelfReported || codingComfort >= 4)) {
    return { level: "Advanced", source: "roadmap_milestone" };
  }

  if (inCompleted) {
    return { level: "Intermediate", source: "roadmap_milestone" };
  }

  // Self-reported via assessment
  if (projectExposure === "internship_or_prod" && codingComfort >= 4) {
    return { level: "Advanced", source: "assessment_self_reported" };
  }
  if (
    (projectExposure === "personal_projects" || projectExposure === "internship_or_prod") &&
    codingComfort >= 3
  ) {
    return { level: "Intermediate", source: "assessment_self_reported" };
  }
  return { level: "Beginner", source: "assessment_self_reported" };
}

function levelNumericScore(level: SkillLevel): number {
  switch (level) {
    case "None":
      return 0;
    case "Beginner":
      return 0.45;
    case "Intermediate":
      return 0.8;
    case "Advanced":
      return 1.0;
  }
}

export function computeSkillGapAnalysis(input: DeterministicSkillGapInput): CareerSkillGapAnalysis {
  const selfReportedSet = new Set(input.selfReportedSkills.map((s) => s.toLowerCase()));
  const completedMilestoneSet = new Set(
    (input.completedMilestoneSkills || []).map((s) => s.toLowerCase()),
  );
  const codingComfort = input.codingComfort ?? 2;
  const projectExposure = input.projectExposure ?? "coursework";

  const existingSkills: SkillBreakdownItem[] = [];
  const skillsToImprove: SkillBreakdownItem[] = [];
  const missingSkills: SkillBreakdownItem[] = [];
  const additionalSkills: SkillBreakdownItem[] = [];

  let requiredCoverageSum = 0;

  // Evaluate required skills
  for (let i = 0; i < input.career.requiredSkills.length; i++) {
    const skill = input.career.requiredSkills[i];
    const targetLevel: SkillLevel = i < 3 ? "Advanced" : "Intermediate";
    const { level: currentLevel, source } = inferCurrentLevel(
      skill,
      selfReportedSet,
      completedMilestoneSet,
      codingComfort,
      projectExposure,
    );

    const targetNumeric = levelNumericScore(targetLevel);
    const currentNumeric = levelNumericScore(currentLevel);
    requiredCoverageSum += Math.min(1, currentNumeric / targetNumeric);

    if (currentLevel === "None") {
      missingSkills.push({
        skill,
        isRequired: true,
        currentLevel,
        targetLevel,
        status: "missing",
        priority: "high",
        source,
      });
    } else if (currentNumeric >= targetNumeric) {
      existingSkills.push({
        skill,
        isRequired: true,
        currentLevel,
        targetLevel,
        status: "existing",
        priority: "low",
        source,
      });
    } else {
      skillsToImprove.push({
        skill,
        isRequired: true,
        currentLevel,
        targetLevel,
        status: "improve",
        priority: targetLevel === "Advanced" && currentLevel === "Beginner" ? "high" : "medium",
        source,
      });
    }
  }

  // Evaluate preferred (additional) skills
  let preferredMatchedCount = 0;
  for (const skill of input.career.preferredSkills) {
    const { level: currentLevel, source } = inferCurrentLevel(
      skill,
      selfReportedSet,
      completedMilestoneSet,
      codingComfort,
      projectExposure,
    );
    const isMatched = currentLevel !== "None";
    if (isMatched) preferredMatchedCount += 1;

    additionalSkills.push({
      skill,
      isRequired: false,
      currentLevel,
      targetLevel: "Intermediate",
      status: isMatched ? "existing" : "additional",
      priority: isMatched ? "low" : "medium",
      source,
    });
  }

  const reqCount = Math.max(1, input.career.requiredSkills.length);
  const prefCount = Math.max(1, input.career.preferredSkills.length);
  const reqRatio = requiredCoverageSum / reqCount;
  const prefRatio = preferredMatchedCount / prefCount;

  // 85% weight on required skills, 15% bonus weight on preferred skills
  const coveragePercent = Math.max(0, Math.min(100, Math.round(reqRatio * 85 + prefRatio * 15)));
  const gapPercent = 100 - coveragePercent;

  const learningPriority: CareerSkillGapAnalysis["learningPriority"] =
    coveragePercent < 40 ? "beginner" : coveragePercent < 75 ? "intermediate" : "advanced";

  const allSkills = [
    ...missingSkills,
    ...skillsToImprove,
    ...existingSkills,
    ...additionalSkills,
  ];

  return {
    careerSlug: input.career.slug,
    careerTitle: input.career.title,
    domain: input.career.domain,
    careerPathId: input.career.id,
    matchScore: input.matchScore ?? null,
    coveragePercent,
    gapPercent,
    learningPriority,
    existingSkills,
    skillsToImprove,
    missingSkills,
    additionalSkills,
    allSkills,
    disclaimer: SKILL_DISCLAIMER,
    computedAt: new Date().toISOString(),
  };
}

async function loadUserSkillEvidence(userId: string) {
  const [latestCompleted, completedMilestones] = await Promise.all([
    prisma.assessmentAttempt.findFirst({
      where: { userId, status: AssessmentStatus.COMPLETED },
      orderBy: { completedAt: "desc" },
      include: {
        responses: { select: { questionId: true, answerData: true } },
        recommendations: {
          orderBy: { rank: "asc" },
          include: { careerPath: true },
        },
      },
    }),
    prisma.roadmapMilestone.findMany({
      where: {
        status: MilestoneStatus.COMPLETED,
        roadmap: { userId },
      },
      select: { skills: true },
    }),
  ]);

  const selfReportedSkills = new Set<string>();
  let codingComfort = 2;
  let projectExposure = "exploring";

  if (latestCompleted) {
    const skillQIds = new Set([
      "sk_programming",
      "sk_data_ai",
      "sk_cloud_sec",
      "sk_design_product",
    ]);
    for (const r of latestCompleted.responses) {
      if (skillQIds.has(r.questionId)) {
        for (const s of asStringArray(r.answerData)) {
          if (s !== "none") selfReportedSkills.add(s);
        }
      } else if (r.questionId === "sk_coding_comfort" && typeof r.answerData === "number") {
        codingComfort = r.answerData;
      } else if (r.questionId === "bg_exposure" && typeof r.answerData === "string") {
        projectExposure = r.answerData;
      }
    }
  }

  const completedMilestoneSkills = new Set<string>();
  for (const m of completedMilestones) {
    for (const s of asStringArray(m.skills)) {
      completedMilestoneSkills.add(s);
    }
  }

  return {
    latestCompleted,
    selfReportedSkills: Array.from(selfReportedSkills),
    completedMilestoneSkills: Array.from(completedMilestoneSkills),
    codingComfort,
    projectExposure,
  };
}

export async function getSkillGapForCareer(
  userId: string,
  careerSlug: string,
  forceRefresh = false,
): Promise<CareerSkillGapAnalysis | null> {
  const career = await prisma.careerPath.findUnique({ where: { slug: careerSlug } });
  if (!career) return null;

  const evidence = await loadUserSkillEvidence(userId);
  const matchingRec = evidence.latestCompleted?.recommendations.find(
    (r) => r.careerPathId === career.id,
  );

  if (!forceRefresh) {
    const existingSnapshot = await prisma.skillGapSnapshot.findUnique({
      where: {
        userId_careerPathId: { userId, careerPathId: career.id },
      },
    });
    if (
      existingSnapshot &&
      existingSnapshot.attemptId === (evidence.latestCompleted?.id ?? null)
    ) {
      return existingSnapshot.analysisData as unknown as CareerSkillGapAnalysis;
    }
  }

  const analysis = computeSkillGapAnalysis({
    career: {
      id: career.id,
      slug: career.slug,
      title: career.title,
      domain: career.domain,
      requiredSkills: asStringArray(career.requiredSkills),
      preferredSkills: asStringArray(career.preferredSkills),
    },
    matchScore: matchingRec?.matchScore ?? null,
    selfReportedSkills: evidence.selfReportedSkills,
    completedMilestoneSkills: evidence.completedMilestoneSkills,
    codingComfort: evidence.codingComfort,
    projectExposure: evidence.projectExposure,
  });

  await prisma.skillGapSnapshot.upsert({
    where: {
      userId_careerPathId: { userId, careerPathId: career.id },
    },
    create: {
      userId,
      careerPathId: career.id,
      attemptId: evidence.latestCompleted?.id ?? null,
      coveragePercent: analysis.coveragePercent,
      gapPercent: analysis.gapPercent,
      analysisData: analysis as unknown as Prisma.InputJsonValue,
    },
    update: {
      attemptId: evidence.latestCompleted?.id ?? null,
      coveragePercent: analysis.coveragePercent,
      gapPercent: analysis.gapPercent,
      analysisData: analysis as unknown as Prisma.InputJsonValue,
      computedAt: new Date(),
    },
  });

  return analysis;
}

export async function getTopRecommendedSkillGaps(userId: string): Promise<{
  hasAssessment: boolean;
  analyses: CareerSkillGapAnalysis[];
}> {
  const evidence = await loadUserSkillEvidence(userId);

  if (!evidence.latestCompleted || evidence.latestCompleted.recommendations.length === 0) {
    return { hasAssessment: false, analyses: [] };
  }

  const topFiveRecs = evidence.latestCompleted.recommendations.slice(0, 5);
  const analyses: CareerSkillGapAnalysis[] = [];

  for (const rec of topFiveRecs) {
    const analysis = computeSkillGapAnalysis({
      career: {
        id: rec.careerPath.id,
        slug: rec.careerPath.slug,
        title: rec.careerPath.title,
        domain: rec.careerPath.domain,
        requiredSkills: asStringArray(rec.careerPath.requiredSkills),
        preferredSkills: asStringArray(rec.careerPath.preferredSkills),
      },
      matchScore: rec.matchScore,
      selfReportedSkills: evidence.selfReportedSkills,
      completedMilestoneSkills: evidence.completedMilestoneSkills,
      codingComfort: evidence.codingComfort,
      projectExposure: evidence.projectExposure,
    });

    await prisma.skillGapSnapshot.upsert({
      where: {
        userId_careerPathId: { userId, careerPathId: rec.careerPath.id },
      },
      create: {
        userId,
        careerPathId: rec.careerPath.id,
        attemptId: evidence.latestCompleted.id,
        coveragePercent: analysis.coveragePercent,
        gapPercent: analysis.gapPercent,
        analysisData: analysis as unknown as Prisma.InputJsonValue,
      },
      update: {
        attemptId: evidence.latestCompleted.id,
        coveragePercent: analysis.coveragePercent,
        gapPercent: analysis.gapPercent,
        analysisData: analysis as unknown as Prisma.InputJsonValue,
        computedAt: new Date(),
      },
    });

    analyses.push(analysis);
  }

  return { hasAssessment: true, analyses };
}
