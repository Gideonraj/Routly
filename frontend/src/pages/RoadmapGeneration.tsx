import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Loader2,
  Map as MapIcon,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import { fetchCareers, type EnrichedCareerDto } from "@/lib/assessmentApi";
import {
  fetchActiveRoadmap,
  generateRoadmap,
  regenerateRoadmap,
  updateRoadmapMilestone,
  updateRoadmapStatus,
  type RoadmapDto,
  type RoadmapMilestoneDto,
  type StudyMode,
} from "@/lib/phase4Api";

const RoadmapGeneration = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapDto | null>(null);
  const [careers, setCareers] = useState<EnrichedCareerDto[]>([]);

  const [selectedCareerSlug, setSelectedCareerSlug] = useState<string>(
    searchParams.get("career") || "",
  );
  const [weeklyHours, setWeeklyHours] = useState<number>(10);
  const [studyMode, setStudyMode] = useState<StudyMode>("EXTENDED");
  const [generating, setGenerating] = useState(false);
  const [confirmReplacePrompt, setConfirmReplacePrompt] = useState(false);
  const [confirmRegenPrompt, setConfirmRegenPrompt] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [busyMilestoneId, setBusyMilestoneId] = useState<string | null>(null);
  const [expandedMilestones, setExpandedMilestones] = useState<Set<string>>(new Set());

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [activeRes, careersRes] = await Promise.all([fetchActiveRoadmap(), fetchCareers()]);
      setRoadmap(activeRes.roadmap);
      setCareers(careersRes.careers);

      const paramCareer = searchParams.get("career");
      if (paramCareer) {
        setSelectedCareerSlug(paramCareer);
      } else if (activeRes.roadmap?.careerSlug) {
        setSelectedCareerSlug(activeRes.roadmap.careerSlug);
      } else if (careersRes.careers.length > 0) {
        setSelectedCareerSlug(careersRes.careers[0].slug);
      }

      if (activeRes.roadmap) {
        setWeeklyHours(activeRes.roadmap.weeklyHours);
        setStudyMode(activeRes.roadmap.studyMode);
        const firstIncomplete = activeRes.roadmap.milestones.find((m) => m.status !== "COMPLETED");
        if (firstIncomplete) {
          setExpandedMilestones(new Set([firstIncomplete.id]));
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load learning roadmap.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerate = async (confirmReplace = false) => {
    if (!selectedCareerSlug || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await generateRoadmap({
        careerSlug: selectedCareerSlug,
        weeklyHours,
        studyMode,
        confirmReplace,
      });
      setRoadmap(res.roadmap);
      setConfirmReplacePrompt(false);
      if (res.roadmap.milestones[0]) {
        setExpandedMilestones(new Set([res.roadmap.milestones[0].id]));
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConfirmReplacePrompt(true);
      } else {
        setError(err instanceof ApiError ? err.message : "Unable to generate roadmap.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async () => {
    if (!roadmap || generating) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await regenerateRoadmap(roadmap.id, {
        confirm: true,
        weeklyHours,
        studyMode,
      });
      setRoadmap(res.roadmap);
      setConfirmRegenPrompt(false);
      if (res.roadmap.milestones[0]) {
        setExpandedMilestones(new Set([res.roadmap.milestones[0].id]));
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to regenerate roadmap.");
    } finally {
      setGenerating(false);
    }
  };

  const handleTogglePauseResume = async () => {
    if (!roadmap || updatingStatus) return;
    setUpdatingStatus(true);
    setError(null);
    try {
      const nextStatus = roadmap.status === "PAUSED" ? "ACTIVE" : "PAUSED";
      const res = await updateRoadmapStatus(roadmap.id, nextStatus);
      setRoadmap(res.roadmap);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to update roadmap status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleToggleMilestone = async (milestone: RoadmapMilestoneDto) => {
    if (!roadmap || busyMilestoneId) return;
    setBusyMilestoneId(milestone.id);
    setError(null);
    try {
      const nextStatus = milestone.status === "COMPLETED" ? "NOT_STARTED" : "COMPLETED";
      const res = await updateRoadmapMilestone(roadmap.id, milestone.id, { status: nextStatus });
      setRoadmap(res.roadmap);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to update milestone.");
    } finally {
      setBusyMilestoneId(null);
    }
  };

  const handleToggleTopic = async (
    milestone: RoadmapMilestoneDto,
    topicId: string,
    completed: boolean,
  ) => {
    if (!roadmap || busyMilestoneId) return;
    setBusyMilestoneId(milestone.id);
    setError(null);
    try {
      const res = await updateRoadmapMilestone(roadmap.id, milestone.id, {
        topicId,
        topicCompleted: !completed,
      });
      setRoadmap(res.roadmap);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to update topic.");
    } finally {
      setBusyMilestoneId(null);
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedMilestones((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const groupedByPhase = useMemo(() => {
    if (!roadmap) return [];
    const map = new Map<string, RoadmapMilestoneDto[]>();
    for (const m of roadmap.milestones) {
      const list = map.get(m.phaseTitle) || [];
      list.push(m);
      map.set(m.phaseTitle, list);
    }
    return Array.from(map.entries());
  }, [roadmap]);

  const showDifferentCareerBanner =
    Boolean(roadmap) &&
    Boolean(searchParams.get("career")) &&
    searchParams.get("career") !== roadmap?.careerSlug;

  return (
    <DashboardLayout pageTitle="My Learning Roadmap" breadcrumbSection="Learning">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              <MapIcon className="h-3.5 w-3.5 text-brand-primary" />
              Personalized Learning Roadmap
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              {roadmap ? roadmap.title : "Generate Your Learning Roadmap"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Structured phases, topics, assignments, and mini-projects tailored to your skill gaps
              and weekly availability.
            </p>
          </div>

          {roadmap && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={updatingStatus}
                onClick={() => void handleTogglePauseResume()}
                className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
              >
                {roadmap.status === "PAUSED" ? (
                  <>
                    <Play className="mr-1.5 h-4 w-4" />
                    Resume Roadmap
                  </>
                ) : (
                  <>
                    <Pause className="mr-1.5 h-4 w-4" />
                    Pause Roadmap
                  </>
                )}
              </Button>
              <Button
                type="button"
                onClick={() => navigate("/study-planner")}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                <Calendar className="mr-1.5 h-4 w-4" />
                Open Study Planner
              </Button>
            </div>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading your learning roadmap...</p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Generator / Switcher Panel */}
            {(!roadmap || showDifferentCareerBanner || confirmReplacePrompt) && (
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">
                  {roadmap ? "Generate a Roadmap for Another Career" : "Configure Your Roadmap"}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Routly prioritizes your missing required skills and adapts estimated duration to
                  your weekly study hours.
                </p>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700">Target Career</label>
                    <select
                      value={selectedCareerSlug}
                      onChange={(e) => setSelectedCareerSlug(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                    >
                      {careers.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.title} {c.recommendation ? `(${c.recommendation.matchScore}% match)` : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">
                      Weekly Study Hours
                    </label>
                    <input
                      type="number"
                      min={3}
                      max={40}
                      value={weeklyHours}
                      onChange={(e) => setWeeklyHours(Math.max(3, Math.min(40, Number(e.target.value) || 10)))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700">Study Mode</label>
                    <select
                      value={studyMode}
                      onChange={(e) => setStudyMode(e.target.value as StudyMode)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                    >
                      <option value="EXTENDED">Extended (Sustainable Pace)</option>
                      <option value="INTENSIVE">Intensive (Focused Sprint)</option>
                    </select>
                  </div>
                </div>

                {confirmReplacePrompt ? (
                  <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                    <p className="font-semibold">
                      You already have an active roadmap ({roadmap?.title}).
                    </p>
                    <p className="mt-1">
                      Generating a new roadmap will archive your current one (preserving its
                      completion history) and activate the new roadmap.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={generating}
                        onClick={() => void handleGenerate(true)}
                        className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                      >
                        {generating ? "Generating..." : "Confirm & Replace Active Roadmap"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setConfirmReplacePrompt(false)}
                        className="border-slate-300 bg-white text-slate-700"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <Button
                      type="button"
                      disabled={generating || !selectedCareerSlug}
                      onClick={() => void handleGenerate(false)}
                      className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                    >
                      {generating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Generating Personalized Roadmap...
                        </>
                      ) : (
                        "Generate Personalized Roadmap"
                      )}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Active Roadmap Display */}
            {roadmap && (
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            roadmap.status === "ACTIVE"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                              : roadmap.status === "PAUSED"
                                ? "border-amber-200 bg-amber-50 text-amber-900"
                                : "border-sky-200 bg-sky-50 text-sky-800"
                          }`}
                        >
                          {roadmap.status}
                        </span>
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          {roadmap.studyMode === "INTENSIVE" ? "Intensive Mode" : "Extended Mode"}
                        </span>
                        {roadmap.aiGenerated && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-medium text-sky-800">
                            <Sparkles className="h-3 w-3" />
                            AI-Enhanced
                          </span>
                        )}
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">
                        {roadmap.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-slate-600">
                      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-center">
                        <div className="text-xl font-bold text-brand-primary">
                          {roadmap.progress.progressPercent}%
                        </div>
                        <div className="text-[11px] text-slate-500">Complete</div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          <span>~{roadmap.estimatedWeeks} weeks ({roadmap.weeklyHours}h/wk)</span>
                        </div>
                        <div>
                          {roadmap.progress.completedMilestones}/{roadmap.progress.totalMilestones}{" "}
                          milestones • {roadmap.progress.completedTopics}/
                          {roadmap.progress.totalTopics} topics
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-primary transition-all duration-300"
                      style={{ width: `${roadmap.progress.progressPercent}%` }}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmRegenPrompt((v) => !v)}
                      className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                      Regenerate Roadmap
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        navigate(
                          roadmap.careerSlug
                            ? `/skill-gap?career=${encodeURIComponent(roadmap.careerSlug)}`
                            : "/skill-gap",
                        )
                      }
                      className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                    >
                      View Skill Gap Breakdown
                    </Button>
                  </div>

                  {confirmRegenPrompt && (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                      <p className="font-semibold">Confirm Roadmap Regeneration</p>
                      <p className="mt-1">
                        Your current roadmap and completed milestones will be archived in history,
                        and a fresh roadmap will be generated using your updated skill coverage.
                      </p>
                      <div className="mt-3 flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={generating}
                          onClick={() => void handleRegenerate()}
                          className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                        >
                          {generating ? "Regenerating..." : "Confirm Regenerate"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => setConfirmRegenPrompt(false)}
                          className="border-slate-300 bg-white text-slate-700"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Phases & Milestones */}
                <div className="space-y-6">
                  {groupedByPhase.map(([phaseTitle, phaseMilestones]) => (
                    <section key={phaseTitle} className="space-y-3">
                      <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
                        {phaseTitle}
                      </h2>

                      {phaseMilestones.map((milestone) => {
                        const isExpanded = expandedMilestones.has(milestone.id);
                        const isCompleted = milestone.status === "COMPLETED";
                        const isBusy = busyMilestoneId === milestone.id;
                        const topics = Array.isArray(milestone.topics) ? milestone.topics : [];
                        const doneTopics = topics.filter((t) => t.completed).length;

                        return (
                          <div
                            key={milestone.id}
                            className={`rounded-xl border bg-white p-5 shadow-sm transition ${
                              isCompleted ? "border-emerald-200 bg-emerald-50/20" : "border-slate-200"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleToggleMilestone(milestone)}
                                aria-label={isCompleted ? "Mark milestone incomplete" : "Mark milestone complete"}
                                className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border transition ${
                                  isCompleted
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-slate-300 bg-white hover:border-indigo-600"
                                }`}
                              >
                                {isCompleted && <Check className="h-3 w-3" />}
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => toggleExpand(milestone.id)}
                                    className="flex items-center gap-1.5 text-left"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="h-4 w-4 text-slate-400" />
                                    ) : (
                                      <ChevronRight className="h-4 w-4 text-slate-400" />
                                    )}
                                    <h3
                                      className={`text-base font-semibold ${
                                        isCompleted ? "text-slate-500 line-through" : "text-slate-900"
                                      }`}
                                    >
                                      {milestone.title}
                                    </h3>
                                  </button>

                                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                    <span>~{milestone.estimatedHours}h</span>
                                    <span>•</span>
                                    <span>
                                      {doneTopics}/{topics.length} topics
                                    </span>
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() =>
                                        navigate(`/roadmap/${roadmap.id}/module/${milestone.id}`)
                                      }
                                      className="ml-1 h-8 rounded-[8px] bg-brand-primary px-3 text-xs font-semibold text-brand-text hover:bg-brand-primary-hover"
                                    >
                                      <Play className="mr-1 h-3 w-3" aria-hidden="true" />
                                      Open Module
                                    </Button>
                                  </div>
                                </div>

                                {milestone.description && (
                                  <p className="mt-1.5 text-sm text-slate-600">
                                    {milestone.description}
                                  </p>
                                )}

                                {Array.isArray(milestone.skills) && milestone.skills.length > 0 && (
                                  <div className="mt-3 flex flex-wrap gap-1.5">
                                    {milestone.skills.map((skill) => (
                                      <span
                                        key={skill}
                                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700"
                                      >
                                        {skill}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {isExpanded && (
                                  <div className="mt-4 space-y-4 border-t border-slate-100 pt-4">
                                    {/* Topics Checklist */}
                                    {topics.length > 0 && (
                                      <div>
                                        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                          Learning Topics
                                        </h4>
                                        <div className="mt-2 space-y-1.5">
                                          {topics.map((topic) => (
                                            <button
                                              key={topic.id}
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() =>
                                                void handleToggleTopic(
                                                  milestone,
                                                  topic.id,
                                                  topic.completed,
                                                )
                                              }
                                              className="flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50"
                                            >
                                              <span
                                                className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border ${
                                                  topic.completed
                                                    ? "border-indigo-600 bg-brand-primary text-brand-text"
                                                    : "border-slate-300 bg-white"
                                                }`}
                                              >
                                                {topic.completed && <Check className="h-3 w-3" />}
                                              </span>
                                              <span
                                                className={
                                                  topic.completed
                                                    ? "text-slate-400 line-through"
                                                    : "text-slate-800"
                                                }
                                              >
                                                {topic.title}
                                              </span>
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Assignments & Mini Project */}
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                      {Array.isArray(milestone.assignments) &&
                                        milestone.assignments.length > 0 && (
                                          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                              Practical Assignments
                                            </h4>
                                            <ul className="mt-2 space-y-1 text-xs text-slate-700">
                                              {milestone.assignments.map((a, idx) => (
                                                <li key={idx}>• {a}</li>
                                              ))}
                                            </ul>
                                          </div>
                                        )}

                                      {milestone.miniProject && (
                                        <div className="rounded-lg border border-sky-200 bg-sky-50/60 p-3.5">
                                          <h4 className="text-xs font-semibold uppercase tracking-wider text-brand-primary">
                                            Mini Project
                                          </h4>
                                          <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                                            {milestone.miniProject}
                                          </p>
                                        </div>
                                      )}
                                    </div>

                                    {milestone.completionCriteria && (
                                      <div className="flex items-start gap-2 text-xs text-slate-600">
                                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" />
                                        <span>
                                          <strong>Completion criteria:</strong>{" "}
                                          {milestone.completionCriteria}
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </section>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default RoadmapGeneration;
