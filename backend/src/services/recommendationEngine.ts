import { CAREER_CATALOGUE, type CareerCatalogueItem } from "../data/careerCatalogue.js";
import type { AnswerValue } from "../data/assessmentQuestionBank.js";

/**
 * Deterministic Recommendation Scoring Weights (Sum = 1.00)
 *
 * 1. Interest Compatibility (0.35): Alignment with selected activities, domain ratings, and priorities.
 * 2. Career-Domain & Profile Preference (0.25): Explicit domain picks + saved CareerPreference alignment.
 * 3. Work Style & Problem-Solving Fit (0.20): Natural work style, collaboration, and problem-solving approach.
 * 4. Current Skill Readiness (0.15): Overlap with required & preferred skills.
 *    Intentionally weighted at 15% so beginners are NEVER excluded from careers that match their interests.
 * 5. Learning Style Fit (0.05): Alignment with preferred learning approaches.
 */
export const SCORING_WEIGHTS = {
  interest: 0.35,
  domainPreference: 0.25,
  workStyleAndProblemSolving: 0.20,
  skillReadiness: 0.15,
  learningFit: 0.05,
} as const;

export interface StudentContextInput {
  profile?: {
    branch?: string | null;
    currentYear?: string | null;
    educationLevel?: string | null;
  } | null;
  preferences?: {
    preferredDomains?: string[] | null;
    preferredRoles?: string[] | null;
    preferredWorkMode?: string | null;
    weeklyStudyHours?: number | null;
  } | null;
}

export interface SkillHighlights {
  matchedSkills: string[];
  preferredMatched: string[];
  skillsToDevelop: string[];
}

