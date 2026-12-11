import { MilestoneStatus, Prisma, RoadmapStatus, StudyMode } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { getSkillGapForCareer, type CareerSkillGapAnalysis } from "./skillGapService.js";

const GROQ_ROADMAP_TIMEOUT_MS = 15_000;

export interface RoadmapTopicItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface GeneratedMilestoneBlueprint {
  phaseTitle: string;
  phaseOrder: number;
  title: string;
  description: string;
  order: number;
  estimatedHours: number;
  skills: string[];
  topics: RoadmapTopicItem[];
  assignments: string[];
  miniProject: string;
  completionCriteria: string;
}

export interface GeneratedRoadmapBlueprint {
  title: string;
  description: string;
  targetRole: string;
  estimatedWeeks: number;
  weeklyHours: number;
  studyMode: StudyMode;
  aiGenerated: boolean;
  milestones: GeneratedMilestoneBlueprint[];
}

const aiRoadmapEnhancementSchema = z.object({
  overview: z.string().trim().min(20).max(500),
  milestones: z
    .array(
      z.object({
        order: z.number().int().min(1).max(12),
        description: z.string().trim().min(15).max(320),
        miniProject: z.string().trim().min(10).max(260),
        completionCriteria: z.string().trim().min(10).max(240),
      }),
    )
    .min(1)
    .max(10),
});

const ROADMAP_SYSTEM_PROMPT = [
  "You are a curriculum architect for Routly.",
  "You will receive a student's deterministic career roadmap skeleton based on their skill gaps.",
  "Enhance the roadmap overview, milestone descriptions, practical mini-projects, and completion criteria.",
  "STRICT RULES:",
  "- Do NOT invent external course URLs or claim resources are verified.",
  "- Keep every milestone order number identical to the input.",
  "- Return ONLY valid JSON matching the requested schema with no markdown fences.",
].join(" ");

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first !== -1 && last > first) return trimmed.slice(first, last + 1);
  return trimmed;
}

function asStringArray(value: Prisma.JsonValue | null | undefined): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === "string");
}

function chunkSkills(skills: string[], size: number): string[][] {
  const chunks: string[][] = [];
  for (let i = 0; i < skills.length; i += size) {
    chunks.push(skills.slice(i, i + size));
  }
  return chunks;
}

/**
 * Pure deterministic roadmap builder that prioritizes missing required skills,
 * then skills to improve, then applied integration & portfolio readiness.
 * Never depends on Groq availability.
 */
