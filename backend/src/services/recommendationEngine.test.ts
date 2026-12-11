import assert from "node:assert/strict";
import test from "node:test";
import {
  ASSESSMENT_QUESTIONS,
  QUESTION_BY_ID,
  validateAnswerForQuestion,
  type AnswerValue,
} from "../data/assessmentQuestionBank.js";
import { CAREER_CATALOGUE } from "../data/careerCatalogue.js";
import { runRecommendationEngine, SCORING_WEIGHTS } from "./recommendationEngine.js";

test("scoring weights sum to 1.0", () => {
  const sum = Object.values(SCORING_WEIGHTS).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - 1.0) < 1e-9, `Expected weights to sum to 1.0, got ${sum}`);
});

test("question bank contains 24 questions across 6 sections with unique IDs", () => {
  assert.equal(ASSESSMENT_QUESTIONS.length, 24);
  assert.equal(QUESTION_BY_ID.size, 24);
  const sectionIds = new Set(ASSESSMENT_QUESTIONS.map((q) => q.sectionId));
  assert.equal(sectionIds.size, 6);
});

test("answer validation rejects invalid options, out-of-range ratings, and excessive multi selections", () => {
  const domainQ = QUESTION_BY_ID.get("int_domains")!;
  assert.equal(validateAnswerForQuestion(domainQ, []).valid, false);
  assert.equal(
    validateAnswerForQuestion(domainQ, [
      "software-development",
      "data-science-ai",
      "cybersecurity",
      "cloud-devops",
    ]).valid,
    false,
  );
  assert.equal(validateAnswerForQuestion(domainQ, ["invalid-domain"]).valid, false);
  assert.equal(validateAnswerForQuestion(domainQ, ["software-development"]).valid, true);

  const ratingQ = QUESTION_BY_ID.get("int_rate_data_ai")!;
  assert.equal(validateAnswerForQuestion(ratingQ, 0).valid, false);
  assert.equal(validateAnswerForQuestion(ratingQ, 6).valid, false);
  assert.equal(validateAnswerForQuestion(ratingQ, 4.5).valid, false);
  assert.equal(validateAnswerForQuestion(ratingQ, 5).valid, true);
});

test("beginner with strong AI/Data interest and zero skills still ranks Data/AI careers at the top", () => {
  const answers: Record<string, AnswerValue> = {
    bg_stage: "first_second_year",
    bg_exposure: "exploring",
    int_domains: ["data-science-ai"],
    int_activities: ["data-insights", "ai-models"],
    int_rate_ui_product: 2,
    int_rate_data_ai: 5,
    int_rate_infra_sec: 2,
    sk_programming: ["none"],
    sk_data_ai: ["none"],
    sk_cloud_sec: ["none"],
    sk_design_product: ["none"],
    sk_coding_comfort: 1,
    ps_approach: "data-driven",
    ps_rate_debugging: 3,
    ps_rate_math_stats: 5,
    ps_rate_visual_empathy: 2,
    ws_style: ["analytical"],
    ws_work_mode: "REMOTE",
    ws_collaboration: 3,
    ws_priorities: ["continuous_learning"],
    lrn_style: ["structured-courses", "hands-on"],
    lrn_weekly_hours: "10_to_20",
    lrn_pace: "steady",
  };

  const result = runRecommendationEngine(answers);
  assert.equal(result.allRanked.length, CAREER_CATALOGUE.length);
  assert.equal(result.topFive.length, 5);

  const top3Slugs = result.topFive.slice(0, 3).map((r) => r.slug);
  assert.ok(
    top3Slugs.includes("data-scientist") && top3Slugs.includes("ai-ml-engineer"),
    `Expected Data Scientist and AI/ML Engineer in top 3, got ${top3Slugs.join(", ")}`,
  );

  // Scores normalized to 0..100 and strictly sorted
  for (let i = 0; i < result.allRanked.length; i++) {
    const r = result.allRanked[i];
    assert.ok(r.matchScore >= 0 && r.matchScore <= 100);
    assert.ok(r.interestScore >= 0 && r.interestScore <= 100);
    assert.ok(r.skillReadinessScore >= 0 && r.skillReadinessScore <= 100);
    assert.equal(r.rank, i + 1);
    if (i > 0) {
      assert.ok(result.allRanked[i - 1].matchScore >= r.matchScore);
    }
  }

  // Interest compatibility is clearly higher than current skill readiness for a beginner
  assert.ok(result.topFive[0].interestScore > result.topFive[0].skillReadinessScore);
});

test("UI/UX profile ranks UI/UX Designer #1", () => {
  const answers: Record<string, AnswerValue> = {
    bg_stage: "third_final_year",
    bg_exposure: "personal_projects",
    int_domains: ["ui-ux-design"],
    int_activities: ["visual-interfaces", "building-apps"],
    int_rate_ui_product: 5,
    int_rate_data_ai: 1,
    int_rate_infra_sec: 1,
    sk_programming: ["HTML & CSS"],
    sk_data_ai: ["none"],
    sk_cloud_sec: ["none"],
    sk_design_product: ["UI Design Basics", "UX Research", "Wireframing & Prototyping", "Accessibility"],
    sk_coding_comfort: 2,
    ps_approach: "user-centered",
    ps_rate_debugging: 2,
    ps_rate_math_stats: 1,
    ps_rate_visual_empathy: 5,
    ws_style: ["creative", "communicative"],
    ws_work_mode: "HYBRID",
    ws_collaboration: 5,
    ws_priorities: ["creative_expression"],
    lrn_style: ["visual-learning", "project-based"],
    lrn_weekly_hours: "5_to_10",
    lrn_pace: "steady",
  };

  const result = runRecommendationEngine(answers);
  assert.equal(result.topFive[0].slug, "ui-ux-designer");
  assert.equal(result.topFive[0].skillHighlights.skillsToDevelop.length, 0);
});
