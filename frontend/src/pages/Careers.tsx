import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Search,
  Target,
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
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import {
  fetchCareerBySlug,
  fetchCareers,
  type CareerPathDto,
  type EnrichedCareerDto,
  type RecommendationReasonsDto,
  type SkillHighlightsDto,
} from "@/lib/assessmentApi";

interface CareerDetailState {
  career: CareerPathDto;
  recommendation: {
    id: string;
    matchScore: number;
    interestScore: number;
    skillReadinessScore: number;
    rank: number;
    reasons: RecommendationReasonsDto;
    skillHighlights: SkillHighlightsDto;
  } | null;
}

const Careers = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { isAuthenticated } = useAuth();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [domains, setDomains] = useState<string[]>([]);
  const [hasPersonalizedScores, setHasPersonalizedScores] = useState(false);
  const [careers, setCareers] = useState<EnrichedCareerDto[]>([]);

  const [selectedDomain, setSelectedDomain] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<CareerDetailState | null>(null);

  const loadCareers = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCareers({
        domain: selectedDomain,
        search: searchQuery,
      });
      setDomains(Array.isArray(data.domains) ? data.domains : []);
      setHasPersonalizedScores(Boolean(data.hasPersonalizedScores));
      setCareers(Array.isArray(data.careers) ? data.careers : []);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load career paths.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCareers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDomain]);

  const openCareerDetail = async (slug: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetailData(null);
    try {
      const data = await fetchCareerBySlug(slug);
      setDetailData(data);
    } catch {
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  };

  useEffect(() => {
    const slugParam = searchParams.get("slug");
    if (slugParam) {
      void openCareerDetail(slugParam);
    }
  }, [searchParams]);

  const handleCloseDetail = (open: boolean) => {
    setDetailOpen(open);
    if (!open && searchParams.get("slug")) {
      searchParams.delete("slug");
      setSearchParams(searchParams, { replace: true });
    }
  };

  const visibleCareers = searchQuery.trim()
    ? careers.filter((c) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.domain.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.requiredSkills.some((s) => s.toLowerCase().includes(q))
        );
      })
    : careers;

  return (
    <DashboardLayout pageTitle="Explore Careers" breadcrumbSection="Main" allowGuestShell>
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              <Briefcase className="h-3.5 w-3.5 text-brand-primary" />
              Career Explorer
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              Curated Career Paths
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Explore structured career roles, core responsibilities, required skills, and learning
              priorities across 6 technology domains.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {hasPersonalizedScores ? (
              <Button
                type="button"
                onClick={() => navigate("/assessment/results")}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                View My Full Report
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => navigate(isAuthenticated ? "/assessment" : "/login")}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                <ClipboardCheck className="mr-1.5 h-4 w-4" />
                {isAuthenticated ? "Take Assessment for Match Scores" : "Sign In for Match Scores"}
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, skill, or domain..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedDomain("all")}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  selectedDomain === "all"
                    ? "border-indigo-600 bg-brand-primary text-brand-text"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                }`}
              >
                All Domains
              </button>
              {domains.map((domain) => (
                <button
                  key={domain}
                  type="button"
                  onClick={() => setSelectedDomain(domain)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    selectedDomain === domain
                      ? "border-indigo-600 bg-brand-primary text-brand-text"
                      : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {domain}
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading career catalogue...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-3 font-medium text-slate-900">{error}</p>
            <Button
              type="button"
              onClick={() => void loadCareers()}
              className="mt-4 bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              Retry
            </Button>
          </div>
        ) : visibleCareers.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <p className="text-sm font-medium text-slate-800">No career paths match your filter.</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setSelectedDomain("all");
                setSearchQuery("");
              }}
              className="mt-4 border-slate-300 bg-white text-slate-700"
            >
              Reset Filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visibleCareers.map((career) => (
              <div
                key={career.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                      {career.domain}
                    </span>
                    {career.recommendation && (
                      <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-bold text-brand-primary ring-1 ring-sky-200">
                        {career.recommendation.matchScore}% Match
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-slate-900">{career.title}</h2>
                  <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                    {career.recommendation?.reasons?.bullets?.[0] || career.description}
                  </p>

                  <div className="mt-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Key Skills
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {career.requiredSkills.slice(0, 5).map((skill) => (
                        <span
                          key={skill}
                          className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Typical Roles
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      {career.typicalRoles.slice(0, 3).join(" • ")}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void openCareerDetail(career.slug)}
                  className="mt-5 w-full border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
                >
                  View Details
                  <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Career Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={handleCloseDetail}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto border-slate-200 bg-white text-slate-900">
          {detailLoading ? (
            <div className="py-12 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-brand-primary" />
              <p className="mt-2 text-sm text-slate-600">Loading career details...</p>
            </div>
          ) : detailData ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {detailData.career.domain}
                  </span>
                  {detailData.recommendation && (
                    <span className="rounded-md bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-brand-primary ring-1 ring-sky-200">
                      #{detailData.recommendation.rank} • {detailData.recommendation.matchScore}% Match
                    </span>
                  )}
                </div>
                <DialogTitle className="mt-2 text-2xl font-bold text-slate-900">
                  {detailData.career.title}
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-600">
                  {detailData.career.description}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 space-y-5 text-sm">
                {detailData.recommendation && (
                  <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-slate-900">Why It Matches Your Profile</h3>
                      <div className="flex gap-3 text-xs text-slate-700">
                        <span>
                          Interest: <strong>{detailData.recommendation.interestScore}%</strong>
                        </span>
                        <span>
                          Skill Readiness:{" "}
                          <strong>{detailData.recommendation.skillReadinessScore}%</strong>
                        </span>
                      </div>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-slate-700">
                      {detailData.recommendation.reasons.bullets.map((b, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <Target className="mt-0.5 h-3.5 w-3.5 flex-shrink-0 text-brand-primary" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Typical Responsibilities
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-slate-700">
                    {detailData.career.responsibilities.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Required Technical Skills
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {detailData.career.requiredSkills.map((skill) => {
                        const matched =
                          detailData.recommendation?.skillHighlights?.matchedSkills?.includes(skill);
                        return (
                          <span
                            key={skill}
                            className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                              matched
                                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                : "border-slate-200 bg-slate-50 text-slate-700"
                            }`}
                          >
                            {matched ? `✓ ${skill}` : skill}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Helpful Additional Skills
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {detailData.career.preferredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs text-slate-600"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    What to Learn Next
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-slate-700">
                    {detailData.career.learningFocus.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <BookOpen className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Typical Job Roles
                  </h3>
                  <p className="mt-1.5 text-slate-700">
                    {detailData.career.typicalRoles.join(" • ")}
                  </p>
                </div>
              </div>
            </>
          ) : (
            <div className="py-8 text-center text-sm text-slate-600">
              Unable to load details for this career path.
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Careers;
