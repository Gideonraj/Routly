import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Compass,
  Loader2,
  RotateCcw,
  Sparkles,
  Target,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  fetchRecommendations,
  type AssessmentSummaryData,
  type CareerRecommendationDto,
} from "@/lib/assessmentApi";

const WEEKLY_HOURS_LABEL: Record<string, string> = {
  under_5: "Under 5 hours / week",
  "5_to_10": "5–10 hours / week",
  "10_to_20": "10–20 hours / week",
  over_20: "20+ hours / week",
};

const AssessmentResults = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasAssessment, setHasAssessment] = useState(false);
  const [completedAt, setCompletedAt] = useState<string | null>(null);
  const [summary, setSummary] = useState<AssessmentSummaryData | null>(null);
  const [topRecommendations, setTopRecommendations] = useState<CareerRecommendationDto[]>([]);

  const loadResults = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRecommendations();
      setHasAssessment(data.hasAssessment);
      setCompletedAt(data.attempt?.completedAt || null);
      setSummary(data.attempt?.summaryData || null);
      setTopRecommendations(data.topRecommendations || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load your assessment results.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadResults();
  }, []);

  return (
    <DashboardLayout pageTitle="Assessment Results" breadcrumbSection="Main">
      <div className="mx-auto max-w-5xl">
        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading your personalized career results...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-3 font-medium text-slate-900">{error}</p>
            <Button
              type="button"
              onClick={() => void loadResults()}
              className="mt-4 bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              Retry
            </Button>
          </div>
        ) : !hasAssessment || topRecommendations.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <Compass className="mx-auto h-10 w-10 text-brand-primary" />
            <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
              No Completed Assessment Yet
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Complete the Routly Career Assessment to discover your top career matches, interest
              dimensions, and priority skills to develop.
            </p>
            <Button
              type="button"
              onClick={() => navigate("/assessment")}
              className="mt-6 bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              Start Career Assessment
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="space-y-8">
            {/* Header Summary */}
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Assessment Completed
                  </span>
                  {summary?.aiEnhanced && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800">
                      <Sparkles className="h-3 w-3" />
                      AI-Enhanced Explanations
                    </span>
                  )}
                </div>
                <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
                  Your Career Intelligence Report
                </h1>
                {completedAt && (
                  <p className="mt-1 text-xs text-slate-500">
                    Completed on {new Date(completedAt).toLocaleDateString()} • Match percentages
                    indicate profile alignment and do not guarantee specific employment outcomes.
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/careers")}
                  className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                >
                  Explore All Careers
                </Button>
                <Button
                  type="button"
                  onClick={() => navigate("/assessment")}
                  className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                >
                  <RotateCcw className="mr-1.5 h-4 w-4" />
                  Retake Assessment
                </Button>
              </div>
            </div>

            {/* Overview + Dimensions + Profile Snapshot */}
            {summary && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                  <h2 className="text-base font-semibold text-slate-900">Executive Summary</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-700">{summary.aiOverview}</p>

                  {summary.aiStrengths.length > 0 && (
                    <div className="mt-5">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Key Strengths
                      </h3>
                      <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                        {summary.aiStrengths.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {summary.careerComparisonNote && (
                    <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                      <span className="font-semibold text-slate-900">Comparing Your Top Paths: </span>
                      {summary.careerComparisonNote}
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-semibold text-slate-900">
                      Strongest Interest Dimensions
                    </h2>
                    <div className="mt-4 space-y-3.5">
                      {summary.strongestDimensions.map((dim) => (
                        <div key={dim.label}>
                          <div className="flex justify-between text-xs font-medium">
                            <span className="text-slate-700">{dim.label}</span>
                            <span className="text-slate-900">{dim.score}%</span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-brand-primary"
                              style={{ width: `${dim.score}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="text-base font-semibold text-slate-900">Study & Skill Snapshot</h2>
                    <dl className="mt-3 space-y-2.5 text-xs">
                      <div>
                        <dt className="text-slate-500">Weekly Availability</dt>
                        <dd className="font-medium text-slate-900">
                          {WEEKLY_HOURS_LABEL[summary.weeklyStudyCommitment] || summary.weeklyStudyCommitment}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Preferred Pace</dt>
                        <dd className="font-medium capitalize text-slate-900">{summary.studyPace}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Existing Skills ({summary.existingSkills.length})</dt>
                        <dd className="mt-1 flex flex-wrap gap-1">
                          {summary.existingSkills.length > 0 ? (
                            summary.existingSkills.slice(0, 8).map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-slate-500">Starting from fundamentals</span>
                          )}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </div>
            )}

            {/* Top 5 Ranked Career Matches */}
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                  <Award className="h-5 w-5 text-brand-primary" />
                  Top 5 Recommended Careers
                </h2>
                <span className="text-xs text-slate-500">
                  Ranked by deterministic profile compatibility
                </span>
              </div>

              <div className="space-y-4">
                {topRecommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-300"
                  >
                    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded-md bg-slate-900 px-2 text-xs font-semibold text-white">
                            #{rec.rank}
                          </span>
                          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                            {rec.careerPath.domain}
                          </span>
                        </div>
                        <h3 className="mt-2 text-xl font-bold text-slate-900">
                          {rec.careerPath.title}
                        </h3>
                        <p className="mt-1 max-w-2xl text-sm text-slate-600">
                          {rec.careerPath.description}
                        </p>
                      </div>

                      <div className="flex flex-shrink-0 items-center gap-3">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-center">
                          <div className="text-2xl font-bold text-brand-primary">{rec.matchScore}%</div>
                          <div className="text-[11px] font-medium text-slate-500">Overall Match</div>
                        </div>
                        <div className="space-y-1 text-xs text-slate-600">
                          <div>
                            Interest Fit:{" "}
                            <span className="font-semibold text-slate-900">{rec.interestScore}%</span>
                          </div>
                          <div>
                            Skill Readiness:{" "}
                            <span className="font-semibold text-slate-900">
                              {rec.skillReadinessScore}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Reasons */}
                    {rec.reasons?.bullets?.length > 0 && (
                      <div className="mt-5 border-t border-slate-100 pt-4">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Why This Career Matches
                        </h4>
                        <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
                          {rec.reasons.bullets.slice(0, 3).map((reason, idx) => (
                            <li key={idx} className="flex items-start gap-2">
                              <Target className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-brand-primary" />
                              <span>{reason}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Skill Highlights: Existing Strengths vs Skills to Develop */}
                    <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                          Existing Strengths
                        </h4>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {rec.skillHighlights?.matchedSkills?.length > 0 ? (
                            rec.skillHighlights.matchedSkills.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-slate-500">
                              Fresh start — strong interest fit even before learning technical tools
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                          Skills to Develop Next
                        </h4>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {rec.skillHighlights?.skillsToDevelop?.length > 0 ? (
                            rec.skillHighlights.skillsToDevelop.map((skill) => (
                              <span
                                key={skill}
                                className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-900"
                              >
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-emerald-700">
                              All core required skills matched — focus on portfolio depth
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>
                          Next step: {rec.reasons?.nextSteps?.[0] || rec.careerPath.learningFocus[0]}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/careers?slug=${encodeURIComponent(rec.careerPath.slug)}`)}
                        className="border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                      >
                        View Career Details
                        <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default AssessmentResults;
