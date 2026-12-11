import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Compass,
  Map,
} from "lucide-react";

import { CareerRecommendationCard } from "@/components/dashboard/CareerRecommendationCard";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { LoadingSkeleton } from "@/components/dashboard/LoadingSkeleton";
import { ProgressCard } from "@/components/dashboard/ProgressCard";
import { StatCard } from "@/components/dashboard/StatCard";
import { UpcomingTasks } from "@/components/dashboard/UpcomingTasks";
import {
  WeeklyActivityChart,
  type WeeklyActivityPoint,
} from "@/components/dashboard/WeeklyActivityChart";
import { WelcomeSection } from "@/components/dashboard/WelcomeSection";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { fetchCareers, type EnrichedCareerDto } from "@/lib/assessmentApi";
import {
  fetchDashboard,
  updateStudyTaskStatus,
  type DashboardDto,
  type StudyTaskStatus,
} from "@/lib/phase4Api";
import { fetchProgressAnalytics, type ProgressAnalyticsDto } from "@/lib/phase5Api";

const Dashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [dashboard, setDashboard] = useState<DashboardDto | null>(null);
  const [progressAnalytics, setProgressAnalytics] = useState<ProgressAnalyticsDto | null>(null);
  const [careers, setCareers] = useState<EnrichedCareerDto[]>([]);
  const [hasPersonalizedScores, setHasPersonalizedScores] = useState(false);

  const loadAllData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const [dashboardRes, progressRes, careersRes] = await Promise.allSettled([
        fetchDashboard(),
        fetchProgressAnalytics(),
        fetchCareers(),
      ]);

      if (dashboardRes.status === "rejected") {
        const err = dashboardRes.reason;
        throw err instanceof ApiError ? err : new Error("Unable to load your dashboard.");
      }

      setDashboard(dashboardRes.value);

      if (progressRes.status === "fulfilled") {
        setProgressAnalytics(progressRes.value);
      }

      if (careersRes.status === "fulfilled") {
        setCareers(careersRes.value.careers);
        setHasPersonalizedScores(careersRes.value.hasPersonalizedScores);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load your dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAllData(false);
  }, [loadAllData]);

  const topRecommendedCareers = useMemo(() => {
    if (careers.length === 0) return [];
    const sorted = [...careers].sort((a, b) => {
      const rankA = a.recommendation?.rank ?? Number.MAX_SAFE_INTEGER;
      const rankB = b.recommendation?.rank ?? Number.MAX_SAFE_INTEGER;
      return rankA - rankB;
    });
    return sorted.slice(0, 3);
  }, [careers]);

  const weeklyActivity: WeeklyActivityPoint[] = useMemo(() => {
    return progressAnalytics?.studyConsistency.weeklyActivity ?? [];
  }, [progressAnalytics]);

  const handleContinueLearning = () => {
    if (dashboard?.learningRoadmap?.nextMilestone) {
      navigate(
        `/roadmap/${dashboard.learningRoadmap.id}/module/${dashboard.learningRoadmap.nextMilestone.id}`,
      );
      return;
    }
    if (dashboard?.learningRoadmap) {
      navigate("/roadmap");
      return;
    }
    if (dashboard?.careerIntelligence.hasAssessment) {
      navigate("/roadmap");
      return;
    }
    navigate("/assessment");
  };

  const handleToggleTaskStatus = async (taskId: string, nextStatus: StudyTaskStatus) => {
    await updateStudyTaskStatus(taskId, nextStatus);
    await loadAllData(true);
  };

  const handleExploreCareer = (career: EnrichedCareerDto) => {
    navigate(`/careers?search=${encodeURIComponent(career.title)}`);
  };

  // Derive KPI card values strictly from real backend data
  const readinessCard = useMemo(() => {
    const top = dashboard?.careerIntelligence.topCareer;
    if (!top) {
      return {
        value: "—",
        supportingLabel: "Complete assessment to calculate",
        progressPercent: null,
        badgeText: "Not assessed",
        onClick: () => navigate("/assessment"),
      };
    }
    return {
      value: `${top.skillReadinessScore}%`,
      supportingLabel: `${top.title} • ${top.matchScore}% match`,
      progressPercent: top.skillReadinessScore,
      badgeText: "Top match",
      onClick: () => navigate("/assessment/results"),
    };
  }, [dashboard, navigate]);

  const skillsCard = useMemo(() => {
    const sd = dashboard?.skillDevelopment;
    if (!sd) {
      return {
        value: "—",
        supportingLabel: "Select a career to analyze skills",
        progressPercent: null,
        badgeText: undefined,
        onClick: () => navigate("/skill-gap"),
      };
    }
    const totalTracked = sd.existingCount + sd.improveCount + sd.missingCount;
    return {
      value: `${sd.existingCount}/${totalTracked}`,
      supportingLabel: `${sd.coveragePercent}% coverage for ${sd.careerTitle}`,
      progressPercent: sd.coveragePercent,
      badgeText: sd.missingCount > 0 ? `${sd.missingCount} to learn` : "Complete",
      onClick: () => navigate("/skill-gap"),
    };
  }, [dashboard, navigate]);

  const learningHoursCard = useMemo(() => {
    const sp = dashboard?.studyPlanner;
    if (!sp) {
      return {
        value: "0.0h",
        supportingLabel: "No weekly plan scheduled yet",
        progressPercent: 0,
        badgeText: undefined,
        onClick: () => navigate("/study-planner"),
      };
    }
    const completedHrs = sp.weeklyCompletedMinutes / 60;
    const plannedHrs = sp.weeklyPlannedMinutes / 60;
    const pct =
      sp.weeklyPlannedMinutes > 0
        ? Math.round((sp.weeklyCompletedMinutes / sp.weeklyPlannedMinutes) * 100)
        : 0;
    return {
      value: `${completedHrs.toFixed(1)}h`,
      supportingLabel: `of ${plannedHrs.toFixed(1)}h planned this week`,
      progressPercent: pct,
      badgeText: `${pct}%`,
      onClick: () => navigate("/study-planner"),
    };
  }, [dashboard, navigate]);

  const roadmapCard = useMemo(() => {
    const rm = dashboard?.learningRoadmap;
    if (!rm) {
      return {
        value: "0%",
        supportingLabel: "Generate a roadmap to get started",
        progressPercent: 0,
        badgeText: undefined,
        onClick: () => navigate("/roadmap"),
      };
    }
    return {
      value: `${rm.progress.progressPercent}%`,
      supportingLabel: `${rm.progress.completedMilestones} of ${rm.progress.totalMilestones} milestones completed`,
      progressPercent: rm.progress.progressPercent,
      badgeText: rm.currentPhase,
      onClick: () => navigate("/roadmap"),
    };
  }, [dashboard, navigate]);

  const weeklyCompletedHours = dashboard?.studyPlanner
    ? dashboard.studyPlanner.weeklyCompletedMinutes / 60
    : (progressAnalytics?.learningOverview.completedWeeklyHours ?? 0);

  const weeklyPlannedHours = dashboard?.studyPlanner
    ? dashboard.studyPlanner.weeklyPlannedMinutes / 60
    : (progressAnalytics?.learningOverview.plannedWeeklyHours ?? 0);

  return (
    <DashboardLayout pageTitle="Dashboard" breadcrumbSection="Workspace">
      {loading ? (
        <LoadingSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-red-200/80 bg-white p-10 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <AlertCircle className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            Unable to load your dashboard
          </h2>
          <p className="mt-1 text-sm text-slate-500">{error}</p>
          <Button
            type="button"
            onClick={() => void loadAllData(false)}
            className="mt-5 rounded-xl bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
          >
            Try Again
          </Button>
        </div>
      ) : dashboard ? (
        <div className="space-y-6">
          {/* Welcome Banner */}
          <WelcomeSection
            userName={dashboard.student.name || user?.name || "Student"}
            selectedCareer={dashboard.student.selectedCareer}
            ctaLabel="Continue Learning"
            onContinueLearning={handleContinueLearning}
            onRefresh={() => void loadAllData(true)}
            isRefreshing={refreshing}
          />

          {/* Career Readiness Overview — 4 KPI Stat Cards */}
          <section aria-label="Career readiness overview">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="Career Readiness Score"
                value={readinessCard.value}
                supportingLabel={readinessCard.supportingLabel}
                icon={Award}
                accent="indigo"
                progressPercent={readinessCard.progressPercent}
                badgeText={readinessCard.badgeText}
                onClick={readinessCard.onClick}
              />
              <StatCard
                title="Skills Completed"
                value={skillsCard.value}
                supportingLabel={skillsCard.supportingLabel}
                icon={CheckCircle2}
                accent="emerald"
                progressPercent={skillsCard.progressPercent}
                badgeText={skillsCard.badgeText}
                onClick={skillsCard.onClick}
              />
              <StatCard
                title="Learning Hours"
                value={learningHoursCard.value}
                supportingLabel={learningHoursCard.supportingLabel}
                icon={Clock}
                accent="blue"
                progressPercent={learningHoursCard.progressPercent}
                badgeText={learningHoursCard.badgeText}
                onClick={learningHoursCard.onClick}
              />
              <StatCard
                title="Roadmap Progress"
                value={roadmapCard.value}
                supportingLabel={roadmapCard.supportingLabel}
                icon={Map}
                accent="slate"
                progressPercent={roadmapCard.progressPercent}
                badgeText={roadmapCard.badgeText}
                onClick={roadmapCard.onClick}
              />
            </div>
          </section>

          {/* Learning Progress & Weekly Learning Activity */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-5">
              <ProgressCard
                roadmap={dashboard.learningRoadmap}
                onContinue={() => navigate("/roadmap")}
              />
            </div>
            <div className="xl:col-span-7">
              <WeeklyActivityChart
                weeklyActivity={weeklyActivity}
                completedHoursTotal={weeklyCompletedHours}
                plannedHoursTotal={weeklyPlannedHours}
                streakDays={dashboard.progressOverview.streakDays}
                onOpenPlanner={() => navigate("/study-planner")}
              />
            </div>
          </div>

          {/* Career Recommendations & Upcoming Tasks */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm xl:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Career Recommendations
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {hasPersonalizedScores
                      ? "Top career paths matched to your assessment profile"
                      : "Curated technology careers — take the assessment to unlock match scores"}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    navigate(hasPersonalizedScores ? "/assessment/results" : "/careers")
                  }
                  className="h-8 rounded-lg px-2.5 text-xs font-medium text-brand-primary hover:bg-brand-light hover:text-brand-text"
                >
                  {hasPersonalizedScores ? "View all matches" : "Explore all"}
                  <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </div>

              {topRecommendedCareers.length > 0 ? (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                  {topRecommendedCareers.map((career) => (
                    <CareerRecommendationCard
                      key={career.id}
                      career={career}
                      onExplore={handleExploreCareer}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Compass}
                  title="No career recommendations yet"
                  description="Complete the career assessment to receive personalized career matches tailored to your interests and skills."
                  actionLabel="Start Career Assessment"
                  onAction={() => navigate("/assessment")}
                  className="mt-5"
                  compact
                />
              )}
            </section>

            <div className="xl:col-span-5">
              <UpcomingTasks
                studyPlanner={dashboard.studyPlanner}
                onToggleTaskStatus={handleToggleTaskStatus}
                onOpenPlanner={() => navigate("/study-planner")}
              />
            </div>
          </div>
        </div>
      ) : null}
    </DashboardLayout>
  );
};

export default Dashboard;
