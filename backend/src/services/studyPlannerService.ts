import {
  MilestoneStatus,
  Prisma,
  RoadmapStatus,
  StudyMode,
  StudyTaskStatus,
  StudyTaskType,
} from "@prisma/client";
import { prisma } from "../lib/prisma.js";

export interface BusyCommitment {
  dayOfWeek: number; // 0 = Mon .. 6 = Sun
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  label?: string;
}

export interface StudyPreferencesInput {
  weeklyStudyHours: number;
  preferredDays: number[]; // 0..6
  sessionDurationMinutes: number;
  preferredStartTime: string; // HH:MM
  studyMode: StudyMode;
  existingCommitments: BusyCommitment[];
}

export interface MilestoneForPlanning {
  id: string;
  phaseTitle: string;
  title: string;
  order: number;
  status: MilestoneStatus;
  skills: string[];
  topics: Array<{ id: string; title: string; completed: boolean }>;
  miniProject?: string | null;
}

export interface PlannedStudyTask {
  milestoneId: string | null;
  dayOfWeek: number;
  scheduledDate: Date;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  topic: string;
  relatedSkill: string;
  taskType: StudyTaskType;
}

export const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export function parseHHMM(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function formatHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutes)));
  const h = String(Math.floor(clamped / 60)).padStart(2, "0");
  const m = String(clamped % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function getMondayOfCurrentWeek(reference = new Date()): Date {
  const d = new Date(reference);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diffToMon = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMon);
  return d;
}

export function hasTimeOverlap(
  startA: number,
  endA: number,
  startB: number,
  endB: number,
): boolean {
  return startA < endB && startB < endA;
}

function findNonOverlappingSlot(
  preferredStartMin: number,
  durationMin: number,
  busyIntervals: Array<{ start: number; end: number }>,
  latestEndMin = 22 * 60 + 30,
): { start: number; end: number } | null {
  let candidateStart = Math.max(6 * 60, preferredStartMin);
  const sortedBusy = [...busyIntervals].sort((a, b) => a.start - b.start);

  while (candidateStart + durationMin <= latestEndMin) {
    const candidateEnd = candidateStart + durationMin;
    const conflict = sortedBusy.find((b) =>
      hasTimeOverlap(candidateStart, candidateEnd, b.start, b.end),
    );
    if (!conflict) {
      return { start: candidateStart, end: candidateEnd };
    }
    // Shift past the conflicting block plus a 15-minute buffer
    candidateStart = conflict.end + 15;
  }

  return null;
}

/**
 * Pure deterministic weekly study schedule generator.
 * - Guarantees zero overlapping tasks on any day.
 * - Respects existingCommitments, preferredDays, and weeklyStudyHours.
 * - Differentiates INTENSIVE (longer focused blocks, more coding/project sprints)
 *   vs EXTENDED (shorter sustainable blocks, more revision & assessment checkpoints).
 * - Never schedules already-completed milestones.
 */
