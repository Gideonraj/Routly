import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { EnrichedCareerDto } from "@/lib/assessmentApi";

interface CareerRecommendationCardProps {
  career: EnrichedCareerDto;
  onExplore: (career: EnrichedCareerDto) => void;
}

export const CareerRecommendationCard = ({
  career,
  onExplore,
}: CareerRecommendationCardProps) => {
  const matchScore = career.recommendation?.matchScore ?? null;
  const visibleSkills = career.requiredSkills.slice(0, 4);
  const extraSkillCount = Math.max(0, career.requiredSkills.length - visibleSkills.length);

  return (
    <article className="flex h-full flex-col justify-between rounded-2xl border border-brand-border bg-white p-5 shadow-sm transition-all duration-150 hover:border-brand-border hover:shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2">
          <span className="inline-flex items-center rounded-md border border-brand-border bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            {career.domain}
          </span>
          {matchScore !== null && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-brand-border bg-brand-light px-2.5 py-0.5 text-[11px] font-semibold text-brand-primary">
              <Sparkles className="h-3 w-3 text-brand-primary" aria-hidden="true" />
              {matchScore}% match
            </span>
          )}
        </div>

        <h3 className="mt-3 text-base font-semibold tracking-tight text-slate-900">
          {career.title}
        </h3>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500">
          {career.description}
        </p>

        {visibleSkills.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {visibleSkills.map((skill) => (
              <span
                key={skill}
                className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
            {extraSkillCount > 0 && (
              <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                +{extraSkillCount} more
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 border-t border-slate-100 pt-3.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onExplore(career)}
          className="w-full justify-between rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-brand-border hover:bg-brand-light/40 hover:text-brand-primary"
        >
          <span>Explore Career</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>
    </article>
  );
};

export default CareerRecommendationCard;
