import { ArrowRight, RefreshCw, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

interface WelcomeSectionProps {
  userName: string;
  selectedCareer?: string | null;
  ctaLabel?: string;
  onContinueLearning: () => void;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function getDisplayName(userName: string): string {
  const cleaned = userName.trim();
  if (!cleaned) return "there";
  const parts = cleaned.split(/\s+/);
  // If the first token is just a 1-2 character initial (e.g. "D GIDEON"), show the full name
  if (parts.length > 1 && parts[0].replace(/\./g, "").length <= 2) {
    return cleaned;
  }
  return parts[0];
}

export const WelcomeSection = ({
  userName,
  selectedCareer,
  ctaLabel = "Continue Learning",
  onContinueLearning,
  onRefresh,
  isRefreshing = false,
}: WelcomeSectionProps) => {
  const displayName = getDisplayName(userName);

  return (
    <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          {selectedCareer && (
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-light px-2.5 py-0.5 text-xs font-medium text-brand-primary">
              <Sparkles className="h-3 w-3 text-brand-primary" aria-hidden="true" />
              <span>Target Path: {selectedCareer}</span>
            </div>
          )}
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">
            {getGreeting()}, {displayName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Let&apos;s continue building your future. Here&apos;s your career progress at a glance.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
          {onRefresh && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="h-10 rounded-xl border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 text-slate-400 ${isRefreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </Button>
          )}
          <Button
            type="button"
            onClick={onContinueLearning}
            className="h-10 rounded-xl bg-brand-primary px-4 text-sm font-medium text-brand-text shadow-sm transition-colors hover:bg-brand-primary-hover"
          >
            {ctaLabel}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
};

export default WelcomeSection;
