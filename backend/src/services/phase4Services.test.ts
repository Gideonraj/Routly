import assert from "node:assert/strict";
import test from "node:test";
import { MilestoneStatus, StudyMode } from "@prisma/client";
import { buildDeterministicRoadmapBlueprint } from "./roadmapService.js";
import { computeSkillGapAnalysis } from "./skillGapService.js";
import {
  generateWeeklyStudyTasks,
  hasTimeOverlap,
  parseHHMM,
} from "./studyPlannerService.js";

const sampleCareer = {
  id: "career_fs",
  slug: "full-stack-developer",
  title: "Full Stack Developer",
  domain: "Software Development",
  requiredSkills: ["JavaScript/TypeScript", "HTML & CSS", "React", "Node.js", "SQL", "Git"],
  preferredSkills: ["REST APIs", "Docker", "Testing", "Cloud Basics"],
};

test("skillGapService categorizes existing, improve, missing, and additional skills deterministically", () => {
  const result = computeSkillGapAnalysis({
    career: sampleCareer,
    matchScore: 84,
    selfReportedSkills: ["HTML & CSS", "JavaScript/TypeScript", "Git", "REST APIs"],
    completedMilestoneSkills: ["HTML & CSS"],
    codingComfort: 3,
    projectExposure: "personal_projects",
  });

  assert.equal(result.coveragePercent + result.gapPercent, 100);
  assert.ok(result.coveragePercent > 0 && result.coveragePercent < 100);
  assert.ok(result.existingSkills.some((s) => s.skill === "HTML & CSS"));
  assert.ok(result.missingSkills.some((s) => s.skill === "Node.js"));
  assert.ok(result.missingSkills.some((s) => s.skill === "React"));
  assert.ok(result.additionalSkills.some((s) => s.skill === "REST APIs" && s.status === "existing"));
  assert.ok(result.additionalSkills.some((s) => s.skill === "Docker" && s.status === "additional"));
});

test("roadmapService prioritizes missing required skills and adapts duration to weekly hours", () => {
  const skillGap = computeSkillGapAnalysis({
    career: sampleCareer,
    selfReportedSkills: ["HTML & CSS"],
    codingComfort: 2,
    projectExposure: "coursework",
  });

  const extended = buildDeterministicRoadmapBlueprint({
    skillGap,
    learningFocus: ["TypeScript across frontend and backend", "Database modeling"],
    weeklyHours: 8,
    studyMode: StudyMode.EXTENDED,
  });

  const intensive = buildDeterministicRoadmapBlueprint({
    skillGap,
    learningFocus: ["TypeScript across frontend and backend", "Database modeling"],
    weeklyHours: 16,
    studyMode: StudyMode.INTENSIVE,
  });

  assert.ok(extended.milestones.length >= 4);
  assert.equal(extended.aiGenerated, false);
  assert.ok(
    extended.estimatedWeeks > intensive.estimatedWeeks,
    `Expected Extended (${extended.estimatedWeeks}w) > Intensive (${intensive.estimatedWeeks}w)`,
  );
  // First milestone targets missing required skills
  const firstSkills = extended.milestones[0].skills;
  assert.ok(firstSkills.every((s) => skillGap.missingSkills.some((m) => m.skill === s)));
});

test("studyPlannerService prevents overlapping tasks, respects commitments, skips completed milestones, and differentiates Intensive vs Extended", () => {
  const milestones = [
    {
      id: "m_done",
      phaseTitle: "Phase 1",
      title: "Completed Foundation",
      order: 1,
      status: MilestoneStatus.COMPLETED,
      skills: ["HTML & CSS"],
      topics: [{ id: "t1", title: "Already done", completed: true }],
    },
    {
      id: "m_next",
      phaseTitle: "Phase 2",
      title: "Node.js & SQL",
      order: 2,
      status: MilestoneStatus.IN_PROGRESS,
      skills: ["Node.js", "SQL"],
      topics: [
        { id: "t2", title: "Express REST APIs", completed: false },
        { id: "t3", title: "MySQL Indexing", completed: false },
      ],
      miniProject: "Build an API",
    },
  ];

  const commitments = [{ dayOfWeek: 0, startTime: "18:00", endTime: "19:30", label: "Class" }];

  const extendedTasks = generateWeeklyStudyTasks({
    preferences: {
      weeklyStudyHours: 8,
      preferredDays: [0, 1, 2, 3, 4],
      sessionDurationMinutes: 60,
      preferredStartTime: "18:00",
      studyMode: StudyMode.EXTENDED,
      existingCommitments: commitments,
    },
    milestones,
  });

  const intensiveTasks = generateWeeklyStudyTasks({
    preferences: {
      weeklyStudyHours: 14,
      preferredDays: [0, 1, 2, 3, 4, 5],
      sessionDurationMinutes: 90,
      preferredStartTime: "18:00",
      studyMode: StudyMode.INTENSIVE,
      existingCommitments: commitments,
    },
    milestones,
  });

  assert.ok(extendedTasks.length >= 5);
  assert.ok(intensiveTasks.length >= 6);

  // Completed milestone is never scheduled
  assert.ok(extendedTasks.every((t) => t.milestoneId !== "m_done"));

  // Monday tasks do NOT overlap the 18:00-19:30 commitment
  for (const t of [...extendedTasks, ...intensiveTasks].filter((x) => x.dayOfWeek === 0)) {
    assert.equal(
      hasTimeOverlap(parseHHMM(t.startTime), parseHHMM(t.endTime), parseHHMM("18:00"), parseHHMM("19:30")),
      false,
      `Task ${t.startTime}-${t.endTime} overlapped Monday commitment`,
    );
  }

  // Zero overlaps between any two tasks on the same day
  for (const list of [extendedTasks, intensiveTasks]) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (list[i].dayOfWeek === list[j].dayOfWeek) {
          assert.equal(
            hasTimeOverlap(
              parseHHMM(list[i].startTime),
              parseHHMM(list[i].endTime),
              parseHHMM(list[j].startTime),
              parseHHMM(list[j].endTime),
            ),
            false,
          );
        }
      }
    }
  }

  // Intensive sessions have longer duration and higher total weekly minutes than Extended
  const extTotal = extendedTasks.reduce((s, t) => s + t.durationMinutes, 0);
  const intTotal = intensiveTasks.reduce((s, t) => s + t.durationMinutes, 0);
  assert.ok(intTotal > extTotal, `Expected intensive (${intTotal}m) > extended (${extTotal}m)`);
  assert.ok(extendedTasks.some((t) => t.taskType === "REVISION" || t.taskType === "ASSESSMENT"));
});
