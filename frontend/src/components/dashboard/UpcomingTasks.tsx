import { useMemo, useState } from "react";
import { ArrowRight, Calendar, CheckCircle2, Circle, Clock, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DashboardDto, StudyTaskDto, StudyTaskStatus } from "@/lib/phase4Api";
import { cn } from "@/lib/utils";
import { EmptyState } from "./EmptyState";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

interface UpcomingTasksProps {
  studyPlanner: DashboardDto["studyPlanner"];
  onToggleTaskStatus: (taskId: string, nextStatus: StudyTaskStatus) => Promise<void>;
  onOpenPlanner: () => void;
}

type TaskFilter = "all" | "today" | "completed";

function formatDueLabel(task: StudyTaskDto): string {
  if (task.scheduledDate) {
    const parsed = new Date(task.scheduledDate);
    if (!Number.isNaN(parsed.getTime())) {
      const dateStr = parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" });
      return `${dateStr} • ${task.startTime}–${task.endTime}`;
    }
  }
  const day = DAY_NAMES[task.dayOfWeek] ?? "Scheduled";
  return `${day} • ${task.startTime}–${task.endTime}`;
}

export const UpcomingTasks = ({
  studyPlanner,
  onToggleTaskStatus,
  onOpenPlanner,
}: UpcomingTasksProps) => {
  const [filter, setFilter] = useState<TaskFilter>("all");
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const combinedTasks = useMemo(() => {
    if (!studyPlanner) return [];
    const map = new Map<string, StudyTaskDto>();
    for (const t of studyPlanner.todayTasks) map.set(t.id, t);
    for (const t of studyPlanner.upcomingTasks) map.set(t.id, t);
    return Array.from(map.values());
  }, [studyPlanner]);

  const visibleTasks = useMemo(() => {
    if (!studyPlanner) return [];
    if (filter === "today") return studyPlanner.todayTasks;
    if (filter === "completed") {
      return combinedTasks.filter((t) => t.status === "COMPLETED");
    }
    return combinedTasks;
  }, [combinedTasks, filter, studyPlanner]);

  const handleToggle = async (task: StudyTaskDto) => {
    if (updatingTaskId) return;
    const nextStatus: StudyTaskStatus = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";
    setUpdatingTaskId(task.id);
    try {
      await onToggleTaskStatus(task.id, nextStatus);
    } finally {
      setUpdatingTaskId(null);
    }
  };

  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Upcoming Tasks</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {studyPlanner
                ? `${studyPlanner.completedTasksCount} of ${studyPlanner.totalTasks} tasks completed this week`
                : "Today's goals and scheduled study sessions"}
            </p>
          </div>

          {studyPlanner && (
            <div className="inline-flex rounded-lg border border-brand-border bg-slate-50 p-0.5 text-xs">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "today", label: `Today (${studyPlanner.todayTasks.length})` },
                  { id: "completed", label: "Done" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 font-medium transition-colors",
                    filter === tab.id
                      ? "bg-white text-slate-900 shadow-sm"
                      : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {!studyPlanner ? (
          <EmptyState
            icon={Calendar}
            title="No study schedule yet"
            description="Generate a personalized weekly plan from your roadmap to see today's goals and upcoming tasks here."
            actionLabel="Open Study Planner"
            onAction={onOpenPlanner}
            className="mt-5"
            compact
          />
        ) : visibleTasks.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center">
            <p className="text-xs font-medium text-slate-600">
              {filter === "today"
                ? "No study tasks scheduled for today."
                : filter === "completed"
                  ? "No completed tasks in this view yet."
                  : "All scheduled study tasks for this week are complete!"}
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {visibleTasks.slice(0, 5).map((task) => {
              const isCompleted = task.status === "COMPLETED";
              const isBusy = updatingTaskId === task.id;
              return (
                <li
                  key={task.id}
                  className="flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <button
                      type="button"
                      onClick={() => void handleToggle(task)}
                      disabled={isBusy}
                      aria-label={
                        isCompleted
                          ? `Mark "${task.topic}" as pending`
                          : `Mark "${task.topic}" as completed`
                      }
                      className="mt-0.5 shrink-0 text-slate-400 transition-colors hover:text-brand-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                    >
                      {isBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
                      ) : isCompleted ? (
                        <CheckCircle2 className="h-4 w-4 text-brand-success" />
                      ) : (
                        <Circle className="h-4 w-4" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate text-sm font-medium",
                          isCompleted ? "text-slate-400 line-through" : "text-slate-900",
                        )}
                      >
                        {task.topic}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span>{formatDueLabel(task)}</span>
                        {task.relatedSkill && (
                          <>
                            <span className="text-slate-300">•</span>
                            <span className="truncate text-brand-primary/90">{task.relatedSkill}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200/70 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    {task.durationMinutes}m
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {studyPlanner && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenPlanner}
            className="w-full justify-between rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
          >
            <span>Open Full Study Planner</span>
            <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </Button>
        </div>
      )}
    </section>
  );
};

export default UpcomingTasks;