export function buildDeterministicRoadmapBlueprint(params: {
  skillGap: CareerSkillGapAnalysis;
  learningFocus: string[];
  weeklyHours: number;
  studyMode: StudyMode;
}): GeneratedRoadmapBlueprint {
  const { skillGap, learningFocus, weeklyHours, studyMode } = params;
  const safeWeeklyHours = Math.max(3, Math.min(40, Math.round(weeklyHours)));
  const hoursMultiplier = studyMode === StudyMode.INTENSIVE ? 0.85 : 1.15;

  const missingNames = skillGap.missingSkills.map((s) => s.skill);
  const improveNames = skillGap.skillsToImprove.map((s) => s.skill);
  const additionalNames = skillGap.additionalSkills
    .filter((s) => s.status !== "existing")
    .map((s) => s.skill);

  const milestones: GeneratedMilestoneBlueprint[] = [];
  let order = 1;
  let phaseOrder = 1;

  // Phase 1: Core Missing Foundations (highest priority)
  const missingChunks = chunkSkills(missingNames, 2);
  if (missingChunks.length > 0) {
    for (let i = 0; i < missingChunks.length; i++) {
      const group = missingChunks[i];
      const skillLabel = group.join(" & ");
      const estHours = Math.max(6, Math.round((group.length * 6 + 4) * hoursMultiplier));
      milestones.push({
        phaseTitle: `Phase ${phaseOrder} — Core Foundations`,
        phaseOrder,
        title: `Master ${skillLabel}`,
        description: `Build strong working fundamentals in ${skillLabel}, prioritized because these required ${skillGap.careerTitle} skills are not yet in your toolkit.`,
        order,
        estimatedHours: estHours,
        skills: group,
        topics: [
          ...group.map((sk, idx) => ({
            id: `m${order}_t${idx + 1}`,
            title: `${sk}: core concepts & syntax fundamentals`,
            completed: false,
          })),
          {
            id: `m${order}_t${group.length + 1}`,
            title: `Guided hands-on exercises combining ${skillLabel}`,
            completed: false,
          },
          {
            id: `m${order}_t${group.length + 2}`,
            title: `Revision notes & self-check review`,
            completed: false,
          },
        ],
        assignments: [
          `Complete 3 focused practice exercises covering ${skillLabel}.`,
          `Document key patterns and common mistakes in your own study notes.`,
        ],
        miniProject: `Build a focused starter project demonstrating ${skillLabel} in a realistic ${skillGap.domain} workflow.`,
        completionCriteria: `All topics checked off and starter project runs cleanly without errors.`,
      });
      order += 1;
    }
    phaseOrder += 1;
  }

  // Phase 2: Strengthen & Level Up Existing Partial Skills
  const improveChunks = chunkSkills(improveNames, 2);
  if (improveChunks.length > 0) {
    for (let i = 0; i < improveChunks.length; i++) {
      const group = improveChunks[i];
      const skillLabel = group.join(" & ");
      const estHours = Math.max(5, Math.round((group.length * 5 + 3) * hoursMultiplier));
      milestones.push({
        phaseTitle: `Phase ${phaseOrder} — Skill Deepening`,
        phaseOrder,
        title: `Advance Your ${skillLabel} Depth`,
        description: `Move from introductory familiarity to confident, production-minded execution in ${skillLabel}.`,
        order,
        estimatedHours: estHours,
        skills: group,
        topics: [
          ...group.map((sk, idx) => ({
            id: `m${order}_t${idx + 1}`,
            title: `${sk}: intermediate patterns, edge cases & best practices`,
            completed: false,
          })),
          {
            id: `m${order}_t${group.length + 1}`,
            title: `Code/work review & refactoring practice`,
            completed: false,
          },
        ],
        assignments: [
          `Refactor an earlier exercise using clean ${skillLabel} patterns.`,
          `Solve 2 realistic scenario tasks that test edge-case handling.`,
        ],
        miniProject: `Build an intermediate feature module applying ${skillLabel} to solve a realistic ${skillGap.careerTitle} problem.`,
        completionCriteria: `Feature module completed, tested, and reviewed against best practices.`,
      });
      order += 1;
    }
    phaseOrder += 1;
  }

  // Phase 3: Domain Focus & Preferred Differentiators
  const focusSkills =
    additionalNames.length > 0
      ? additionalNames.slice(0, 3)
      : skillGap.existingSkills.slice(0, 2).map((s) => s.skill);
  const phase3Hours = Math.max(6, Math.round(10 * hoursMultiplier));
  milestones.push({
    phaseTitle: `Phase ${phaseOrder} — Applied Practice & Ecosystem`,
    phaseOrder,
    title: `${skillGap.careerTitle} Applied Workflows`,
    description: `Connect your core skills with industry workflows and complementary skills (${focusSkills.join(", ") || skillGap.domain}) to work like a practicing ${skillGap.careerTitle}.`,
    order,
    estimatedHours: phase3Hours,
    skills: focusSkills.length > 0 ? focusSkills : [skillGap.domain],
    topics: [
      ...(learningFocus.slice(0, 2).map((lf, idx) => ({
        id: `m${order}_t${idx + 1}`,
        title: lf,
        completed: false,
      }))),
      {
        id: `m${order}_t3`,
        title: `End-to-end workflow integration & debugging practice`,
        completed: false,
      },
    ],
    assignments: [
      `Integrate at least two core skills from earlier phases into one connected workflow.`,
      `Write a concise technical README explaining architecture and trade-offs.`,
    ],
    miniProject: `Create a multi-part ${skillGap.careerTitle} mini-project combining your core and complementary skills.`,
    completionCriteria: `End-to-end mini-project documented and verified with repeatable steps.`,
  });
  order += 1;
  phaseOrder += 1;

  // Phase 4: Capstone Portfolio & Revision
  const capstoneHours = Math.max(8, Math.round(14 * hoursMultiplier));
  milestones.push({
    phaseTitle: `Phase ${phaseOrder} — Capstone & Readiness`,
    phaseOrder,
    title: `${skillGap.careerTitle} Capstone Project`,
    description: `Consolidate everything you learned into a showcase-ready capstone project and targeted revision plan.`,
    order,
    estimatedHours: capstoneHours,
    skills: [
      ...skillGap.missingSkills.slice(0, 2).map((s) => s.skill),
      ...skillGap.skillsToImprove.slice(0, 2).map((s) => s.skill),
    ].slice(0, 4),
    topics: [
      { id: `m${order}_t1`, title: "Scope capstone requirements and milestones", completed: false },
      { id: `m${order}_t2`, title: "Build core capstone functionality", completed: false },
      { id: `m${order}_t3`, title: "Test, polish, and write portfolio case study", completed: false },
      { id: `m${order}_t4`, title: "Final concept revision and interview walkthrough prep", completed: false },
    ],
    assignments: [
      `Present a 5-minute walkthrough explaining the problem, design decisions, and outcomes of your capstone.`,
    ],
    miniProject: `Portfolio-ready ${skillGap.careerTitle} capstone application or case study demonstrating end-to-end execution.`,
    completionCriteria: `Capstone complete, documented, and ready to showcase in your portfolio.`,
  });

  const totalHours = milestones.reduce((sum, m) => sum + m.estimatedHours, 0);
  const estimatedWeeks = Math.max(2, Math.ceil(totalHours / safeWeeklyHours));

  return {
    title: `${skillGap.careerTitle} Learning Roadmap`,
    description: `Personalized ${studyMode === StudyMode.INTENSIVE ? "Intensive" : "Extended"} roadmap targeting ${skillGap.missingSkills.length} missing required skill(s) and ${skillGap.skillsToImprove.length} skill(s) to strengthen at ~${safeWeeklyHours} hours/week.`,
    targetRole: skillGap.careerTitle,
    estimatedWeeks,
    weeklyHours: safeWeeklyHours,
    studyMode,
    aiGenerated: false,
    milestones,
  };
}

