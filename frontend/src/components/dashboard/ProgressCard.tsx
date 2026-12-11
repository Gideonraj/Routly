import { ArrowRight, BookOpen, CheckCircle2, Clock, Map } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { DashboardDto } from "@/lib/phase4Api";
import { EmptyState } from "./EmptyState";

interface ProgressCardProps {
  roadmap: DashboardDto["learningRoadmap"];
  onContinue: () => void;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Active",
  DRAFT: "Draft",
  PAUSED: "Paused",
  COMPLETED: "Completed",
  ARCHIVED: "Archived",
};

export const ProgressCard = ({ roadmap, onContinue }: ProgressCardProps) => {
  return (
    <section className="flex h-full flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
      <div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Learning Progress</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Active roadmap milestones and next recommended lesson
            </p>
          </div>
          {roadmap && (
            <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-light px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
              {STATUS_LABELS[roadmap.status] || roadmap.status}
            </span>
          )}
        </div>

        {roadmap ? (
          <div className="mt-5 space-y-5">
            {/* Path Title & Metadata */}
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-lg font-semibold tracking-tight text-slate-900">
                  {roadmap.title}
                </h3>
                <span className="shrink-0 font-display text-lg font-bold text-brand-primary">
                  {roadmap.progress.progressPercent}%
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                <span>Phase: {roadmap.currentPhase}</span>
                <span className="text-slate-300">•</span>
                <span>~{roadmap.estimatedWeeks} weeks</span>
                <span className="text-slate-300">•</span>
                <span>{roadmap.weeklyHours}h/week</span>
              </div>

              {/* Overall Progress Bar */}
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-brand-primary transition-all duration-300"
                  style={{ width: `${Math.min(100, Math.max(0, roadmap.progress.progressPercent))}%` }}
                />
              </div>
            </div>

            {/* Completed Modules & Topics Summary */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <CheckCircle2 className="h-3.5 w-3.5 text-brand-success" aria-hidden="true" />
                  <span>Modules Completed</span>
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {roadmap.progress.completedMilestones}
                  <span className="text-xs font-normal text-slate-500">
                    {" "}
                    / {roadmap.progress.totalMilestones}
                  </span>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200/70 bg-slate-50/70 px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <BookOpen className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                  <span>Topics Covered</span>
                </div>
                <div className="mt-1 text-base font-bold text-slate-900">
                  {roadmap.progress.completedTopics}
                  <span className="text-xs font-normal text-slate-500">
                    {" "}
                    / {roadmap.progress.totalTopics}
                  </span>
                </div>
              </div>
            </div>

            {/* Next Recommended Lesson */}
            {roadmap.nextMilestone ? (
              <div className="rounded-xl border border-brand-border bg-slate-50/60 p-4">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Next Recommended Lesson</span>
                  <span className="inline-flex items-center gap-1 font-medium normal-case text-slate-500">
                    <Clock className="h-3 w-3" aria-hidden="true" />~
                    {roadmap.nextMilestone.estimatedHours}h
                  </span>
                </div>
                <div className="mt-1.5 text-sm font-semibold text-slate-900">
                  {roadmap.nextMilestone.title}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {roadmap.nextMilestone.phaseTitle}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 text-xs font-medium text-emerald-800">
                All milestones in this learning roadmap are complete!
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={Map}
            title="No active learning roadmap"
            description="Generate a structured, phase-by-phase learning path tailored to your target career and current skill gaps."
            actionLabel="Generate Learning Roadmap"
            onAction={onContinue}
            className="mt-5"
            compact
          />
        )}
      </div>

      {roadmap && (
        <div className="mt-6 border-t border-slate-100 pt-4">
          <Button
            type="button"
            onClick={onContinue}
            className="w-full rounded-xl bg-brand-primary text-sm font-medium text-brand-text hover:bg-brand-primary-hover sm:w-auto"
          >
            Continue Learning
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </section>
  );
};

export default ProgressCard;