export interface ScoredCareerRecommendation {
  slug: string;
  title: string;
  domain: string;
  matchScore: number;
  interestScore: number;
  skillReadinessScore: number;
  rank: number;
  reasons: string[];
  nextSteps: string[];
  skillHighlights: SkillHighlights;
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

export interface RecommendationEngineResult {
  allRanked: ScoredCareerRecommendation[];
  topFive: ScoredCareerRecommendation[];
  summaryData: AssessmentSummaryData;
}

const DOMAIN_KEY_TO_LABEL: Record<string, string> = {
  "software-development": "Software Development",
  "data-science-ai": "Data Science and AI",
  cybersecurity: "Cybersecurity",
  "cloud-devops": "Cloud and DevOps",
  "ui-ux-design": "UI/UX and Product Design",
  "business-product-analysis": "Business and Product Analysis",
};

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getString(answers: Record<string, AnswerValue>, id: string): string {
  const val = answers[id];
  return typeof val === "string" ? val : "";
}

function getStringArray(answers: Record<string, AnswerValue>, id: string): string[] {
  const val = answers[id];
  return Array.isArray(val) ? val.filter((v): v is string => typeof v === "string") : [];
}

function getRating(answers: Record<string, AnswerValue>, id: string, fallback = 3): number {
  const val = answers[id];
  return typeof val === "number" && Number.isFinite(val) ? val : fallback;
}

function normalizeRating(rating: number): number {
  // Maps 1..5 -> 0..100
  return ((Math.max(1, Math.min(5, rating)) - 1) / 4) * 100;
}

function extractExistingSkills(answers: Record<string, AnswerValue>): string[] {
  const skillQuestionIds = ["sk_programming", "sk_data_ai", "sk_cloud_sec", "sk_design_product"];
  const skills = new Set<string>();
  for (const qid of skillQuestionIds) {
    for (const s of getStringArray(answers, qid)) {
      if (s !== "none") {
        skills.add(s);
      }
    }
  }
  return Array.from(skills);
}

function computeInterestScore(
  career: CareerCatalogueItem,
  answers: Record<string, AnswerValue>,
): number {
  const activities = new Set(getStringArray(answers, "int_activities"));
  const priorities = new Set(getStringArray(answers, "ws_priorities"));
  const uiRate = normalizeRating(getRating(answers, "int_rate_ui_product"));
  const dataRate = normalizeRating(getRating(answers, "int_rate_data_ai"));
  const infraRate = normalizeRating(getRating(answers, "int_rate_infra_sec"));
  const visualEmpathyRate = normalizeRating(getRating(answers, "ps_rate_visual_empathy"));

  const tags = career.scoringProfile.interestTags;
  const matchedTags = tags.filter((tag) => activities.has(tag)).length;
  const activityOverlap = tags.length > 0 ? (matchedTags / Math.min(tags.length, 3)) * 100 : 40;

  let domainRatingSignal = 50;
  switch (career.scoringProfile.domainKey) {
    case "software-development":
      domainRatingSignal =
        career.slug === "frontend-developer"
          ? uiRate * 0.7 + visualEmpathyRate * 0.3
          : career.slug === "backend-developer"
            ? infraRate * 0.55 + dataRate * 0.25 + 20
            : uiRate * 0.45 + infraRate * 0.35 + dataRate * 0.2;
      break;
    case "data-science-ai":
      domainRatingSignal = dataRate;
      break;
    case "cloud-devops":
    case "cybersecurity":
      domainRatingSignal = infraRate;
      break;
    case "ui-ux-design":
      domainRatingSignal = uiRate * 0.55 + visualEmpathyRate * 0.45;
      break;
    case "business-product-analysis":
      domainRatingSignal = dataRate * 0.5 + visualEmpathyRate * 0.5;
      break;
  }

  let priorityBonus = 0;
  if (priorities.has("technical_depth") && ["software-engineer", "backend-developer", "ai-ml-engineer"].includes(career.slug)) {
    priorityBonus += 12;
  }
  if (priorities.has("creative_expression") && ["ui-ux-designer", "frontend-developer"].includes(career.slug)) {
    priorityBonus += 14;
  }
  if (priorities.has("business_impact") && ["product-analyst", "data-analyst", "full-stack-developer"].includes(career.slug)) {
    priorityBonus += 14;
  }
  if (priorities.has("stability_reliability") && ["cybersecurity-analyst", "cloud-engineer", "devops-engineer"].includes(career.slug)) {
    priorityBonus += 14;
  }
  if (priorities.has("continuous_learning") && ["ai-ml-engineer", "data-scientist"].includes(career.slug)) {
    priorityBonus += 14;
  }

  return clampScore(activityOverlap * 0.52 + domainRatingSignal * 0.38 + priorityBonus);
}

function computeDomainPreferenceScore(
  career: CareerCatalogueItem,
  answers: Record<string, AnswerValue>,
  studentContext: StudentContextInput,
): number {
  const selectedDomains = new Set(getStringArray(answers, "int_domains"));
  let score = selectedDomains.has(career.scoringProfile.domainKey) ? 85 : 22;

  const savedDomains = (studentContext.preferences?.preferredDomains || []).map((d) =>
    d.toLowerCase(),
  );
  if (
    savedDomains.some(
      (d) =>
        d.includes(career.domain.toLowerCase()) ||
        career.domain.toLowerCase().includes(d) ||
        d.includes(career.scoringProfile.domainKey.replace(/-/g, " ")),
    )
  ) {
    score += 10;
  }

  const savedRoles = (studentContext.preferences?.preferredRoles || []).map((r) => r.toLowerCase());
  if (
    savedRoles.some(
      (r) =>
        career.title.toLowerCase().includes(r) ||
        r.includes(career.title.toLowerCase()) ||
        career.typicalRoles.some((tr) => tr.toLowerCase().includes(r)),
    )
  ) {
    score += 15;
  }

  return clampScore(score);
}

function computeWorkStyleAndProblemSolvingScore(
  career: CareerCatalogueItem,
  answers: Record<string, AnswerValue>,
): number {
  const workStyles = new Set(getStringArray(answers, "ws_style"));
  const psApproach = getString(answers, "ps_approach");
  const debugRate = normalizeRating(getRating(answers, "ps_rate_debugging"));
  const mathRate = normalizeRating(getRating(answers, "ps_rate_math_stats"));
  const visualRate = normalizeRating(getRating(answers, "ps_rate_visual_empathy"));
  const collabRate = normalizeRating(getRating(answers, "ws_collaboration"));

  const wsTags = career.scoringProfile.workStyleTags;
  const wsMatches = wsTags.filter((t) => workStyles.has(t)).length;
  const wsScore = wsTags.length > 0 ? (wsMatches / Math.min(wsTags.length, 2)) * 100 : 50;

  const psTags = career.scoringProfile.problemSolvingTags;
  const psApproachScore = psTags.includes(psApproach) ? 95 : 35;

  let traitSignal = 55;
  if (["backend-developer", "software-engineer", "devops-engineer", "cloud-engineer", "cybersecurity-analyst"].includes(career.slug)) {
    traitSignal = debugRate;
  } else if (["data-scientist", "ai-ml-engineer", "data-analyst"].includes(career.slug)) {
    traitSignal = mathRate * 0.75 + debugRate * 0.25;
  } else if (["ui-ux-designer", "frontend-developer"].includes(career.slug)) {
    traitSignal = visualRate * 0.75 + collabRate * 0.25;
  } else if (career.slug === "product-analyst") {
    traitSignal = collabRate * 0.55 + mathRate * 0.45;
  } else {
    traitSignal = debugRate * 0.5 + collabRate * 0.5;
  }

  return clampScore(wsScore * 0.4 + psApproachScore * 0.3 + traitSignal * 0.3);
}

function computeSkillReadiness(
  career: CareerCatalogueItem,
  existingSkills: string[],
  answers: Record<string, AnswerValue>,
): { score: number; highlights: SkillHighlights } {
  const existingSet = new Set(existingSkills.map((s) => s.toLowerCase()));
  const codingComfort = normalizeRating(getRating(answers, "sk_coding_comfort"));

  const matchedSkills = career.requiredSkills.filter((s) => existingSet.has(s.toLowerCase()));
  const skillsToDevelop = career.requiredSkills.filter((s) => !existingSet.has(s.toLowerCase()));
  const preferredMatched = career.preferredSkills.filter((s) => existingSet.has(s.toLowerCase()));

  const requiredRatio =
    career.requiredSkills.length > 0 ? matchedSkills.length / career.requiredSkills.length : 0;
  const preferredRatio =
    career.preferredSkills.length > 0 ? preferredMatched.length / career.preferredSkills.length : 0;

  // Give partial credit for coding comfort on engineering-heavy tracks
  const isCodingHeavy = !["ui-ux-designer", "product-analyst"].includes(career.slug);
  const comfortComponent = isCodingHeavy ? codingComfort * 0.2 : 15;

  const score = clampScore(requiredRatio * 68 + preferredRatio * 12 + comfortComponent);

  return {
    score,
    highlights: {
      matchedSkills,
      preferredMatched,
      skillsToDevelop,
    },
  };
}

function computeLearningFitScore(
  career: CareerCatalogueItem,
  answers: Record<string, AnswerValue>,
): number {
  const learningPrefs = new Set(getStringArray(answers, "lrn_style"));
  const tags = career.scoringProfile.learningTags;
  const matches = tags.filter((t) => learningPrefs.has(t)).length;
  return clampScore(45 + (matches / Math.max(1, tags.length)) * 55);
}

function buildDeterministicReasons(
  career: CareerCatalogueItem,
  interestScore: number,
  domainScore: number,
  workStyleScore: number,
  skillScore: number,
  highlights: SkillHighlights,
): string[] {
  const reasons: string[] = [];

  if (domainScore >= 80) {
    reasons.push(`Directly aligns with your interest in ${career.domain}.`);
  }
  if (interestScore >= 65) {
    reasons.push(
      `Strong interest compatibility (${interestScore}%) with the core day-to-day activities of a ${career.title}.`,
    );
  } else {
    reasons.push(
      `Moderate interest overlap (${interestScore}%) with ${career.domain} responsibilities.`,
    );
  }
  if (workStyleScore >= 65) {
    reasons.push(`Matches your preferred problem-solving approach and daily work style.`);
  }
  if (highlights.matchedSkills.length > 0) {
    reasons.push(
      `You already have a head start in ${highlights.matchedSkills.slice(0, 3).join(", ")} (current skill readiness: ${skillScore}%).`,
    );
  } else {
    reasons.push(
      `Current skill readiness is ${skillScore}% — recommended based on strong interest and fit; all core skills can be built step by step.`,
    );
  }

  return reasons;
}

export function runRecommendationEngine(
  answers: Record<string, AnswerValue>,
  studentContext: StudentContextInput = {},
  catalogue: readonly CareerCatalogueItem[] = CAREER_CATALOGUE,
): RecommendationEngineResult {
  const existingSkills = extractExistingSkills(answers);

  const scored: ScoredCareerRecommendation[] = catalogue.map((career) => {
    const interestScore = computeInterestScore(career, answers);
    const domainScore = computeDomainPreferenceScore(career, answers, studentContext);
    const workStyleScore = computeWorkStyleAndProblemSolvingScore(career, answers);
    const { score: skillReadinessScore, highlights } = computeSkillReadiness(
      career,
      existingSkills,
      answers,
    );
    const learningFitScore = computeLearningFitScore(career, answers);

    const weightedMatch =
      interestScore * SCORING_WEIGHTS.interest +
      domainScore * SCORING_WEIGHTS.domainPreference +
      workStyleScore * SCORING_WEIGHTS.workStyleAndProblemSolving +
      skillReadinessScore * SCORING_WEIGHTS.skillReadiness +
      learningFitScore * SCORING_WEIGHTS.learningFit;

    const matchScore = clampScore(weightedMatch);
    const reasons = buildDeterministicReasons(
      career,
      interestScore,
      domainScore,
      workStyleScore,
      skillReadinessScore,
      highlights,
    );

    const nextSteps = [
      highlights.skillsToDevelop.length > 0
        ? `Start building foundational depth in ${highlights.skillsToDevelop.slice(0, 2).join(" and ")}.`
        : `Deepen your existing skills with a portfolio-ready ${career.title} project.`,
      career.learningFocus[0] || `Explore core ${career.domain} fundamentals.`,
    ];

    return {
      slug: career.slug,
      title: career.title,
      domain: career.domain,
      matchScore,
      interestScore,
      skillReadinessScore,
      rank: 0,
      reasons,
      nextSteps,
      skillHighlights: highlights,
    };
  });

  scored.sort((a, b) => {
    if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    if (b.interestScore !== a.interestScore) return b.interestScore - a.interestScore;
    return a.slug.localeCompare(b.slug);
  });

  scored.forEach((item, index) => {
    item.rank = index + 1;
  });

  const topFive = scored.slice(0, 5);

  // Compute strongest interest dimensions for results summary
  const dimensions = [
    {
      label: "UI, Design & User Experience",
      score: clampScore(
        normalizeRating(getRating(answers, "int_rate_ui_product")) * 0.55 +
          normalizeRating(getRating(answers, "ps_rate_visual_empathy")) * 0.45,
      ),
    },
    {
      label: "Data, Analytics & AI",
      score: clampScore(
        normalizeRating(getRating(answers, "int_rate_data_ai")) * 0.6 +
          normalizeRating(getRating(answers, "ps_rate_math_stats")) * 0.4,
      ),
    },
    {
      label: "Systems, Cloud & Security",
      score: clampScore(
        normalizeRating(getRating(answers, "int_rate_infra_sec")) * 0.55 +
          normalizeRating(getRating(answers, "ps_rate_debugging")) * 0.45,
      ),
    },
    {
      label: "Collaboration & Product Thinking",
      score: clampScore(normalizeRating(getRating(answers, "ws_collaboration"))),
    },
  ].sort((a, b) => b.score - a.score);

  const selectedDomainKeys = getStringArray(answers, "int_domains");
  const preferredDomains = selectedDomainKeys.map((k) => DOMAIN_KEY_TO_LABEL[k] || k);

  const topTitles = topFive.slice(0, 3).map((c) => c.title);
  const defaultOverview =
    topFive.length > 0
      ? `Based on your interests, problem-solving style, and current background, your strongest career alignments are ${topTitles.join(", ")}. Match scores reflect alignment and do not guarantee specific job outcomes — use them to prioritize what to explore and learn next.`
      : "Complete the assessment to see personalized career recommendations.";

  const defaultStrengths: string[] = [];
  if (dimensions[0]) {
    defaultStrengths.push(`Strong affinity for ${dimensions[0].label} (${dimensions[0].score}/100).`);
  }
  if (existingSkills.length > 0) {
    defaultStrengths.push(`Existing hands-on foundation in ${existingSkills.slice(0, 4).join(", ")}.`);
  } else {
    defaultStrengths.push("Open mindset for building structured foundational skills from scratch.");
  }
  const learningStyleLabels = getStringArray(answers, "lrn_style");
  if (learningStyleLabels.length > 0) {
    defaultStrengths.push(`Clear learning preference: ${learningStyleLabels.join(", ").replace(/-/g, " ")}.`);
  }

  const comparisonNote =
    topFive.length >= 2
      ? `${topFive[0].title} (${topFive[0].matchScore}%) and ${topFive[1].title} (${topFive[1].matchScore}%) both fit your profile well, with ${topFive[0].title} leaning toward ${topFive[0].domain} and ${topFive[1].title} emphasizing ${topFive[1].domain}.`
      : "Explore the recommended roles to compare their daily responsibilities and required skills.";

  return {
    allRanked: scored,
    topFive,
    summaryData: {
      strongestDimensions: dimensions,
      existingSkills,
      preferredDomains,
      learningPreferences: learningStyleLabels,
      weeklyStudyCommitment: getString(answers, "lrn_weekly_hours") || "5_to_10",
      studyPace: getString(answers, "lrn_pace") || "steady",
      goalNote: getString(answers, "bg_goal_note"),
      aiEnhanced: false,
      aiOverview: defaultOverview,
      aiStrengths: defaultStrengths,
      careerComparisonNote: comparisonNote,
    },
  };
}
