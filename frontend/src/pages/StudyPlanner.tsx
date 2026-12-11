import { useEffect, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Check,
  Clock,
  Edit2,
  Loader2,
  Plus,
  RefreshCw,
  Settings2,
  SkipForward,
  Trash2,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ApiError } from "@/lib/api";
import {
  fetchStudyPlanner,
  generateStudySchedule,
  saveStudyPreferences,
  updateStudyTask,
  updateStudyTaskStatus,
  type StudyMode,
  type StudyPreferencesDto,
  type StudyScheduleDto,
  type StudyScheduleSummaryDto,
  type StudyTaskDto,
  type StudyTaskStatus,
} from "@/lib/phase4Api";
import {
  createStudyCommitment,
  deleteStudyCommitment,
  fetchStudyCommitments,
  type StudyCommitmentDto,
} from "@/lib/phase5Api";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const TASK_TYPE_STYLES: Record<StudyTaskDto["taskType"], string> = {
  LEARNING: "bg-sky-50 text-sky-800 border-sky-200",
  CODING_PRACTICE: "bg-brand-light text-brand-text border-brand-border",
  PROJECT_WORK: "bg-emerald-50 text-emerald-800 border-emerald-200",
  REVISION: "bg-amber-50 text-amber-900 border-amber-200",
  ASSESSMENT: "bg-slate-100 text-slate-800 border-slate-300",
};