export async function enhanceRoadmapWithGroq(
  blueprint: GeneratedRoadmapBlueprint,
  skillGap: CareerSkillGapAnalysis,
): Promise<GeneratedRoadmapBlueprint> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b";

  if (!apiKey || process.env.DISABLE_AI_EXPLANATIONS === "true") {
    return blueprint;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GROQ_ROADMAP_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: ROADMAP_SYSTEM_PROMPT },
          {
            role: "user",
            content: JSON.stringify({
              careerTitle: skillGap.careerTitle,
              domain: skillGap.domain,
              studyMode: blueprint.studyMode,
              weeklyHours: blueprint.weeklyHours,
              coveragePercent: skillGap.coveragePercent,
              missingSkills: skillGap.missingSkills.map((s) => s.skill),
              milestones: blueprint.milestones.map((m) => ({
                order: m.order,
                phaseTitle: m.phaseTitle,
                title: m.title,
                skills: m.skills,
              })),
              requiredJsonFormat: {
                overview: "2-3 sentence tailored roadmap overview",
                milestones: [
                  {
                    order: 1,
                    description: "concise tailored milestone explanation",
                    miniProject: "practical mini-project idea",
                    completionCriteria: "clear completion criteria",
                  },
                ],
              },
            }),
          },
        ],
        temperature: 0.45,
        max_tokens: 1000,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return blueprint;
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent) return blueprint;

    const parsed = aiRoadmapEnhancementSchema.safeParse(JSON.parse(extractJsonObject(rawContent)));
    if (!parsed.success) return blueprint;

    const byOrder = new Map(parsed.data.milestones.map((m) => [m.order, m]));
    return {
      ...blueprint,
      description: parsed.data.overview,
      aiGenerated: true,
      milestones: blueprint.milestones.map((m) => {
        const aiM = byOrder.get(m.order);
        if (!aiM) return m;
        return {
          ...m,
          description: aiM.description,
          miniProject: aiM.miniProject,
          completionCriteria: aiM.completionCriteria,
        };
      }),
    };
  } catch {
    return blueprint;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function computeRoadmapProgress(
  milestones: Array<{ status: MilestoneStatus; topics: Prisma.JsonValue | null }>,
) {
  const totalMilestones = milestones.length;
  const completedMilestones = milestones.filter((m) => m.status === MilestoneStatus.COMPLETED).length;

  let totalTopics = 0;
  let completedTopics = 0;

  for (const m of milestones) {
    const topics = Array.isArray(m.topics)
      ? (m.topics as unknown as RoadmapTopicItem[])
      : [];
    if (topics.length > 0) {
      totalTopics += topics.length;
      completedTopics +=
        m.status === MilestoneStatus.COMPLETED
          ? topics.length
          : topics.filter((t) => Boolean(t?.completed)).length;
    }
  }

  const progressPercent =
    totalTopics > 0
      ? Math.round((completedTopics / totalTopics) * 100)
      : totalMilestones > 0
        ? Math.round((completedMilestones / totalMilestones) * 100)
        : 0;

  return {
    totalMilestones,
    completedMilestones,
    totalTopics,
    completedTopics,
    progressPercent,
  };
}

export async function generateAndPersistRoadmap(params: {
  userId: string;
  careerSlug: string;
  weeklyHours?: number;
  studyMode?: StudyMode;
  confirmReplace?: boolean;
}) {
  const { userId, careerSlug, confirmReplace = false } = params;

  const career = await prisma.careerPath.findUnique({ where: { slug: careerSlug } });
  if (!career) {
    return { error: "Career path not found.", status: 404 as const };
  }

  // Check if an ACTIVE roadmap already exists (never overwrite silently!)
  const existingActive = await prisma.roadmap.findFirst({
    where: { userId, status: RoadmapStatus.ACTIVE },
    select: { id: true, title: true, careerSlug: true },
  });

  if (existingActive && !confirmReplace) {
    return {
      error: "You already have an active roadmap. Confirm replacement to archive it and create a new active roadmap.",
      status: 409 as const,
      existingActive,
    };
  }

  const [skillGap, userPrefs] = await Promise.all([
    getSkillGapForCareer(userId, careerSlug, true),
    prisma.careerPreference.findUnique({
      where: { userId },
      select: { weeklyStudyHours: true },
    }),
  ]);

  if (!skillGap) {
    return { error: "Unable to analyze skill gaps for this career.", status: 500 as const };
  }

  const weeklyHours = params.weeklyHours ?? userPrefs?.weeklyStudyHours ?? 10;
  const studyMode = params.studyMode ?? StudyMode.EXTENDED;

  const deterministic = buildDeterministicRoadmapBlueprint({
    skillGap,
    learningFocus: asStringArray(career.learningFocus),
    weeklyHours,
    studyMode,
  });

  const finalBlueprint = await enhanceRoadmapWithGroq(deterministic, skillGap);

  const created = await prisma.$transaction(async (tx) => {
    if (existingActive) {
      await tx.roadmap.update({
        where: { id: existingActive.id },
        data: { status: RoadmapStatus.ARCHIVED },
      });
    }

    return tx.roadmap.create({
      data: {
        userId,
        careerPathId: career.id,
        careerSlug: career.slug,
        title: finalBlueprint.title,
        description: finalBlueprint.description,
        targetRole: finalBlueprint.targetRole,
        status: RoadmapStatus.ACTIVE,
        estimatedWeeks: finalBlueprint.estimatedWeeks,
        weeklyHours: finalBlueprint.weeklyHours,
        studyMode: finalBlueprint.studyMode,
        aiGenerated: finalBlueprint.aiGenerated,
        metadata: {
          coverageAtGeneration: skillGap.coveragePercent,
          missingSkillsAtGeneration: skillGap.missingSkills.map((s) => s.skill),
          replacedRoadmapId: existingActive?.id ?? null,
        } as Prisma.InputJsonValue,
        milestones: {
          create: finalBlueprint.milestones.map((m) => ({
            phaseTitle: m.phaseTitle,
            phaseOrder: m.phaseOrder,
            title: m.title,
            description: m.description,
            order: m.order,
            status: MilestoneStatus.NOT_STARTED,
            estimatedHours: m.estimatedHours,
            skills: m.skills as Prisma.InputJsonValue,
            topics: m.topics as unknown as Prisma.InputJsonValue,
            assignments: m.assignments as Prisma.InputJsonValue,
            miniProject: m.miniProject,
            completionCriteria: m.completionCriteria,
          })),
        },
      },
      include: {
        milestones: { orderBy: { order: "asc" } },
        careerPath: { select: { id: true, slug: true, title: true, domain: true } },
      },
    });
  });

  return {
    status: 201 as const,
    roadmap: {
      ...created,
      progress: computeRoadmapProgress(created.milestones),
    },
  };
}
