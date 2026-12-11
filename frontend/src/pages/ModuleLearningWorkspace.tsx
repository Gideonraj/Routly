import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  Code2,
  ExternalLink,
  FileText,
  GraduationCap,
  HelpCircle,
  Loader2,
  ShieldCheck,
  Sparkles,
  Target,
  Video,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { ModuleQuiz } from "@/components/learning/ModuleQuiz";
import { YouTubeVideoPlayer } from "@/components/learning/YouTubeVideoPlayer";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import {
  fetchModuleWorkspace,
  updateModuleProgress,
  type ModuleVideoResourceDto,
  type ModuleWorkspaceDto,
} from "@/lib/moduleLearningApi";
import {
  fetchActiveRoadmap,
  updateRoadmapMilestone,
  type RoadmapDto,
} from "@/lib/phase4Api";
import { cn } from "@/lib/utils";

const ModuleLearningWorkspace = () => {
  const { roadmapId, milestoneId } = useParams<{ roadmapId: string; milestoneId: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roadmap, setRoadmap] = useState<RoadmapDto | null>(null);
  const [workspace, setWorkspace] = useState<ModuleWorkspaceDto | null>(null);

  const [busyVideoId, setBusyVideoId] = useState<string | null>(null);
  const [busyResourceId, setBusyResourceId] = useState<string | null>(null);
  const [busyExerciseId, setBusyExerciseId] = useState<string | null>(null);
  const [markingComplete, setMarkingComplete] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!roadmapId || !milestoneId) return;
    setLoading(true);
    setError(null);
    try {
      const [rmRes, wsRes] = await Promise.all([
        fetchActiveRoadmap(),
        fetchModuleWorkspace(roadmapId, milestoneId),
      ]);
      setRoadmap(rmRes.roadmap);
      setWorkspace(wsRes.workspace);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load module workspace.");
    } finally {
      setLoading(false);
    }
  }, [roadmapId, milestoneId]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const currentIndex = useMemo(() => {
    if (!roadmap || !milestoneId) return -1;
    return roadmap.milestones.findIndex((m) => m.id === milestoneId);
  }, [roadmap, milestoneId]);

  const nextMilestone = useMemo(() => {
    if (!roadmap || currentIndex === -1) return null;
    return roadmap.milestones[currentIndex + 1] ?? null;
  }, [roadmap, currentIndex]);

  const handleToggleVideoWatched = async (
    video: ModuleVideoResourceDto,
    completed: boolean,
  ) => {
    if (!roadmapId || !milestoneId) return;
    setBusyVideoId(video.id);
    try {
      const res = await updateModuleProgress(roadmapId, milestoneId, {
        videoProgress: {
          resourceId: video.id,
          youtubeVideoId: video.youtubeVideoId,
          progressPercent: completed ? 100 : 0,
          completed,
        },
      });
      setWorkspace(res.workspace);
    } finally {
      setBusyVideoId(null);
    }
  };

  const handleToggleResource = async (resourceId: string, completed: boolean) => {
    if (!roadmapId || !milestoneId) return;
    setBusyResourceId(resourceId);
    try {
      const res = await updateModuleProgress(roadmapId, milestoneId, {
        resourceToggle: { resourceId, completed },
      });
      setWorkspace(res.workspace);
    } finally {
      setBusyResourceId(null);
    }
  };

  const handleToggleExercise = async (exerciseId: string, completed: boolean) => {
    if (!roadmapId || !milestoneId) return;
    setBusyExerciseId(exerciseId);
    try {
      const res = await updateModuleProgress(roadmapId, milestoneId, {
        exerciseToggle: { exerciseId, completed },
      });
      setWorkspace(res.workspace);
    } finally {
      setBusyExerciseId(null);
    }
  };

  const handleSubmitQuiz = async (answers: Record<string, number>) => {
    if (!roadmapId || !milestoneId) return;
    const res = await updateModuleProgress(roadmapId, milestoneId, {
      quizSubmission: { answers },
    });
    setWorkspace(res.workspace);
  };

  const handleToggleModuleComplete = async () => {
    if (!roadmapId || !milestoneId || !workspace || markingComplete) return;
    const nextStatus = workspace.status === "COMPLETED" ? "IN_PROGRESS" : "COMPLETED";
    setMarkingComplete(true);
    try {
      const res = await updateRoadmapMilestone(roadmapId, milestoneId, { status: nextStatus });
      setRoadmap(res.roadmap);
      setWorkspace((prev) => (prev ? { ...prev, status: nextStatus } : prev));
    } finally {
      setMarkingComplete(false);
    }
  };

  return (
    <DashboardLayout
      pageTitle={workspace ? workspace.title : "Learning Module"}
      breadcrumbSection="Learning Roadmap"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => navigate("/roadmap")}
          className="h-9 rounded-[8px] border-brand-border bg-white text-xs font-medium text-brand-text hover:bg-brand-surface"
        >
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Back to Full Roadmap
        </Button>

        {workspace && (
          <Button
            type="button"
            size="sm"
            disabled={markingComplete}
            onClick={() => void handleToggleModuleComplete()}
            className={cn(
              "h-9 rounded-[8px] text-xs font-semibold",
              workspace.status === "COMPLETED"
                ? "border border-emerald-200 bg-emerald-50 text-brand-success hover:bg-emerald-100"
                : "bg-brand-primary text-brand-text hover:bg-brand-primary-hover",
            )}
          >
            {markingComplete ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            )}
            {workspace.status === "COMPLETED" ? "Module Completed" : "Mark Module Complete"}
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="h-[460px] rounded-2xl bg-brand-surface lg:col-span-3" />
          <div className="space-y-4 lg:col-span-6">
            <Skeleton className="h-36 rounded-2xl bg-brand-surface" />
            <Skeleton className="h-80 rounded-2xl bg-brand-surface" />
          </div>
          <Skeleton className="h-80 rounded-2xl bg-brand-surface lg:col-span-3" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white p-10 text-center shadow-sm">
          <AlertCircle className="mx-auto h-8 w-8 text-red-500" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-brand-text">{error}</p>
          <Button
            type="button"
            onClick={() => void loadWorkspace()}
            className="mt-4 rounded-[8px] bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
          >
            Retry
          </Button>
        </div>
      ) : workspace ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Course Module Sidebar */}
          <aside className="lg:col-span-3">
            <div className="rounded-2xl border border-brand-border bg-white p-4 shadow-sm lg:sticky lg:top-24">
              <div className="border-b border-brand-border pb-3">
                <span className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-muted">
                  Course Modules
                </span>
                <h2 className="mt-1 text-sm font-bold text-brand-text">
                  {roadmap?.title || "Learning Path"}
                </h2>
              </div>

              <div className="mt-3 space-y-1.5">
                {(roadmap?.milestones || []).map((m, idx) => {
                  const isCurrent = m.id === workspace.milestoneId;
                  const isDone = m.status === "COMPLETED";
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => navigate(`/roadmap/${roadmap!.id}/module/${m.id}`)}
                      className={cn(
                        "flex w-full items-start gap-2.5 rounded-[10px] border px-3 py-2.5 text-left transition-colors",
                        isCurrent
                          ? "border-brand-primary bg-brand-light font-semibold text-brand-text"
                          : "border-transparent bg-transparent text-brand-text-secondary hover:bg-brand-bg hover:text-brand-text",
                      )}
                    >
                      {isDone ? (
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-brand-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <span
                          className={cn(
                            "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            isCurrent
                              ? "bg-brand-primary text-brand-text"
                              : "bg-brand-surface text-brand-muted",
                          )}
                        >
                          {idx + 1}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="line-clamp-2 text-xs leading-snug">{m.title}</div>
                        <div className="mt-0.5 text-[10.5px] text-brand-muted">
                          ~{m.estimatedHours}h
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* MAIN: Objectives, Videos, Documentation, Exercises, Quiz */}
          <div className="space-y-6 lg:col-span-6">
            {/* Module Header & Learning Objectives */}
            <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-brand-light px-2.5 py-0.5 font-semibold text-brand-text">
                  {workspace.phaseTitle}
                </span>
                <span className="rounded-md border border-brand-border bg-brand-bg px-2 py-0.5 font-medium text-brand-text-secondary">
                  {workspace.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 text-brand-muted">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />~{workspace.estimatedHours}{" "}
                  hours
                </span>
              </div>

              <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-brand-text">
                {workspace.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-brand-text-secondary">
                {workspace.description}
              </p>

              {workspace.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {workspace.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-md bg-brand-surface px-2.5 py-1 text-[11px] font-medium text-brand-text"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5 border-t border-brand-border pt-4">
                <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-muted">
                  <Target className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                  Learning Objectives
                </h2>
                <ul className="mt-2.5 space-y-2 text-sm text-brand-text-secondary">
                  {workspace.learningObjectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                        aria-hidden="true"
                      />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Video Tutorials Section */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-text">
                  <Video className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                  Video Tutorials
                </h2>
                <span className="text-xs font-medium text-brand-muted">
                  {workspace.progress.summary.videosWatchedCount} /{" "}
                  {workspace.progress.summary.totalVideosCount} watched
                </span>
              </div>

              <YouTubeVideoPlayer
                videos={workspace.videos}
                watchedVideos={workspace.progress.watchedVideos}
                onToggleWatched={handleToggleVideoWatched}
                busyVideoId={busyVideoId}
              />
            </section>

            {/* Documentation & Practice Resources */}
            <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-text">
                  <FileText className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                  Documentation &amp; Guides
                </h2>
                <span className="text-xs font-medium text-brand-muted">
                  {workspace.progress.summary.resourcesCompletedCount} /{" "}
                  {workspace.progress.summary.totalResourcesCount} completed
                </span>
              </div>

              {workspace.documentation.length === 0 ? (
                <p className="mt-3 text-xs text-brand-muted">
                  No documentation resources matched this module yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {workspace.documentation.map((doc) => {
                    const isDone = workspace.progress.completedResourceIds.includes(doc.id);
                    const isBusy = busyResourceId === doc.id;
                    return (
                      <div
                        key={doc.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-brand-border bg-brand-bg/50 p-4 sm:flex-row sm:items-start"
                      >
                        <div className="flex min-w-0 items-start gap-3">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleResource(doc.id, !isDone)}
                            aria-label={isDone ? `Unmark ${doc.title}` : `Mark ${doc.title} completed`}
                            className="mt-0.5 shrink-0 text-brand-muted hover:text-brand-primary"
                          >
                            {isBusy ? (
                              <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
                            ) : isDone ? (
                              <CheckCircle2 className="h-4 w-4 text-brand-success" />
                            ) : (
                              <Circle className="h-4 w-4" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                              <span className="rounded bg-white px-2 py-0.5 font-semibold text-brand-text ring-1 ring-brand-border">
                                {doc.category}
                              </span>
                              <span className="text-brand-muted">{doc.source}</span>
                              {doc.verificationStatus === "VERIFIED" && (
                                <ShieldCheck className="h-3.5 w-3.5 text-brand-success" />
                              )}
                            </div>
                            <h3
                              className={cn(
                                "mt-1 text-sm font-semibold",
                                isDone ? "text-brand-muted line-through" : "text-brand-text",
                              )}
                            >
                              {doc.title}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                              {doc.description}
                            </p>
                            <p className="mt-1 text-[11px] font-medium text-brand-primary">
                              {doc.relevanceReason}
                            </p>
                          </div>
                        </div>

                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-[8px] border border-brand-border bg-white px-3 text-xs font-medium text-brand-text transition-colors hover:bg-brand-surface"
                        >
                          Open Docs
                          <ExternalLink className="h-3 w-3 text-brand-muted" aria-hidden="true" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Practical Exercises & Coding Challenge */}
            <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-text">
                  <Code2 className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                  Practical Exercises &amp; Coding Challenge
                </h2>
                <span className="text-xs font-medium text-brand-muted">
                  {workspace.progress.summary.exercisesCompletedCount} /{" "}
                  {workspace.progress.summary.totalExercisesCount} done
                </span>
              </div>

              {workspace.exercises.length === 0 ? (
                <p className="mt-3 text-xs text-brand-muted">
                  No exercises listed for this module yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {workspace.exercises.map((ex) => {
                    const isDone = workspace.progress.completedExercises.includes(ex.id);
                    const isBusy = busyExerciseId === ex.id;
                    return (
                      <div
                        key={ex.id}
                        className={cn(
                          "flex items-start gap-3 rounded-xl border p-4",
                          ex.type === "challenge"
                            ? "border-brand-primary/50 bg-brand-light/50"
                            : "border-brand-border bg-brand-bg/50",
                        )}
                      >
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleExercise(ex.id, !isDone)}
                          aria-label={isDone ? `Unmark ${ex.title}` : `Mark ${ex.title} completed`}
                          className="mt-0.5 shrink-0 text-brand-muted hover:text-brand-primary"
                        >
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
                          ) : isDone ? (
                            <CheckCircle2 className="h-4 w-4 text-brand-success" />
                          ) : (
                            <Circle className="h-4 w-4" />
                          )}
                        </button>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-brand-text">
                              {ex.title}
                            </span>
                            {ex.type === "challenge" && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-brand-charcoal px-2 py-0.5 text-[10px] font-semibold text-brand-gold-soft">
                                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                                Challenge
                              </span>
                            )}
                          </div>
                          <p
                            className={cn(
                              "mt-1 text-xs leading-relaxed",
                              isDone
                                ? "text-brand-muted line-through"
                                : "text-brand-text-secondary",
                            )}
                          >
                            {ex.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Module Knowledge Quiz */}
            <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-brand-text">
                  <HelpCircle className="h-5 w-5 text-brand-primary" aria-hidden="true" />
                  Module Knowledge Quiz
                </h2>
                {workspace.progress.quizResult && (
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                      workspace.progress.quizResult.passed
                        ? "bg-emerald-50 text-brand-success"
                        : "bg-amber-50 text-amber-800",
                    )}
                  >
                    {workspace.progress.quizResult.passed ? "Passed" : "Needs Review"}
                  </span>
                )}
              </div>

              <ModuleQuiz
                questions={workspace.quiz}
                quizResult={workspace.progress.quizResult}
                onSubmitQuiz={handleSubmitQuiz}
              />
            </section>
          </div>

          {/* RIGHT: Module Progress, Estimated Time, Next Module, AI Tutor Shortcut */}
          <aside className="lg:col-span-3">
            <div className="space-y-4 lg:sticky lg:top-24">
              {/* Progress Summary Card */}
              <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                    Module Progress
                  </span>
                  <span className="font-display text-lg font-bold text-brand-primary">
                    {workspace.progress.summary.overallProgressPercent}%
                  </span>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-brand-surface">
                  <div
                    className="h-full rounded-full bg-brand-primary transition-all duration-300"
                    style={{ width: `${workspace.progress.summary.overallProgressPercent}%` }}
                  />
                </div>

                <dl className="mt-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-brand-muted">Videos watched</dt>
                    <dd className="font-semibold text-brand-text">
                      {workspace.progress.summary.videosWatchedCount} /{" "}
                      {workspace.progress.summary.totalVideosCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-brand-muted">Docs completed</dt>
                    <dd className="font-semibold text-brand-text">
                      {workspace.progress.summary.resourcesCompletedCount} /{" "}
                      {workspace.progress.summary.totalResourcesCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-brand-muted">Exercises done</dt>
                    <dd className="font-semibold text-brand-text">
                      {workspace.progress.summary.exercisesCompletedCount} /{" "}
                      {workspace.progress.summary.totalExercisesCount}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-brand-muted">Module quiz</dt>
                    <dd className="font-semibold text-brand-text">
                      {workspace.progress.summary.quizPassed ? "Passed" : "Pending"}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 border-t border-brand-border pt-3.5 text-xs">
                  <div className="flex items-center gap-1.5 text-brand-muted">
                    <Clock className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                    <span>Estimated time: ~{workspace.estimatedHours} hours</span>
                  </div>
                  {workspace.completionCriteria && (
                    <p className="mt-2 leading-relaxed text-brand-muted">
                      <strong className="text-brand-text">Goal:</strong>{" "}
                      {workspace.completionCriteria}
                    </p>
                  )}
                </div>
              </div>

              {/* Next Module Card */}
              {nextMilestone && roadmap && (
                <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
                  <span className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-muted">
                    Up Next
                  </span>
                  <h3 className="mt-1 text-sm font-bold text-brand-text">{nextMilestone.title}</h3>
                  <p className="mt-1 text-xs text-brand-muted">
                    {nextMilestone.phaseTitle} &bull; ~{nextMilestone.estimatedHours}h
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      navigate(`/roadmap/${roadmap.id}/module/${nextMilestone.id}`)
                    }
                    className="mt-3.5 h-9 w-full justify-between rounded-[8px] border-brand-border bg-white text-xs font-medium text-brand-text hover:bg-brand-surface"
                  >
                    <span>Next Module</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              )}

              {/* AI Tutor Shortcut Card */}
              <div className="rounded-2xl border border-brand-border bg-brand-surface p-5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-brand-charcoal text-brand-gold-soft">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-brand-text">Stuck on a concept?</h3>
                    <p className="text-[11px] text-brand-muted">
                      Ask your AI Tutor for examples or practice.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => navigate("/ai-tutor")}
                  className="mt-3.5 h-9 w-full rounded-[8px] bg-brand-primary text-xs font-semibold text-brand-text hover:bg-brand-primary-hover"
                >
                  <GraduationCap className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Open AI Tutor
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate("/resources")}
                  className="mt-1.5 h-8 w-full rounded-[8px] text-xs font-medium text-brand-text-secondary hover:bg-white hover:text-brand-text"
                >
                  <BookOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Browse All Resources
                </Button>
              </div>
            </div>
          </aside>
        </div>
      ) : null}
    </DashboardLayout>
  );
};

export default ModuleLearningWorkspace;