const StudyPlanner = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [schedule, setSchedule] = useState<StudyScheduleDto | null>(null);
  const [summary, setSummary] = useState<StudyScheduleSummaryDto | null>(null);
  const [preferences, setPreferences] = useState<StudyPreferencesDto | null>(null);

  const [weeklyHours, setWeeklyHours] = useState(10);
  const [preferredDays, setPreferredDays] = useState<number[]>([0, 1, 2, 3, 4]);
  const [sessionDuration, setSessionDuration] = useState(60);
  const [preferredStartTime, setPreferredStartTime] = useState("18:00");
  const [studyMode, setStudyMode] = useState<StudyMode>("EXTENDED");

  const [showPrefs, setShowPrefs] = useState(false);
  const [selectedDayFilter, setSelectedDayFilter] = useState<number | "all">("all");
  const [generating, setGenerating] = useState(false);
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null);

  // Study Commitments Editor state
  const [commitments, setCommitments] = useState<StudyCommitmentDto[]>([]);
  const [newCommitDay, setNewCommitDay] = useState(0);
  const [newCommitStart, setNewCommitStart] = useState("09:00");
  const [newCommitEnd, setNewCommitEnd] = useState("12:00");
  const [newCommitLabel, setNewCommitLabel] = useState("");
  const [commitError, setCommitError] = useState<string | null>(null);
  const [commitRegenNotice, setCommitRegenNotice] = useState(false);
  const [addingCommitment, setAddingCommitment] = useState(false);

  // Edit task dialog state
  const [editingTask, setEditingTask] = useState<StudyTaskDto | null>(null);
  const [editDay, setEditDay] = useState(0);
  const [editStartTime, setEditStartTime] = useState("18:00");
  const [editDuration, setEditDuration] = useState(60);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadPlanner = async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, commitRes] = await Promise.all([
        fetchStudyPlanner(),
        fetchStudyCommitments().catch(() => ({ commitments: [] })),
      ]);
      setSchedule(data.schedule);
      setSummary(data.summary);
      setPreferences(data.preferences);
      setCommitments(commitRes.commitments);
      setWeeklyHours(data.preferences.weeklyStudyHours);
      setPreferredDays(
        Array.isArray(data.preferences.preferredDays) ? data.preferences.preferredDays : [0, 1, 2, 3, 4],
      );
      setSessionDuration(data.preferences.sessionDurationMinutes);
      setPreferredStartTime(data.preferences.preferredStartTime);
      setStudyMode(data.preferences.studyMode);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load study planner.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPlanner();
  }, []);

  const toggleDay = (day: number) => {
    setPreferredDays((prev) => {
      if (prev.includes(day)) {
        return prev.length > 1 ? prev.filter((d) => d !== day) : prev;
      }
      return [...prev, day].sort((a, b) => a - b);
    });
  };

  const handleGenerate = async (forceOverwrite = false, overrideMode?: StudyMode) => {
    if (generating) return;
    setGenerating(true);
    setError(null);
    const modeToUse = overrideMode ?? studyMode;
    try {
      const res = await generateStudySchedule({
        studyMode: modeToUse,
        weeklyStudyHours: weeklyHours,
        preferredDays,
        sessionDurationMinutes: sessionDuration,
        preferredStartTime,
        confirmOverwrite: forceOverwrite,
      });
      setSchedule(res.schedule);
      setSummary(res.summary);
      setStudyMode(modeToUse);
      setConfirmOverwrite(false);
      setShowPrefs(false);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConfirmOverwrite(true);
      } else {
        setError(err instanceof ApiError ? err.message : "Unable to generate schedule.");
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleSavePreferencesOnly = async () => {
    setError(null);
    try {
      const res = await saveStudyPreferences({
        weeklyStudyHours: weeklyHours,
        preferredDays,
        sessionDurationMinutes: sessionDuration,
        preferredStartTime,
        studyMode,
      });
      setPreferences(res.preferences);
      setShowPrefs(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to save preferences.");
    }
  };

  const handleTaskStatus = async (task: StudyTaskDto, status: StudyTaskStatus) => {
    if (busyTaskId) return;
    setBusyTaskId(task.id);
    setError(null);
    try {
      const res = await updateStudyTaskStatus(task.id, status);
      setSchedule((prev) => {
        if (!prev) return prev;
        const nextTasks = prev.tasks.map((t) => (t.id === task.id ? res.task : t));
        const completed = nextTasks.filter((t) => t.status === "COMPLETED");
        const skipped = nextTasks.filter((t) => t.status === "SKIPPED");
        setSummary({
          totalTasks: nextTasks.length,
          completedTasks: completed.length,
          skippedTasks: skipped.length,
          pendingTasks: nextTasks.length - completed.length - skipped.length,
          plannedMinutes: nextTasks.reduce((s, t) => s + t.durationMinutes, 0),
          completedMinutes: completed.reduce((s, t) => s + t.durationMinutes, 0),
          completionPercent:
            nextTasks.length > 0 ? Math.round((completed.length / nextTasks.length) * 100) : 0,
        });
        return { ...prev, tasks: nextTasks };
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to update task status.");
    } finally {
      setBusyTaskId(null);
    }
  };

  const handleAddCommitment = async () => {
    if (addingCommitment) return;
    setCommitError(null);
    if (newCommitEnd <= newCommitStart) {
      setCommitError("Commitment end time must be after start time.");
      return;
    }
    setAddingCommitment(true);
    try {
      const res = await createStudyCommitment({
        dayOfWeek: newCommitDay,
        startTime: newCommitStart,
        endTime: newCommitEnd,
        ...(newCommitLabel.trim() ? { label: newCommitLabel.trim() } : {}),
      });
      setCommitments((prev) =>
        [...prev, res.commitment].sort((a, b) =>
          a.dayOfWeek !== b.dayOfWeek
            ? a.dayOfWeek - b.dayOfWeek
            : a.startTime.localeCompare(b.startTime),
        ),
      );
      setNewCommitLabel("");
      setCommitRegenNotice(true);
    } catch (err) {
      setCommitError(err instanceof ApiError ? err.message : "Unable to add commitment.");
    } finally {
      setAddingCommitment(false);
    }
  };

  const handleDeleteCommitment = async (id: string) => {
    setCommitError(null);
    try {
      await deleteStudyCommitment(id);
      setCommitments((prev) => prev.filter((c) => c.id !== id));
      setCommitRegenNotice(true);
    } catch (err) {
      setCommitError(err instanceof ApiError ? err.message : "Unable to remove commitment.");
    }
  };

  const openEditModal = (task: StudyTaskDto) => {
    setEditingTask(task);
    setEditDay(task.dayOfWeek);
    setEditStartTime(task.startTime);
    setEditDuration(task.durationMinutes);
    setEditError(null);
  };

  const handleSaveTaskEdit = async () => {
    if (!editingTask || savingEdit) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const res = await updateStudyTask(editingTask.id, {
        dayOfWeek: editDay,
        startTime: editStartTime,
        durationMinutes: editDuration,
      });
      setSchedule((prev) => {
        if (!prev) return prev;
        const nextTasks = prev.tasks
          .map((t) => (t.id === editingTask.id ? res.task : t))
          .sort((a, b) =>
            a.dayOfWeek !== b.dayOfWeek
              ? a.dayOfWeek - b.dayOfWeek
              : a.startTime.localeCompare(b.startTime),
          );
        return { ...prev, isManuallyEdited: true, tasks: nextTasks };
      });
      setEditingTask(null);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : "Unable to reschedule task.");
    } finally {
      setSavingEdit(false);
    }
  };

  const visibleTasks =
    schedule?.tasks.filter((t) =>
      selectedDayFilter === "all" ? true : t.dayOfWeek === selectedDayFilter,
    ) || [];

  return (
    <DashboardLayout pageTitle="Study Planner" breadcrumbSection="Learning">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              <Calendar className="h-3.5 w-3.5 text-brand-primary" />
              Intelligent Study Planner
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              {schedule ? schedule.title : "Weekly Study Planner"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Non-overlapping weekly study sessions generated directly from your active roadmap
              milestones and study preferences.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowPrefs((v) => !v)}
              className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <Settings2 className="mr-1.5 h-4 w-4" />
              Preferences
            </Button>
            <Button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate(false)}
              className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              {generating ? (
                <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 h-4 w-4" />
              )}
              {schedule ? "Regenerate Week" : "Generate Weekly Schedule"}
            </Button>
          </div>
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

        {confirmOverwrite && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-semibold">Your schedule contains manual edits.</p>
            <p className="mt-1">
              Confirm regeneration to replace your edited schedule with a freshly computed plan.
            </p>
            <div className="mt-3 flex gap-2">
              <Button
                type="button"
                size="sm"
                disabled={generating}
                onClick={() => void handleGenerate(true)}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                Confirm Regenerate
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setConfirmOverwrite(false)}
                className="border-slate-300 bg-white text-slate-700"
              >
                Keep Current Schedule
              </Button>
            </div>
          </div>
        )}

        {/* Mode Selector & Preferences Panel */}
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Study Mode:
              </span>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                {(["EXTENDED", "INTENSIVE"] as StudyMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      setStudyMode(mode);
                      if (schedule) {
                        void handleGenerate(false, mode);
                      }
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                      studyMode === mode
                        ? "bg-white text-brand-primary shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {mode === "INTENSIVE" ? "Intensive (Focused Sprint)" : "Extended (Balanced Pace)"}
                  </button>
                ))}
              </div>
            </div>

            {preferences && (
              <div className="text-xs text-slate-500">
                Target: <strong>{weeklyHours}h/week</strong> • {sessionDuration}m sessions starting{" "}
                <strong>{preferredStartTime}</strong>
              </div>
            )}
          </div>

          {showPrefs && (
            <div className="mt-5 space-y-4 border-t border-slate-100 pt-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Weekly Study Hours (2–40)
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={40}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(Math.max(2, Math.min(40, Number(e.target.value) || 10)))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Session Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min={30}
                    max={180}
                    step={15}
                    value={sessionDuration}
                    onChange={(e) => setSessionDuration(Math.max(30, Math.min(180, Number(e.target.value) || 60)))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Preferred Start Time
                  </label>
                  <input
                    type="time"
                    value={preferredStartTime}
                    onChange={(e) => setPreferredStartTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Preferred Study Days
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DAY_NAMES.map((name, idx) => {
                    const active = preferredDays.includes(idx);
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => toggleDay(idx)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition ${
                          active
                            ? "border-indigo-600 bg-brand-primary text-brand-text"
                            : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleGenerate(false)}
                  className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                >
                  Save & Generate Schedule
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleSavePreferencesOnly()}
                  className="border-slate-300 bg-white text-slate-700"
                >
                  Save Preferences Only
                </Button>
              </div>

              {/* Study Commitment Editor */}
              <div className="border-t border-slate-100 pt-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Unavailable Time Slots (Classes, Internship, Gym)
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  The scheduler automatically avoids these busy windows when generating your weekly
                  study plan.
                </p>

                {commitError && (
                  <div className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                    {commitError}
                  </div>
                )}

                {commitRegenNotice && schedule && (
                  <div className="mt-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-900">
                    Commitments updated. Click <strong>Regenerate Week</strong> when you&apos;re
                    ready to recalculate your schedule around the new busy windows (manual edits are
                    never overwritten silently).
                  </div>
                )}

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  <select
                    value={newCommitDay}
                    onChange={(e) => setNewCommitDay(Number(e.target.value))}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {DAY_NAMES.map((d, idx) => (
                      <option key={d} value={idx}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <input
                    type="time"
                    value={newCommitStart}
                    onChange={(e) => setNewCommitStart(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="time"
                    value={newCommitEnd}
                    onChange={(e) => setNewCommitEnd(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={newCommitLabel}
                    onChange={(e) => setNewCommitLabel(e.target.value)}
                    placeholder="Label (e.g., College)"
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={addingCommitment}
                    onClick={() => void handleAddCommitment()}
                    className="bg-slate-900 text-white hover:bg-slate-800"
                  >
                    <Plus className="mr-1 h-3.5 w-3.5" />
                    Add Slot
                  </Button>
                </div>

                {commitments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {commitments.map((c) => (
                      <span
                        key={c.id}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700"
                      >
                        <strong>{DAY_NAMES[c.dayOfWeek]}</strong> {c.startTime}–{c.endTime}
                        {c.label ? ` (${c.label})` : ""}
                        <button
                          type="button"
                          aria-label="Remove commitment"
                          onClick={() => void handleDeleteCommitment(c.id)}
                          className="ml-1 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading your study schedule...</p>
          </div>
        ) : !schedule ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <Clock className="mx-auto h-10 w-10 text-brand-primary" />
            <h2 className="mt-4 text-xl font-bold text-slate-900">No Weekly Schedule Yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Generate a personalized weekly study schedule from your active roadmap milestones and
              preferred study days.
            </p>
            <Button
              type="button"
              disabled={generating}
              onClick={() => void handleGenerate(false)}
              className="mt-6 bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              {generating ? "Generating..." : "Generate Weekly Schedule"}
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Metrics */}
            {summary && (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">Planned This Week</div>
                  <div className="mt-1 text-xl font-bold text-slate-900">
                    {(summary.plannedMinutes / 60).toFixed(1)}h
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">Completed</div>
                  <div className="mt-1 text-xl font-bold text-emerald-700">
                    {(summary.completedMinutes / 60).toFixed(1)}h
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">Tasks Done</div>
                  <div className="mt-1 text-xl font-bold text-slate-900">
                    {summary.completedTasks}/{summary.totalTasks}
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="text-xs text-slate-500">Completion Rate</div>
                  <div className="mt-1 text-xl font-bold text-brand-primary">
                    {summary.completionPercent}%
                  </div>
                </div>
              </div>
            )}

            {/* Weekly Overview Strip */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-8">
              <button
                type="button"
                onClick={() => setSelectedDayFilter("all")}
                className={`rounded-lg border p-3 text-center text-xs font-medium transition ${
                  selectedDayFilter === "all"
                    ? "border-indigo-600 bg-brand-primary text-brand-text"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <div className="font-semibold">All Days</div>
                <div className="mt-0.5 opacity-80">{schedule.tasks.length} tasks</div>
              </button>
              {DAY_NAMES.map((dayName, idx) => {
                const count = schedule.tasks.filter((t) => t.dayOfWeek === idx).length;
                const active = selectedDayFilter === idx;
                return (
                  <button
                    key={dayName}
                    type="button"
                    onClick={() => setSelectedDayFilter(idx)}
                    className={`rounded-lg border p-3 text-center text-xs font-medium transition ${
                      active
                        ? "border-indigo-600 bg-brand-primary text-brand-text"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    <div className="font-semibold">{dayName}</div>
                    <div className="mt-0.5 opacity-80">{count} tasks</div>
                  </button>
                );
              })}
            </div>

            {/* Task List */}
            <div className="space-y-3">
              {visibleTasks.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No study sessions scheduled for this day.
                </div>
              ) : (
                visibleTasks.map((task) => {
                  const isDone = task.status === "COMPLETED";
                  const isSkipped = task.status === "SKIPPED";
                  const isBusy = busyTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      className={`flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between ${
                        isDone
                          ? "border-emerald-200 bg-emerald-50/20"
                          : isSkipped
                            ? "border-slate-200 opacity-65"
                            : "border-slate-200"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleTaskStatus(task, isDone ? "PENDING" : "COMPLETED")
                          }
                          aria-label={isDone ? "Mark pending" : "Mark completed"}
                          className={`mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full border transition ${
                            isDone
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-300 bg-white hover:border-indigo-600"
                          }`}
                        >
                          {isDone && <Check className="h-3 w-3" />}
                        </button>

                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                              {DAY_NAMES[task.dayOfWeek]} {task.startTime}–{task.endTime}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${TASK_TYPE_STYLES[task.taskType]}`}
                            >
                              {task.taskType.replace(/_/g, " ")}
                            </span>
                            <span className="text-xs text-slate-500">{task.durationMinutes}m</span>
                          </div>
                          <h3
                            className={`mt-1.5 text-sm font-semibold ${
                              isDone ? "text-slate-500 line-through" : "text-slate-900"
                            }`}
                          >
                            {task.topic}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            Skill: {task.relatedSkill}
                            {task.milestone ? ` • Milestone: ${task.milestone.title}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          onClick={() => openEditModal(task)}
                          className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                        >
                          <Edit2 className="mr-1 h-3.5 w-3.5" />
                          Reschedule
                        </Button>
                        {!isDone && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={isBusy}
                            onClick={() =>
                              void handleTaskStatus(task, isSkipped ? "PENDING" : "SKIPPED")
                            }
                            className="border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
                          >
                            <SkipForward className="mr-1 h-3.5 w-3.5" />
                            {isSkipped ? "Restore" : "Skip"}
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Reschedule / Edit Task Modal */}
      <Dialog open={Boolean(editingTask)} onOpenChange={(open) => !open && setEditingTask(null)}>
        <DialogContent className="border-slate-200 bg-white text-slate-900">
          <DialogHeader>
            <DialogTitle>Reschedule Study Session</DialogTitle>
            <DialogDescription className="text-slate-600">
              {editingTask?.topic} — Routly automatically prevents overlapping sessions.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-2 space-y-4">
            {editError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {editError}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700">Day of Week</label>
              <select
                value={editDay}
                onChange={(e) => setEditDay(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                {DAY_NAMES.map((d, idx) => (
                  <option key={d} value={idx}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Start Time</label>
                <input
                  type="time"
                  value={editStartTime}
                  onChange={(e) => setEditStartTime(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Duration (minutes)
                </label>
                <input
                  type="number"
                  min={15}
                  max={180}
                  step={15}
                  value={editDuration}
                  onChange={(e) => setEditDuration(Number(e.target.value) || 60)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingTask(null)}
                className="border-slate-300 bg-white text-slate-700"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={savingEdit}
                onClick={() => void handleSaveTaskEdit()}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default StudyPlanner;