export function generateWeeklyStudyTasks(params: {
  preferences: StudyPreferencesInput;
  milestones: MilestoneForPlanning[];
  weekStartDate?: Date;
}): PlannedStudyTask[] {
  const { preferences, milestones } = params;
  const weekStart = params.weekStartDate ?? getMondayOfCurrentWeek();

  const incompleteMilestones = milestones
    .filter((m) => m.status !== MilestoneStatus.COMPLETED)
    .sort((a, b) => a.order - b.order);

  const validDays = Array.from(
    new Set(preferences.preferredDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
  ).sort((a, b) => a - b);
  const activeDays = validDays.length > 0 ? validDays : [0, 1, 2, 3, 4];

  // Mode-specific scheduling behavior
  const isIntensive = preferences.studyMode === StudyMode.INTENSIVE;
  const sessionMinutes = isIntensive
    ? Math.max(60, Math.min(120, Math.max(preferences.sessionDurationMinutes, 75)))
    : Math.max(30, Math.min(75, Math.min(preferences.sessionDurationMinutes, 60)));

  const maxDailyMinutes = isIntensive ? 180 : 120;
  const targetWeeklyMinutes = isIntensive
    ? Math.max(preferences.weeklyStudyHours * 60, activeDays.length * sessionMinutes)
    : Math.min(preferences.weeklyStudyHours * 60, activeDays.length * maxDailyMinutes);

  const totalSessionsTarget = Math.max(
    activeDays.length,
    Math.min(21, Math.round(targetWeeklyMinutes / sessionMinutes)),
  );

  // Build ordered queue of study items from incomplete milestones
  const workQueue: Array<{
    milestoneId: string | null;
    topic: string;
    relatedSkill: string;
    taskType: StudyTaskType;
  }> = [];

  for (const m of incompleteMilestones) {
    const primarySkill = m.skills[0] || m.title;
    const pendingTopics = m.topics.filter((t) => !t.completed);

    if (pendingTopics.length > 0) {
      for (let i = 0; i < pendingTopics.length; i++) {
        workQueue.push({
          milestoneId: m.id,
          topic: pendingTopics[i].title,
          relatedSkill: m.skills[i % Math.max(1, m.skills.length)] || primarySkill,
          taskType: i % 2 === 0 ? StudyTaskType.LEARNING : StudyTaskType.CODING_PRACTICE,
        });
      }
    } else {
      workQueue.push({
        milestoneId: m.id,
        topic: `${m.title} — focused study & practice`,
        relatedSkill: primarySkill,
        taskType: StudyTaskType.LEARNING,
      });
    }

    if (m.miniProject) {
      workQueue.push({
        milestoneId: m.id,
        topic: `Project work: ${m.title}`,
        relatedSkill: primarySkill,
        taskType: StudyTaskType.PROJECT_WORK,
      });
    }
  }

  if (workQueue.length === 0) {
    workQueue.push(
      {
        milestoneId: null,
        topic: "Career skill fundamentals & guided practice",
        relatedSkill: "Core Fundamentals",
        taskType: StudyTaskType.LEARNING,
      },
      {
        milestoneId: null,
        topic: "Hands-on coding & problem-solving session",
        relatedSkill: "Problem Solving",
        taskType: StudyTaskType.CODING_PRACTICE,
      },
      {
        milestoneId: null,
        topic: "Weekly concept revision & reflection",
        relatedSkill: "Revision",
        taskType: StudyTaskType.REVISION,
      },
    );
  }

  // Track busy intervals per day (commitments + scheduled tasks)
  const busyByDay = new Map<number, Array<{ start: number; end: number }>>();
  const dailyMinutesUsed = new Map<number, number>();
  for (let d = 0; d < 7; d++) {
    busyByDay.set(d, []);
    dailyMinutesUsed.set(d, 0);
  }

  for (const c of preferences.existingCommitments) {
    if (c.dayOfWeek >= 0 && c.dayOfWeek <= 6) {
      const start = parseHHMM(c.startTime);
      const end = parseHHMM(c.endTime);
      if (end > start) {
        busyByDay.get(c.dayOfWeek)!.push({ start, end });
      }
    }
  }

  const preferredStartMin = parseHHMM(preferences.preferredStartTime || "18:00");
  const tasks: PlannedStudyTask[] = [];
  let queueIdx = 0;
  let totalScheduledMinutes = 0;

  // Round-robin across preferred days so workload is spread realistically
  let pass = 0;
  while (
    tasks.length < totalSessionsTarget &&
    totalScheduledMinutes < targetWeeklyMinutes &&
    pass < 4
  ) {
    let placedInPass = false;

    for (const day of activeDays) {
      if (tasks.length >= totalSessionsTarget || totalScheduledMinutes >= targetWeeklyMinutes) {
        break;
      }

      const usedToday = dailyMinutesUsed.get(day) || 0;
      if (usedToday + sessionMinutes > maxDailyMinutes) {
        continue;
      }

      const dayBusy = busyByDay.get(day)!;
      const slot = findNonOverlappingSlot(preferredStartMin, sessionMinutes, dayBusy);
      if (!slot) continue;

      const taskNumber = tasks.length + 1;
      let item = workQueue[queueIdx % workQueue.length];

      // Weave in mode-appropriate revision / assessment / practical checkpoints
      if (!isIntensive && taskNumber % 3 === 0) {
        item = {
          milestoneId: item.milestoneId,
          topic: `Revision & spaced recall: ${item.relatedSkill}`,
          relatedSkill: item.relatedSkill,
          taskType: taskNumber % 6 === 0 ? StudyTaskType.ASSESSMENT : StudyTaskType.REVISION,
        };
      } else if (isIntensive && taskNumber % 4 === 0) {
        item = {
          milestoneId: item.milestoneId,
          topic: `Intensive sprint practice & review: ${item.relatedSkill}`,
          relatedSkill: item.relatedSkill,
          taskType: StudyTaskType.CODING_PRACTICE,
        };
      } else {
        queueIdx += 1;
      }

      const scheduledDate = new Date(weekStart);
      scheduledDate.setDate(weekStart.getDate() + day);

      tasks.push({
        milestoneId: item.milestoneId,
        dayOfWeek: day,
        scheduledDate,
        startTime: formatHHMM(slot.start),
        endTime: formatHHMM(slot.end),
        durationMinutes: sessionMinutes,
        topic: item.topic.slice(0, 180),
        relatedSkill: item.relatedSkill.slice(0, 120),
        taskType: item.taskType,
      });

      // Reserve slot + 15m rest buffer on that day
      dayBusy.push({ start: slot.start, end: slot.end + 15 });
      dailyMinutesUsed.set(day, usedToday + sessionMinutes);
      totalScheduledMinutes += sessionMinutes;
      placedInPass = true;
    }

    if (!placedInPass) break;
    pass += 1;
  }

  tasks.sort((a, b) => {
    if (a.dayOfWeek !== b.dayOfWeek) return a.dayOfWeek - b.dayOfWeek;
    return parseHHMM(a.startTime) - parseHHMM(b.startTime);
  });

  return tasks;
}

export async function getOrCreateStudyPreferences(userId: string) {
  const existing = await prisma.studySchedulePreference.findUnique({ where: { userId } });
  if (existing) return existing;

  const careerPref = await prisma.careerPreference.findUnique({
    where: { userId },
    select: { weeklyStudyHours: true },
  });

  return prisma.studySchedulePreference.create({
    data: {
      userId,
      weeklyStudyHours: careerPref?.weeklyStudyHours ?? 10,
      preferredDays: [0, 1, 2, 3, 4] as Prisma.InputJsonValue,
      sessionDurationMinutes: 60,
      preferredStartTime: "18:00",
      studyMode: StudyMode.EXTENDED,
      existingCommitments: [] as Prisma.InputJsonValue,
    },
  });
}

export async function generateAndPersistStudySchedule(params: {
  userId: string;
  studyMode?: StudyMode;
  weeklyStudyHours?: number;
  preferredDays?: number[];
  sessionDurationMinutes?: number;
  preferredStartTime?: string;
  confirmOverwrite?: boolean;
}) {
  const { userId, confirmOverwrite = false } = params;

  const existingActive = await prisma.studySchedule.findFirst({
    where: { userId, isActive: true },
    orderBy: { updatedAt: "desc" },
  });

  if (existingActive?.isManuallyEdited && !confirmOverwrite) {
    return {
      status: 409 as const,
      error:
        "Your current study schedule has manual edits. Confirm regeneration to replace it with a freshly generated schedule.",
      requiresConfirmation: true,
    };
  }

  const [savedPrefs, normalizedCommitments] = await Promise.all([
    getOrCreateStudyPreferences(userId),
    prisma.studyCommitment.findMany({
      where: { userId },
      orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
    }),
  ]);
  const legacyCommitments = Array.isArray(savedPrefs.existingCommitments)
    ? (savedPrefs.existingCommitments as unknown as BusyCommitment[])
    : [];
  const mergedCommitments: BusyCommitment[] = [
    ...normalizedCommitments.map((c) => ({
      dayOfWeek: c.dayOfWeek,
      startTime: c.startTime,
      endTime: c.endTime,
      label: c.label ?? undefined,
    })),
    ...legacyCommitments,
  ];
  const effectivePrefs: StudyPreferencesInput = {
    weeklyStudyHours: params.weeklyStudyHours ?? savedPrefs.weeklyStudyHours,
    preferredDays:
      params.preferredDays ??
      (Array.isArray(savedPrefs.preferredDays)
        ? (savedPrefs.preferredDays as number[])
        : [0, 1, 2, 3, 4]),
    sessionDurationMinutes: params.sessionDurationMinutes ?? savedPrefs.sessionDurationMinutes,
    preferredStartTime: params.preferredStartTime ?? savedPrefs.preferredStartTime,
    studyMode: params.studyMode ?? savedPrefs.studyMode,
    existingCommitments: mergedCommitments,
  };

  const activeRoadmap = await prisma.roadmap.findFirst({
    where: { userId, status: { in: [RoadmapStatus.ACTIVE, RoadmapStatus.PAUSED] } },
    orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
    include: { milestones: { orderBy: { order: "asc" } } },
  });

  const milestonesForPlanning: MilestoneForPlanning[] = (activeRoadmap?.milestones || []).map(
    (m) => ({
      id: m.id,
      phaseTitle: m.phaseTitle,
      title: m.title,
      order: m.order,
      status: m.status,
      skills: Array.isArray(m.skills) ? (m.skills as string[]) : [],
      topics: Array.isArray(m.topics)
        ? (m.topics as unknown as Array<{ id: string; title: string; completed: boolean }>)
        : [],
      miniProject: m.miniProject,
    }),
  );

  const weekStartDate = getMondayOfCurrentWeek();
  const plannedTasks = generateWeeklyStudyTasks({
    preferences: effectivePrefs,
    milestones: milestonesForPlanning,
    weekStartDate,
  });

  const createdSchedule = await prisma.$transaction(async (tx) => {
    // Persist updated preferences too
    await tx.studySchedulePreference.upsert({
      where: { userId },
      create: {
        userId,
        weeklyStudyHours: effectivePrefs.weeklyStudyHours,
        preferredDays: effectivePrefs.preferredDays as Prisma.InputJsonValue,
        sessionDurationMinutes: effectivePrefs.sessionDurationMinutes,
        preferredStartTime: effectivePrefs.preferredStartTime,
        studyMode: effectivePrefs.studyMode,
        existingCommitments: effectivePrefs.existingCommitments as unknown as Prisma.InputJsonValue,
      },
      update: {
        weeklyStudyHours: effectivePrefs.weeklyStudyHours,
        preferredDays: effectivePrefs.preferredDays as Prisma.InputJsonValue,
        sessionDurationMinutes: effectivePrefs.sessionDurationMinutes,
        preferredStartTime: effectivePrefs.preferredStartTime,
        studyMode: effectivePrefs.studyMode,
      },
    });

    await tx.studySchedule.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });

    return tx.studySchedule.create({
      data: {
        userId,
        roadmapId: activeRoadmap?.id ?? null,
        title: activeRoadmap
          ? `${activeRoadmap.targetRole} — Weekly Study Plan`
          : "Weekly Career Study Plan",
        studyMode: effectivePrefs.studyMode,
        weekStartDate,
        weeklyHours: effectivePrefs.weeklyStudyHours,
        isActive: true,
        isManuallyEdited: false,
        scheduleData: {
          mode: effectivePrefs.studyMode,
          preferredDays: effectivePrefs.preferredDays,
          totalSessions: plannedTasks.length,
          totalPlannedMinutes: plannedTasks.reduce((s, t) => s + t.durationMinutes, 0),
        } as Prisma.InputJsonValue,
        tasks: {
          create: plannedTasks.map((t) => ({
            userId,
            milestoneId: t.milestoneId,
            dayOfWeek: t.dayOfWeek,
            scheduledDate: t.scheduledDate,
            startTime: t.startTime,
            endTime: t.endTime,
            durationMinutes: t.durationMinutes,
            topic: t.topic,
            relatedSkill: t.relatedSkill,
            taskType: t.taskType,
            status: StudyTaskStatus.PENDING,
          })),
        },
      },
      include: {
        tasks: {
          orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
          include: { milestone: { select: { id: true, title: true, phaseTitle: true } } },
        },
        roadmap: { select: { id: true, title: true, targetRole: true, careerSlug: true } },
      },
    });
  });

  return { status: 201 as const, schedule: createdSchedule };
}
