import { apiFetch } from "@/lib/api";

export interface WatchedVideoRecord {
  resourceId: string;
  youtubeVideoId: string;
  progressPercent: number;
  completed: boolean;
  updatedAt: string;
}

export interface ModuleVideoResourceDto {
  id: string;
  slug: string;
  title: string;
  youtubeVideoId: string;
  youtubeUrl: string;
  embedUrl: string;
  channelName: string;
  thumbnailUrl: string;
  duration: string | null;
  language: string;
  difficulty: string;
  description: string;
  relevanceReason: string;
  embeddable: boolean;
  verificationStatus: string;
  skills: string[];
}

export interface ModuleDocResourceDto {
  id: string;
  slug: string;
  title: string;
  source: string;
  category: string;
  url: string;
  description: string;
  difficulty: string;
  language: string;
  verificationStatus: string;
  relevanceReason: string;
  skills: string[];
}

export interface ModuleExerciseDto {
  id: string;
  title: string;
  type: "exercise" | "challenge";
  description: string;
}

export interface ModuleQuizQuestionDto {
  id: string;
  question: string;
  options: string[];
  explanation: string;
  skill: string;
  correctIndex?: number;
}

export interface ModuleQuizResultDto {
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  answers: Record<string, number>;
  completedAt: string;
}

export interface ModuleProgressDto {
  watchedVideos: Record<string, WatchedVideoRecord>;
  completedResourceIds: string[];
  completedExercises: string[];
  quizResult: ModuleQuizResultDto | null;
  summary: {
    videosWatchedCount: number;
    totalVideosCount: number;
    resourcesCompletedCount: number;
    totalResourcesCount: number;
    exercisesCompletedCount: number;
    totalExercisesCount: number;
    quizPassed: boolean;
    overallProgressPercent: number;
  };
}

export interface ModuleWorkspaceDto {
  milestoneId: string;
  roadmapId: string;
  title: string;
  phaseTitle: string;
  phaseOrder: number;
  description: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  estimatedHours: number;
  status: string;
  skills: string[];
  learningObjectives: string[];
  completionCriteria: string | null;
  videos: ModuleVideoResourceDto[];
  documentation: ModuleDocResourceDto[];
  exercises: ModuleExerciseDto[];
  quiz: ModuleQuizQuestionDto[];
  progress: ModuleProgressDto;
}

export function fetchModuleWorkspace(roadmapId: string, milestoneId: string) {
  return apiFetch<{ workspace: ModuleWorkspaceDto }>(
    `/api/roadmaps/${encodeURIComponent(roadmapId)}/milestones/${encodeURIComponent(milestoneId)}/workspace`,
  );
}

export function updateModuleProgress(
  roadmapId: string,
  milestoneId: string,
  payload: {
    videoProgress?: {
      resourceId: string;
      youtubeVideoId: string;
      progressPercent: number;
      completed?: boolean;
    };
    resourceToggle?: {
      resourceId: string;
      completed: boolean;
    };
    exerciseToggle?: {
      exerciseId: string;
      completed: boolean;
    };
    quizSubmission?: {
      answers: Record<string, number>;
    };
  },
) {
  return apiFetch<{ workspace: ModuleWorkspaceDto }>(
    `/api/roadmaps/${encodeURIComponent(roadmapId)}/milestones/${encodeURIComponent(milestoneId)}/progress`,
    { method: "PATCH", body: payload },
  );
}
