import { apiFetch } from "@/lib/api";

export type TutorLearningMode = "learn" | "practice" | "interview" | "roadmap";
export type ResourceCategory =
  | "DOCUMENTATION"
  | "TUTORIAL"
  | "VIDEO"
  | "PRACTICE"
  | "EXERCISES"
  | "PROJECT"
  | "OFFICIAL";
export type ResourceVerificationStatus = "VERIFIED" | "FORMAT_VALIDATED" | "UNVERIFIED";
export type NotificationType =
  | "UPCOMING_STUDY"
  | "MISSED_STUDY"
  | "MILESTONE_COMPLETED"
  | "NEW_MILESTONE"
  | "WEEKLY_SUMMARY"
  | "SCHEDULE_CHANGED"
  | "LEARNING_REMINDER";

export interface StudentContextSummaryDto {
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

export interface ChatSessionSummaryDto {
  id: string;
  mode: string;
  learningMode: string | null;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSessionDetailDto {
  id: string;
  mode: string;
  learningMode: string | null;
  title: string;
  messages: Array<{
    id: string;
    role: "USER" | "ASSISTANT";
    content: string;
    createdAt: string;
  }>;
}

export interface LearningResourceDto {
  id: string;
  slug: string;
  title: string;
  source: string;
  category: ResourceCategory;
  url: string;
  description: string;
  skills: string[];
  careerSlugs: string[];
  learningStyles: string[];
  verificationStatus: ResourceVerificationStatus;
  relevanceScore?: number;
  matchReasons?: string[];
  matchesRoadmap?: boolean;
}

export interface StudentNotificationDto {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  actionPath: string | null;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPreferenceDto {
  id: string;
  remindersEnabled: boolean;
  preferredReminderTime: string;
  preferredStudyDays: number[];
  categories: Record<NotificationType, boolean>;
}

export interface StudyCommitmentDto {
  id: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  label: string | null;
}

export interface ProgressAnalyticsDto {
  learningOverview: {
    completedMilestones: number;
    pendingMilestones: number;
    completedStudySessions: number;
    plannedWeeklyHours: number;
    completedWeeklyHours: number;
  };
  skillDevelopment: {
    careerTitle: string;
    coveragePercent: number;
    gapPercent: number;
    existingCount: number;
    improveCount: number;
    missingCount: number;
    snapshots: Array<{ careerTitle: string; coveragePercent: number; updatedAt: string }>;
  } | null;
  roadmapProgress: {
    activeRoadmap: {
      id: string;
      title: string;
      status: string;
      progress: {
        totalMilestones: number;
        completedMilestones: number;
        totalTopics: number;
        completedTopics: number;
        progressPercent: number;
      };
      currentPhase: string;
    } | null;
    historicalRoadmaps: Array<{
      id: string;
      title: string;
      targetRole: string;
      status: string;
      progressPercent: number;
      updatedAt: string;
    }>;
  };
  studyConsistency: {
    completedSessionsThisWeek: number;
    totalSessionsThisWeek: number;
    completionPercent: number;
    streakDays: number;
    weeklyActivity: Array<{ day: string; plannedHours: number; completedHours: number }>;
  };
  careerReadiness: {
    topCareerTitle: string | null;
    interestCompatibility: number | null;
    skillReadiness: number | null;
    skillCoverage: number | null;
    assessmentHistory: Array<{
      attemptNumber: number;
      completedAt: string | null;
      topCareer: string | null;
      matchScore: number | null;
      interestScore: number | null;
      skillReadinessScore: number | null;
    }>;
  };
}

// Chat & Context APIs
export function sendPersonalizedChat(payload: {
  mode: "tutor" | "consultation";
  learningMode?: TutorLearningMode;
  sessionId?: string;
  messages: Array<{ role: "user" | "assistant"; content: string }>;
  temperature?: number;
  maxTokens?: number;
}) {
  return apiFetch<{
    reply: string;
    sessionId: string | null;
    personalized: boolean;
    suggestedFollowUps: string[];
  }>("/api/chat", { method: "POST", body: payload });
}

export function fetchStudentChatContext() {
  return apiFetch<{ contextSummary: StudentContextSummaryDto }>("/api/chat/context");
}

export function fetchChatSessions(mode: "tutor" | "consultation") {
  return apiFetch<{ sessions: ChatSessionSummaryDto[] }>(`/api/chat/sessions?mode=${mode}`);
}

export function fetchChatSessionDetail(id: string) {
  return apiFetch<{ session: ChatSessionDetailDto }>(`/api/chat/sessions/${encodeURIComponent(id)}`);
}

export function deleteChatSession(id: string) {
  return apiFetch<{ deleted: boolean }>(`/api/chat/sessions/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

// Resources APIs
export function fetchResources(params?: {
  category?: string;
  skill?: string;
  career?: string;
  search?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.category && params.category !== "all") qs.set("category", params.category);
  if (params?.skill?.trim()) qs.set("skill", params.skill.trim());
  if (params?.career && params.career !== "all") qs.set("career", params.career);
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{ categories: ResourceCategory[]; resources: LearningResourceDto[] }>(
    `/api/resources${suffix}`,
  );
}

export function fetchRecommendedResources() {
  return apiFetch<{
    targetCareer: { slug: string; title: string | null } | null;
    nextMilestoneTitle: string | null;
    recommendedForYou: LearningResourceDto[];
    basedOnRoadmap: LearningResourceDto[];
  }>("/api/resources/recommended");
}

// Notifications APIs
export function fetchNotifications() {
  return apiFetch<{ unreadCount: number; notifications: StudentNotificationDto[] }>(
    "/api/notifications",
  );
}

export function markNotificationRead(id: string) {
  return apiFetch<{ notification: StudentNotificationDto }>(
    `/api/notifications/${encodeURIComponent(id)}/read`,
    { method: "PATCH" },
  );
}

export function markAllNotificationsRead() {
  return apiFetch<{ updatedCount: number }>("/api/notifications/read-all", {
    method: "PATCH",
  });
}

export function dismissNotification(id: string) {
  return apiFetch<{ dismissed: boolean }>(`/api/notifications/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function fetchNotificationPreferences() {
  return apiFetch<{ preferences: NotificationPreferenceDto }>("/api/notifications/preferences");
}

export function saveNotificationPreferences(payload: {
  remindersEnabled: boolean;
  preferredReminderTime: string;
  preferredStudyDays: number[];
  categories: Record<NotificationType, boolean>;
}) {
  return apiFetch<{ preferences: NotificationPreferenceDto }>("/api/notifications/preferences", {
    method: "PUT",
    body: payload,
  });
}

// Progress Analytics API
export function fetchProgressAnalytics() {
  return apiFetch<ProgressAnalyticsDto>("/api/progress");
}

// Study Commitments APIs
export function fetchStudyCommitments() {
  return apiFetch<{ commitments: StudyCommitmentDto[] }>("/api/study-planner/commitments");
}

export function createStudyCommitment(payload: {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  label?: string;
}) {
  return apiFetch<{ commitment: StudyCommitmentDto; scheduleRegenerationRecommended: boolean }>(
    "/api/study-planner/commitments",
    { method: "POST", body: payload },
  );
}

export function deleteStudyCommitment(id: string) {
  return apiFetch<{ deleted: boolean; scheduleRegenerationRecommended: boolean }>(
    `/api/study-planner/commitments/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
}
