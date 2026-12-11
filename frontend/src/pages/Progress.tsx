import { useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Flame,
  Loader2,
  RefreshCw,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { fetchProgressAnalytics, type ProgressAnalyticsDto } from "@/lib/phase5Api";

const Progress = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ProgressAnalyticsDto | null>(null);

  const loadAnalytics = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchProgressAnalytics();
      setData(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load learning analytics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAnalytics();
  }, []);

  const hasWeeklyData =
    data?.studyConsistency.weeklyActivity.some(
      (d) => d.plannedHours > 0 || d.completedHours > 0,
    ) ?? false;

  return (
    <DashboardLayout pageTitle="Progress Analytics" breadcrumbSection="Learning">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              <BarChart3 className="h-3.5 w-3.5 text-brand-primary" />
              Learning Analytics
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              Your Learning & Career Progress
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Real metrics computed exclusively from your saved assessments, milestones, and
              completed study sessions.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadAnalytics()}
            className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading analytics...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-3 font-medium text-slate-900">{error}</p>
            <Button
              type="button"
              onClick={() => void loadAnalytics()}
              className="mt-4 bg-brand-primary text-brand-text"
            >
              Retry
            </Button>
          </div>
        ) : data ? (
          <div className="space-y-6">
            {/* A. Learning Overview */}
            <section className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-xs text-slate-500">Completed Milestones</div>
                <div className="mt-1 text-2xl font-bold text-emerald-700">
                  {data.learningOverview.completedMilestones}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-xs text-slate-500">Pending Milestones</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {data.learningOverview.pendingMilestones}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-xs text-slate-500">Completed Sessions</div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {data.learningOverview.completedStudySessions}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="text-xs text-slate-500">Weekly Planned vs Done</div>
                <div className="mt-1 text-xl font-bold text-brand-primary">
                  {data.learningOverview.completedWeeklyHours}h / {data.learningOverview.plannedWeeklyHours}h
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-1 text-xs text-slate-500">
                  <Flame className="h-3.5 w-3.5 text-amber-600" />
                  Real Activity Streak
                </div>
                <div className="mt-1 text-2xl font-bold text-slate-900">
                  {data.studyConsistency.streakDays}d
                </div>
              </div>
            </section>

            {/* Weekly Study Hours Chart + Career Readiness */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-slate-900">
                    Weekly Study Hours (Planned vs. Completed)
                  </h2>
                  <span className="text-xs text-slate-500">
                    {data.studyConsistency.completionPercent}% weekly completion
                  </span>
                </div>

                {hasWeeklyData ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.studyConsistency.weeklyActivity}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                        <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#475569" }} />
                        <YAxis tick={{ fontSize: 12, fill: "#475569" }} unit="h" />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="plannedHours" name="Planned (h)" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="completedHours" name="Completed (h)" fill="#3b6e8c" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-slate-200 text-sm text-slate-500">
                    Generate a weekly schedule in Study Planner to track planned vs. completed hours.
                  </div>
                )}
              </section>

              {/* E. Career Readiness (Distinct metrics — never artificially combined) */}
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">Career Readiness Metrics</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Shown separately so interest fit and technical skill readiness stay transparent.
                </p>

                {data.careerReadiness.topCareerTitle ? (
                  <div className="mt-4 space-y-4">
                    <div className="text-sm font-bold text-slate-900">
                      {data.careerReadiness.topCareerTitle}
                    </div>
                    {[
                      { label: "Interest Compatibility", value: data.careerReadiness.interestCompatibility },
                      { label: "Assessment Skill Readiness", value: data.careerReadiness.skillReadiness },
                      { label: "Current Skill Coverage", value: data.careerReadiness.skillCoverage },
                    ].map((metric) => (
                      <div key={metric.label}>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-600">{metric.label}</span>
                          <span className="font-semibold text-slate-900">
                            {metric.value !== null ? `${metric.value}%` : "N/A"}
                          </span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-primary"
                            style={{ width: `${metric.value ?? 0}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">
                    Complete your career assessment to see your readiness metrics.
                  </p>
                )}
              </section>
            </div>

            {/* Skill Development + Roadmap History */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">Skill Development</h2>
                {data.skillDevelopment ? (
                  <div className="mt-4 space-y-4">
                    <div className="grid grid-cols-3 gap-3 text-center text-xs">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <div className="text-lg font-bold text-emerald-700">
                          {data.skillDevelopment.existingCount}
                        </div>
                        <div className="text-slate-500">Existing</div>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <div className="text-lg font-bold text-sky-700">
                          {data.skillDevelopment.improveCount}
                        </div>
                        <div className="text-slate-500">Improving</div>
                      </div>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                        <div className="text-lg font-bold text-amber-700">
                          {data.skillDevelopment.missingCount}
                        </div>
                        <div className="text-slate-500">Missing</div>
                      </div>
                    </div>

                    {data.skillDevelopment.snapshots.length > 0 && (
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Saved Skill Snapshots
                        </h3>
                        <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
                          {data.skillDevelopment.snapshots.map((snap, i) => (
                            <div key={i} className="flex justify-between px-3 py-2">
                              <span className="font-medium text-slate-800">{snap.careerTitle}</span>
                              <span className="font-semibold text-brand-primary">
                                {snap.coveragePercent}% coverage
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">No skill snapshots recorded yet.</p>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">Roadmap Progress & History</h2>
                {data.roadmapProgress.historicalRoadmaps.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {data.roadmapProgress.historicalRoadmaps.map((rm) => (
                      <div key={rm.id} className="rounded-lg border border-slate-200 p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">{rm.title}</span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                            {rm.status === "COMPLETED" && (
                              <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                            )}
                            {rm.status}
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-primary"
                            style={{ width: `${rm.progressPercent}%` }}
                          />
                        </div>
                        <div className="mt-1 text-right text-[11px] font-medium text-slate-500">
                          {rm.progressPercent}% complete
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">No learning roadmaps created yet.</p>
                )}
              </section>
            </div>
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
};

export default Progress;
