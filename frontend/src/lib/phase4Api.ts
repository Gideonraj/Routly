import { apiFetch } from "@/lib/api";

export type StudyMode = "INTENSIVE" | "EXTENDED";
export type RoadmapStatus = "DRAFT" | "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED";
export type MilestoneStatus = "NOT_STARTED" | "IN_PROGRESS" | "COMPLETED";
export type StudyTaskStatus = "PENDING" | "COMPLETED" | "SKIPPED";
export type StudyTaskType =
  | "LEARNING"
  | "CODING_PRACTICE"
  | "PROJECT_WORK"
  | "REVISION"
  | "ASSESSMENT";

export interface SkillBreakdownItem {
  skill: string;
  isRequired: boolean;
  currentLevel: "None" | "Beginner" | "Intermediate" | "Advanced";
  targetLevel: "None" | "Beginner" | "Intermediate" | "Advanced";
  status: "existing" | "improve" | "missing" | "additional";
  priority: "high" | "medium" | "low";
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

export interface RoadmapTopicItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface RoadmapMilestoneDto {
  id: string;
  roadmapId: string;
  phaseTitle: string;
  phaseOrder: number;
  title: string;
  description: string | null;
  order: number;
  status: MilestoneStatus;
  estimatedHours: number;
  skills: string[] | null;
  topics: RoadmapTopicItem[] | null;
  assignments: string[] | null;
  miniProject: string | null;
  completionCriteria: string | null;
  completedAt: string | null;
}

export interface RoadmapProgressDto {
  totalMilestones: number;
  completedMilestones: number;
  totalTopics: number;
  completedTopics: number;
  progressPercent: number;
}

export interface RoadmapDto {
  id: string;
  userId: string;
  careerPathId: string | null;
  careerSlug: string | null;
  title: string;
  description: string | null;
  targetRole: string;
  status: RoadmapStatus;
  estimatedWeeks: number;
  weeklyHours: number;
  studyMode: StudyMode;
  aiGenerated: boolean;
  createdAt: string;
  updatedAt: string;
  milestones: RoadmapMilestoneDto[];
  progress: RoadmapProgressDto;
}

export interface StudyTaskDto {
  id: string;
  scheduleId: string;
  milestoneId: string | null;
  dayOfWeek: number;
  scheduledDate: string | null;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  topic: string;
  relatedSkill: string;
  taskType: StudyTaskType;
  status: StudyTaskStatus;
  completedAt: string | null;
  isManuallyEdited: boolean;
  milestone?: { id: string; title: string; phaseTitle?: string } | null;
}

export interface StudyScheduleDto {
  id: string;
  roadmapId: string | null;
  title: string;
  studyMode: StudyMode;
  weekStartDate: string | null;
  weeklyHours: number;
  isActive: boolean;
  isManuallyEdited: boolean;
  tasks: StudyTaskDto[];
  roadmap?: { id: string; title: string; targetRole: string; careerSlug: string | null } | null;
}

export interface StudyPreferencesDto {
  id: string;
  weeklyStudyHours: number;
  preferredDays: number[];
  sessionDurationMinutes: number;
  preferredStartTime: string;
  studyMode: StudyMode;
}

export interface StudyScheduleSummaryDto {
  totalTasks: number;
  completedTasks: number;
  skippedTasks: number;
  pendingTasks: number;
  plannedMinutes: number;
  completedMinutes: number;
  completionPercent: number;
}

export interface DashboardDto {
  student: {
    id: string;
    name: string;
    email: string;
    role: string;
    branch: string | null;
    currentYear: string | null;
    selectedCareer: string | null;
  };
  careerIntelligence: {
    hasAssessment: boolean;
    completedAt: string | null;
    topCareer: {
      slug: string;
      title: string;
      domain: string;
      matchScore: number;
      interestScore: number;
      skillReadinessScore: number;
    } | null;
    recommendationCount: number;
  };
  skillDevelopment: {
    careerSlug: string;
    careerTitle: string;
    coveragePercent: number;
    gapPercent: number;
    learningPriority: "beginner" | "intermediate" | "advanced";
    existingCount: number;
    improveCount: number;
    missingCount: number;
    highPriorityMissing: string[];
  } | null;
  learningRoadmap: {
    id: string;
    title: string;
    targetRole: string;
    careerSlug: string | null;
    status: RoadmapStatus;
    studyMode: StudyMode;
    estimatedWeeks: number;
    weeklyHours: number;
    progress: RoadmapProgressDto;
    currentPhase: string;
    nextMilestone: {
      id: string;
      title: string;
      phaseTitle: string;
      status: MilestoneStatus;
      estimatedHours: number;
    } | null;
  } | null;
  studyPlanner: {
    scheduleId: string;
    title: string;
    studyMode: StudyMode;
    weeklyPlannedMinutes: number;
    weeklyCompletedMinutes: number;
    totalTasks: number;
    completedTasksCount: number;
    todayTasks: StudyTaskDto[];
    upcomingTasks: StudyTaskDto[];
  } | null;
  progressOverview: {
    completedMilestonesCount: number;
    completedStudyTasksCount: number;
    streakDays: number;
    roadmapHistory: Array<{
      id: string;
      title: string;
      targetRole: string;
      status: RoadmapStatus;
      progressPercent: number;
      updatedAt: string;
    }>;
  };
}

// Skill Gap APIs
export function fetchSkillGaps() {
  return apiFetch<{ hasAssessment: boolean; analyses: CareerSkillGapAnalysis[] }>("/api/skill-gap");
}

export function fetchSkillGapByCareer(careerSlug: string) {
  return apiFetch<{ analysis: CareerSkillGapAnalysis }>(
    `/api/skill-gap/${encodeURIComponent(careerSlug)}`,
  );
}

export function refreshSkillGap(careerSlug: string) {
  return apiFetch<{ analysis: CareerSkillGapAnalysis; refreshed: boolean }>(
    `/api/skill-gap/${encodeURIComponent(careerSlug)}/refresh`,
    { method: "POST" },
  );
}

// Roadmap APIs
export function fetchActiveRoadmap() {
  return apiFetch<{ roadmap: RoadmapDto | null }>("/api/roadmaps/active");
}

export function fetchAllRoadmaps() {
  return apiFetch<{ roadmaps: RoadmapDto[] }>("/api/roadmaps");
}

export function generateRoadmap(payload: {
  careerSlug: string;
  weeklyHours?: number;
  studyMode?: StudyMode;
  confirmReplace?: boolean;
}) {
  return apiFetch<{ roadmap: RoadmapDto }>("/api/roadmaps/generate", {
    method: "POST",
    body: payload,
  });
}

export function updateRoadmapStatus(roadmapId: string, status: "ACTIVE" | "PAUSED" | "COMPLETED" | "ARCHIVED") {
  return apiFetch<{ roadmap: RoadmapDto }>(
    `/api/roadmaps/${encodeURIComponent(roadmapId)}/status`,
    { method: "PATCH", body: { status } },
  );
}

export function updateRoadmapMilestone(
  roadmapId: string,
  milestoneId: string,
  payload: { status?: MilestoneStatus; topicId?: string; topicCompleted?: boolean },
) {
  return apiFetch<{ roadmap: RoadmapDto }>(
    `/api/roadmaps/${encodeURIComponent(roadmapId)}/milestones/${encodeURIComponent(milestoneId)}`,
    { method: "PATCH", body: payload },
  );
}

export function regenerateRoadmap(
  roadmapId: string,
  payload: { confirm: true; weeklyHours?: number; studyMode?: StudyMode },
) {
  return apiFetch<{ roadmap: RoadmapDto; archivedRoadmapId: string }>(
    `/api/roadmaps/${encodeURIComponent(roadmapId)}/regenerate`,
    { method: "POST", body: payload },
  );
}

// Study Planner APIs
export function fetchStudyPlanner() {
  return apiFetch<{
    preferences: StudyPreferencesDto;
    schedule: StudyScheduleDto | null;
    summary: StudyScheduleSummaryDto;
  }>("/api/study-planner");
}

export function generateStudySchedule(payload?: {
  studyMode?: StudyMode;
  weeklyStudyHours?: number;
  preferredDays?: number[];
  sessionDurationMinutes?: number;
  preferredStartTime?: string;
  confirmOverwrite?: boolean;
}) {
  return apiFetch<{ schedule: StudyScheduleDto; summary: StudyScheduleSummaryDto }>(
    "/api/study-planner/generate",
    { method: "POST", body: payload || {} },
  );
}

export function updateStudyTask(
  taskId: string,
  payload: { dayOfWeek?: number; startTime?: string; durationMinutes?: number; topic?: string },
) {
  return apiFetch<{ task: StudyTaskDto }>(
    `/api/study-planner/tasks/${encodeURIComponent(taskId)}`,
    { method: "PATCH", body: payload },
  );
}

export function updateStudyTaskStatus(taskId: string, status: StudyTaskStatus) {
  return apiFetch<{ task: StudyTaskDto }>(
    `/api/study-planner/tasks/${encodeURIComponent(taskId)}/status`,
    { method: "PATCH", body: { status } },
  );
}

export function saveStudyPreferences(payload: {
  weeklyStudyHours: number;
  preferredDays: number[];
  sessionDurationMinutes: number;
  preferredStartTime: string;
  studyMode: StudyMode;
}) {
  return apiFetch<{ preferences: StudyPreferencesDto }>("/api/study-planner/preferences", {
    method: "PUT",
    body: payload,
  });
}

// Dashboard API
export function fetchDashboard() {
  return apiFetch<DashboardDto>("/api/dashboard");
}
