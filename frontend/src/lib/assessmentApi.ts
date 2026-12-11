import { apiFetch } from "@/lib/api";

export type QuestionInputType = "single" | "multi" | "rating" | "text";
export type AnswerValue = string | string[] | number;

export interface QuestionOption {
  value: string;
  label: string;
  description?: string;
}

export interface AssessmentSectionMeta {
  id: string;
  order: number;
  title: string;
  description: string;
}

export interface AssessmentQuestion {
  id: string;
  sectionId: string;
  sectionOrder: number;
  sectionTitle: string;
  sectionDescription: string;
  text: string;
  helperText?: string;
  type: QuestionInputType;
  required: boolean;
  options?: QuestionOption[];
  validation?: {
    minSelect?: number;
    maxSelect?: number;
    min?: number;
    max?: number;
    maxLength?: number;
  };
  scaleLabels?: {
    minLabel: string;
    maxLabel: string;
  };
  scoringDimensions: string[];
}

export interface QuestionsResponse {
  version: string;
  totalQuestions: number;
  sections: AssessmentSectionMeta[];
  questions: AssessmentQuestion[];
}

export interface AssessmentAttemptDto {
  id: string;
  assessmentVersion: string;
  status: "IN_PROGRESS" | "COMPLETED";
  startedAt: string;
  updatedAt?: string;
  completedAt?: string | null;
  responses?: Record<string, AnswerValue>;
  summaryData?: AssessmentSummaryData | null;
}

export interface AssessmentSummaryData {
  strongestDimensions: Array<{ label: string; score: number }>;
  existingSkills: string[];
  preferredDomains: string[];
  learningPreferences: string[];
  weeklyStudyCommitment: string;
  studyPace: string;
  goalNote: string;
  aiEnhanced: boolean;
  aiOverview: string;
  aiStrengths: string[];
  careerComparisonNote: string;
}

export interface CareerPathDto {
  id: string;
  slug: string;
  title: string;
  domain: string;
  description: string;
  responsibilities: string[];
  requiredSkills: string[];
  preferredSkills: string[];
  typicalRoles: string[];
  learningFocus: string[];
}

export interface SkillHighlightsDto {
  matchedSkills: string[];
  preferredMatched: string[];
  skillsToDevelop: string[];
}

export interface RecommendationReasonsDto {
  bullets: string[];
  nextSteps: string[];
}

export interface CareerRecommendationDto {
  id: string;
  userId: string;
  attemptId: string;
  careerPathId: string;
  matchScore: number;
  interestScore: number;
  skillReadinessScore: number;
  rank: number;
  reasons: RecommendationReasonsDto;
  skillHighlights: SkillHighlightsDto;
  createdAt: string;
  careerPath: CareerPathDto;
}

export interface EnrichedCareerDto extends CareerPathDto {
  recommendation: {
    recommendationId: string;
    matchScore: number;
    interestScore: number;
    skillReadinessScore: number;
    rank: number;
    reasons: RecommendationReasonsDto;
    skillHighlights: SkillHighlightsDto;
  } | null;
}

export function fetchAssessmentQuestions() {
  return apiFetch<QuestionsResponse>("/api/assessment/questions");
}

export function startAssessment(forceNew = false) {
  return apiFetch<{ resumed: boolean; attempt: AssessmentAttemptDto }>("/api/assessment/start", {
    method: "POST",
    body: { forceNew },
  });
}

export function saveAssessmentResponses(
  attemptId: string,
  responses: Array<{ questionId: string; answer: AnswerValue }>,
) {
  return apiFetch<{
    attemptId: string;
    savedCount: number;
    totalAnswered: number;
    responses: Record<string, AnswerValue>;
  }>(`/api/assessment/${encodeURIComponent(attemptId)}/responses`, {
    method: "PUT",
    body: { responses },
  });
}

export function submitAssessment(
  attemptId: string,
  responses?: Array<{ questionId: string; answer: AnswerValue }>,
) {
  return apiFetch<{
    attempt: AssessmentAttemptDto;
    topRecommendations: CareerRecommendationDto[];
    totalRanked: number;
  }>(`/api/assessment/${encodeURIComponent(attemptId)}/submit`, {
    method: "POST",
    body: responses ? { responses } : {},
  });
}

export function fetchRecommendations() {
  return apiFetch<{
    hasAssessment: boolean;
    attempt: {
      id: string;
      assessmentVersion: string;
      completedAt: string | null;
      summaryData: AssessmentSummaryData | null;
    } | null;
    topRecommendations: CareerRecommendationDto[];
    allRecommendations: CareerRecommendationDto[];
  }>("/api/careers/recommendations");
}

export function fetchCareers(params?: { domain?: string; search?: string }) {
  const qs = new URLSearchParams();
  if (params?.domain && params.domain !== "all") qs.set("domain", params.domain);
  if (params?.search?.trim()) qs.set("search", params.search.trim());
  const suffix = qs.toString() ? `?${qs.toString()}` : "";
  return apiFetch<{
    domains: string[];
    hasPersonalizedScores: boolean;
    careers: EnrichedCareerDto[];
  }>(`/api/careers${suffix}`);
}

export function fetchCareerBySlug(slug: string) {
  return apiFetch<{
    career: CareerPathDto;
    recommendation: {
      id: string;
      matchScore: number;
      interestScore: number;
      skillReadinessScore: number;
      rank: number;
      reasons: RecommendationReasonsDto;
      skillHighlights: SkillHighlightsDto;
    } | null;
  }>(`/api/careers/${encodeURIComponent(slug)}`);
}
