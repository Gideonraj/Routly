import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Info,
  Loader2,
  Map,
  RefreshCw,
  Target,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  fetchSkillGapByCareer,
  fetchSkillGaps,
  refreshSkillGap,
  type CareerSkillGapAnalysis,
  type SkillBreakdownItem,
} from "@/lib/phase4Api";

const statusBadgeStyle: Record<SkillBreakdownItem["status"], string> = {
  existing: "border-emerald-200 bg-emerald-50 text-emerald-800",
  improve: "border-sky-200 bg-sky-50 text-sky-800",
  missing: "border-amber-200 bg-amber-50 text-amber-900",
  additional: "border-slate-200 bg-slate-50 text-slate-700",
};

const statusLabel: Record<SkillBreakdownItem["status"], string> = {
  existing: "Strong",
  improve: "Improve",
  missing: "Missing",
  additional: "Preferred",
};

const priorityStyle: Record<SkillBreakdownItem["priority"], string> = {
  high: "text-red-700 bg-red-50 border-red-200",
  medium: "text-amber-800 bg-amber-50 border-amber-200",
  low: "text-slate-600 bg-slate-50 border-slate-200",
};

const SkillGap = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasAssessment, setHasAssessment] = useState(false);
  const [analyses, setAnalyses] = useState<CareerSkillGapAnalysis[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>("");
  const [activeAnalysis, setActiveAnalysis] = useState<CareerSkillGapAnalysis | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSkillGaps();
      setHasAssessment(data.hasAssessment);
      setAnalyses(data.analyses);

      const paramSlug = searchParams.get("career");
      if (paramSlug) {
        const match = data.analyses.find((a) => a.careerSlug === paramSlug);
        if (match) {
          setSelectedSlug(match.careerSlug);
          setActiveAnalysis(match);
        } else {
          const single = await fetchSkillGapByCareer(paramSlug);
          setSelectedSlug(single.analysis.careerSlug);
          setActiveAnalysis(single.analysis);
        }
      } else if (data.analyses.length > 0) {
        setSelectedSlug(data.analyses[0].careerSlug);
        setActiveAnalysis(data.analyses[0]);
      } else {
        setActiveAnalysis(null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load skill gap analysis.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCareer = (slug: string) => {
    setSelectedSlug(slug);
    const found = analyses.find((a) => a.careerSlug === slug) || null;
    setActiveAnalysis(found);
    setSearchParams({ career: slug }, { replace: true });
  };

  const handleRefresh = async () => {
    if (!selectedSlug || refreshing) return;
    setRefreshing(true);
    setError(null);
    try {
      const data = await refreshSkillGap(selectedSlug);
      setActiveAnalysis(data.analysis);
      setAnalyses((prev) =>
        prev.map((a) => (a.careerSlug === data.analysis.careerSlug ? data.analysis : a)),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to refresh skill gap.");
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Skill Gap Analysis" breadcrumbSection="Main">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              <Target className="h-3.5 w-3.5 text-brand-primary" />
              Skill Gap Analyzer
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              Analyze Your Career Skill Gaps
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Compare your self-reported skills and completed Routly milestones against target career
              requirements.
            </p>
          </div>

          {activeAnalysis && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={refreshing}
                onClick={() => void handleRefresh()}
                className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                <RefreshCw className={`mr-1.5 h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                Refresh Analysis
              </Button>
              <Button
                type="button"
                onClick={() =>
                  navigate(`/roadmap?career=${encodeURIComponent(activeAnalysis.careerSlug)}`)
                }
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                <Map className="mr-1.5 h-4 w-4" />
                Generate Learning Roadmap
              </Button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Calculating your skill coverage...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-3 font-medium text-slate-900">{error}</p>
            <Button
              type="button"
              onClick={() => void loadAll()}
              className="mt-4 bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              Retry
            </Button>
          </div>
        ) : !hasAssessment && !activeAnalysis ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <ClipboardCheck className="mx-auto h-10 w-10 text-brand-primary" />
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Complete Your Career Assessment First
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Take the 24-question assessment so Routly can identify your top recommended careers
              and analyze your skill gaps accurately.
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
          <div className="space-y-6">
            {/* Top-5 Career Selector */}
            {analyses.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Your Top Recommended Careers
                </div>
                <div className="flex flex-wrap gap-2">
                  {analyses.map((item) => {
                    const isSelected = item.careerSlug === selectedSlug;
                    return (
                      <button
                        key={item.careerSlug}
                        type="button"
                        onClick={() => handleSelectCareer(item.careerSlug)}
                        className={`rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition ${
                          isSelected
                            ? "border-indigo-600 bg-brand-primary text-brand-text shadow-sm"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span className="font-semibold">{item.careerTitle}</span>
                        <span className={`ml-2 ${isSelected ? "text-sky-100" : "text-slate-500"}`}>
                          {item.coveragePercent}% coverage
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeAnalysis && (
              <>
                {/* Coverage Summary */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-medium text-slate-500">
                          {activeAnalysis.domain}
                        </div>
                        <h2 className="mt-0.5 text-xl font-bold text-slate-900">
                          {activeAnalysis.careerTitle}
                        </h2>
                      </div>
                      <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold capitalize text-slate-700">
                        {activeAnalysis.learningPriority} track
                      </span>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-600">Overall Skill Coverage</span>
                        <span className="font-bold text-brand-primary">
                          {activeAnalysis.coveragePercent}% ({activeAnalysis.gapPercent}% gap)
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-brand-primary transition-all duration-300"
                          style={{ width: `${activeAnalysis.coveragePercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">Existing & Improving</div>
                    <div className="mt-2 text-2xl font-bold text-emerald-700">
                      {activeAnalysis.existingSkills.length}{" "}
                      <span className="text-sm font-medium text-slate-500">strong</span>
                    </div>
                    <div className="mt-1 text-xs text-sky-700">
                      {activeAnalysis.skillsToImprove.length} to improve
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="text-xs font-medium text-slate-500">Missing Required</div>
                    <div className="mt-2 text-2xl font-bold text-amber-700">
                      {activeAnalysis.missingSkills.length}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      High-priority learning targets
                    </div>
                  </div>
                </div>

                {/* Disclaimer */}
                <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
                  <Info className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-primary" />
                  <span>{activeAnalysis.disclaimer}</span>
                </div>

                {/* Categorized Pills */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4" />
                      Existing Skills ({activeAnalysis.existingSkills.length})
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeAnalysis.existingSkills.length > 0 ? (
                        activeAnalysis.existingSkills.map((s) => (
                          <span
                            key={s.skill}
                            className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                          >
                            {s.skill} ({s.currentLevel})
                          </span>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">
                          No required skills are at target level yet — your roadmap will build them
                          step by step.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-sky-800">
                      Skills to Improve ({activeAnalysis.skillsToImprove.length})
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeAnalysis.skillsToImprove.length > 0 ? (
                        activeAnalysis.skillsToImprove.map((s) => (
                          <span
                            key={s.skill}
                            className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800"
                          >
                            {s.skill} ({s.currentLevel} → {s.targetLevel})
                          </span>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">No partial skills currently flagged.</p>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-amber-900">
                      Missing Required Skills ({activeAnalysis.missingSkills.length})
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {activeAnalysis.missingSkills.length > 0 ? (
                        activeAnalysis.missingSkills.map((s) => (
                          <span
                            key={s.skill}
                            className="rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900"
                          >
                            {s.skill}
                          </span>
                        ))
                      ) : (
                        <p className="text-xs text-emerald-700">
                          All required skills have initial coverage!
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Detailed Breakdown Table */}
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                  <div className="border-b border-slate-200 px-5 py-4">
                    <h3 className="text-base font-semibold text-slate-900">
                      Career-Specific Skill Breakdown
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-3 font-semibold">Skill</th>
                          <th className="px-5 py-3 font-semibold">Type</th>
                          <th className="px-5 py-3 font-semibold">Estimated Level</th>
                          <th className="px-5 py-3 font-semibold">Target Level</th>
                          <th className="px-5 py-3 font-semibold">Status</th>
                          <th className="px-5 py-3 font-semibold">Priority</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeAnalysis.allSkills.map((item) => (
                          <tr key={`${item.skill}-${item.isRequired}`} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3 font-medium text-slate-900">{item.skill}</td>
                            <td className="px-5 py-3 text-xs text-slate-600">
                              {item.isRequired ? "Required" : "Preferred"}
                            </td>
                            <td className="px-5 py-3 text-xs text-slate-700">
                              {item.currentLevel}
                            </td>
                            <td className="px-5 py-3 text-xs text-slate-700">
                              {item.targetLevel}
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusBadgeStyle[item.status]}`}
                              >
                                {statusLabel[item.status]}
                              </span>
                            </td>
                            <td className="px-5 py-3">
                              <span
                                className={`inline-flex rounded-md border px-2 py-0.5 text-xs font-medium capitalize ${priorityStyle[item.priority]}`}
                              >
                                {item.priority}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default SkillGap;
