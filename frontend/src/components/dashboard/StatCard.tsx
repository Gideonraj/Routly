import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string;
  supportingLabel: string;
  icon: LucideIcon;
  accent?: "indigo" | "blue" | "emerald" | "slate";
  progressPercent?: number | null;
  badgeText?: string;
  onClick?: () => void;
}

const ACCENT_STYLES = {
  indigo: {
    iconBg: "bg-brand-light text-brand-primary border-brand-border",
    bar: "bg-brand-primary",
    badge: "bg-brand-light text-brand-primary border-brand-border",
  },
  blue: {
    iconBg: "bg-blue-50 text-blue-600 border-blue-100",
    bar: "bg-blue-600",
    badge: "bg-blue-50 text-blue-700 border-blue-100",
  },
  emerald: {
    iconBg: "bg-emerald-50 text-brand-success border-emerald-100",
    bar: "bg-emerald-600",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-100",
  },
  slate: {
    iconBg: "bg-slate-100 text-slate-600 border-brand-border",
    bar: "bg-slate-700",
    badge: "bg-slate-100 text-slate-700 border-brand-border",
  },
};

export const StatCard = ({
  title,
  value,
  supportingLabel,
  icon: Icon,
  accent = "indigo",
  progressPercent,
  badgeText,
  onClick,
}: StatCardProps) => {
  const styles = ACCENT_STYLES[accent];
  const clampedProgress =
    typeof progressPercent === "number" ? Math.max(0, Math.min(100, progressPercent)) : null;

  const Wrapper = onClick ? "button" : "div";

  return (
    <Wrapper
      {...(onClick ? { type: "button" as const, onClick } : {})}
      className={cn(
        "flex w-full flex-col justify-between rounded-2xl border border-brand-border bg-white p-5 text-left shadow-sm transition-all duration-150",
        onClick &&
          "cursor-pointer hover:border-slate-300 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500">{title}</span>
        <div
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
            styles.iconBg,
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>

      <div className="mt-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </span>
          {badgeText && (
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[11px] font-medium",
                styles.badge,
              )}
            >
              {badgeText}
            </span>
          )}
        </div>
        <p className="mt-1 truncate text-xs text-slate-500">{supportingLabel}</p>
      </div>

      {clampedProgress !== null && (
        <div className="mt-4">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn("h-full rounded-full transition-all duration-300", styles.bar)}
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
        </div>
      )}
    </Wrapper>
  );
};

export default StatCard;
