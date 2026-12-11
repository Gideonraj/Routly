import {
  MilestoneStatus,
  NotificationType,
  Prisma,
  RoadmapStatus,
  StudyTaskStatus,
} from "@prisma/client";
import { prisma } from "../lib/prisma.js";

export type NotificationCategoryMap = Record<NotificationType, boolean>;

export const DEFAULT_NOTIFICATION_CATEGORIES: NotificationCategoryMap = {
  UPCOMING_STUDY: true,
  MISSED_STUDY: true,
  MILESTONE_COMPLETED: true,
  NEW_MILESTONE: true,
  WEEKLY_SUMMARY: true,
  SCHEDULE_CHANGED: true,
  LEARNING_REMINDER: true,
};

export async function getOrCreateNotificationPreferences(userId: string) {
  const existing = await prisma.notificationPreference.findUnique({ where: { userId } });
  if (existing) return existing;

  return prisma.notificationPreference.create({
    data: {
      userId,
      remindersEnabled: true,
      preferredReminderTime: "17:30",
      preferredStudyDays: [0, 1, 2, 3, 4] as Prisma.InputJsonValue,
      categories: DEFAULT_NOTIFICATION_CATEGORIES as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function createEventNotification(params: {
  userId: string;
  type: NotificationType;
  eventKey: string;
  title: string;
  message: string;
  actionPath?: string;
}): Promise<boolean> {
  const prefs = await getOrCreateNotificationPreferences(params.userId);
  if (!prefs.remindersEnabled) return false;

  const categories = (prefs.categories as Partial<NotificationCategoryMap> | null) || {};
  if (categories[params.type] === false) return false;

  try {
    await prisma.studentNotification.upsert({
      where: {
        userId_eventKey: {
          userId: params.userId,
          eventKey: params.eventKey,
        },
      },
      create: {
        userId: params.userId,
        type: params.type,
        eventKey: params.eventKey,
        title: params.title,
        message: params.message,
        actionPath: params.actionPath ?? null,
      },
      update: {},
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Evaluates real persisted student events (study tasks, roadmap milestones, weekly activity)
 * and creates deduplicated notifications via unique (userId, eventKey).
 * Never generates fake notifications.
 */
export async function syncStudentNotifications(userId: string): Promise<void> {
  const prefs = await getOrCreateNotificationPreferences(userId);
  if (!prefs.remindersEnabled) return;

  const [activeSchedule, activeRoadmap] = await Promise.all([
    prisma.studySchedule.findFirst({
      where: { userId, isActive: true },
      orderBy: { updatedAt: "desc" },
      include: { tasks: { orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }] } },
    }),
    prisma.roadmap.findFirst({
      where: { userId, status: RoadmapStatus.ACTIVE },
      orderBy: { updatedAt: "desc" },
      include: { milestones: { orderBy: { order: "asc" } } },
    }),
  ]);

  const now = new Date();
  const jsDay = now.getDay();
  const todayDow = jsDay === 0 ? 6 : jsDay - 1; // 0=Mon..6=Sun

  // 1. Upcoming & missed study sessions from real StudyTask rows
  if (activeSchedule) {
    const todayPending = activeSchedule.tasks.filter(
      (t) => t.dayOfWeek === todayDow && t.status === StudyTaskStatus.PENDING,
    );
    for (const task of todayPending.slice(0, 2)) {
      await createEventNotification({
        userId,
        type: NotificationType.UPCOMING_STUDY,
        eventKey: `upcoming_task_${task.id}`,
        title: `Upcoming Study Session (${task.startTime})`,
        message: `${task.topic} (${task.durationMinutes}m) is scheduled today from ${task.startTime} to ${task.endTime}.`,
        actionPath: "/study-planner",
      });
    }

    const missed = activeSchedule.tasks.filter(
      (t) => t.dayOfWeek < todayDow && t.status === StudyTaskStatus.PENDING,
    );
    for (const task of missed.slice(0, 2)) {
      await createEventNotification({
        userId,
        type: NotificationType.MISSED_STUDY,
        eventKey: `missed_task_${task.id}`,
        title: "Missed Study Session",
        message: `"${task.topic}" was scheduled earlier this week and is still pending. You can complete or reschedule it in Study Planner.`,
        actionPath: "/study-planner",
      });
    }

    // Weekly summary when at least 1 task has been completed in the active week
    const completedCount = activeSchedule.tasks.filter(
      (t) => t.status === StudyTaskStatus.COMPLETED,
    ).length;
    if (completedCount > 0 && activeSchedule.weekStartDate) {
      const weekKey = activeSchedule.weekStartDate.toISOString().slice(0, 10);
      await createEventNotification({
        userId,
        type: NotificationType.WEEKLY_SUMMARY,
        eventKey: `weekly_summary_${activeSchedule.id}_${weekKey}_${completedCount}`,
        title: "Weekly Study Progress Update",
        message: `You have completed ${completedCount} of ${activeSchedule.tasks.length} scheduled study sessions this week.`,
        actionPath: "/progress",
      });
    }
  }

  // 2. Roadmap milestone events from real RoadmapMilestone rows
  if (activeRoadmap) {
    const completedMilestones = activeRoadmap.milestones.filter(
      (m) => m.status === MilestoneStatus.COMPLETED,
    );
    const latestCompleted = completedMilestones[completedMilestones.length - 1];
    if (latestCompleted) {
      await createEventNotification({
        userId,
        type: NotificationType.MILESTONE_COMPLETED,
        eventKey: `milestone_completed_${latestCompleted.id}`,
        title: `Milestone Completed: ${latestCompleted.title}`,
        message: `Great progress on ${activeRoadmap.title}. Your skill gap coverage reflects your completed milestone.`,
        actionPath: "/roadmap",
      });
    }

    const nextPending = activeRoadmap.milestones.find(
      (m) => m.status !== MilestoneStatus.COMPLETED,
    );
    if (nextPending) {
      await createEventNotification({
        userId,
        type: NotificationType.NEW_MILESTONE,
        eventKey: `next_milestone_${nextPending.id}`,
        title: `Next Up: ${nextPending.title}`,
        message: `Continue ${nextPending.phaseTitle} in your ${activeRoadmap.targetRole} roadmap (~${nextPending.estimatedHours}h estimated).`,
        actionPath: "/roadmap",
      });
    }
  }
}
