import { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import {
  fetchRecommendedResources,
  fetchResources,
  type LearningResourceDto,
  type ResourceCategory,
  type ResourceVerificationStatus,
} from "@/lib/phase5Api";

const VERIFICATION_BADGE: Record<
  ResourceVerificationStatus,
  { label: string; className: string }
> = {
  VERIFIED: {
    label: "Verified Link",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  FORMAT_VALIDATED: {
    label: "URL Format Validated (Not Live-Checked)",
    className: "border-sky-200 bg-sky-50 text-sky-800",
  },
  UNVERIFIED: {
    label: "Unverified",
    className: "border-amber-200 bg-amber-50 text-amber-900",
  },
};

const ResourceCard = ({ resource }: { resource: LearningResourceDto }) => {
  const badge = VERIFICATION_BADGE[resource.verificationStatus];
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            {resource.category}
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium ${badge.className}`}>
            {resource.verificationStatus === "VERIFIED" ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <ShieldCheck className="h-3 w-3" />
            )}
            {badge.label}
          </span>
        </div>

        <h3 className="mt-3 text-base font-bold text-slate-900">{resource.title}</h3>
        <p className="mt-0.5 text-xs font-medium text-slate-500">Source: {resource.source}</p>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">{resource.description}</p>

        {resource.matchReasons && resource.matchReasons.length > 0 && (
          <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50/60 px-2.5 py-1.5 text-xs text-sky-900">
            {resource.matchReasons[0]}
          </div>
        )}

        <div className="mt-3 flex flex-wrap gap-1">
          {resource.skills.slice(0, 5).map((sk) => (
            <span
              key={sk}
              className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
            >
              {sk}
            </span>
          ))}
        </div>
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => window.open(resource.url, "_blank", "noopener,noreferrer")}
        className="mt-4 w-full border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
      >
        Open Resource
        <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
      </Button>
    </div>
  );
};

const ResourceLibrary = () => {
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<ResourceCategory[]>([]);
  const [allResources, setAllResources] = useState<LearningResourceDto[]>([]);
  const [recommendedForYou, setRecommendedForYou] = useState<LearningResourceDto[]>([]);
  const [basedOnRoadmap, setBasedOnRoadmap] = useState<LearningResourceDto[]>([]);
  const [nextMilestoneTitle, setNextMilestoneTitle] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<"recommended" | "roadmap" | "all">("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");

  const loadResources = async () => {
    setLoading(true);
    setError(null);
    try {
      const [allRes, recRes] = await Promise.all([
        fetchResources({ category: selectedCategory }),
        isAuthenticated ? fetchRecommendedResources().catch(() => null) : Promise.resolve(null),
      ]);

      setCategories(Array.isArray(allRes.categories) ? allRes.categories : []);
      setAllResources(Array.isArray(allRes.resources) ? allRes.resources : []);

      if (recRes) {
        const recommended = Array.isArray(recRes.recommendedForYou) ? recRes.recommendedForYou : [];
        const roadmap = Array.isArray(recRes.basedOnRoadmap) ? recRes.basedOnRoadmap : [];
        setRecommendedForYou(recommended);
        setBasedOnRoadmap(roadmap);
        setNextMilestoneTitle(recRes.nextMilestoneTitle ?? null);
        if (recommended.length > 0 && activeTab === "all" && !searchTerm) {
          setActiveTab("recommended");
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load learning resources.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadResources();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCategory, isAuthenticated]);

  const sourceList =
    activeTab === "recommended"
      ? recommendedForYou
      : activeTab === "roadmap"
        ? basedOnRoadmap
        : allResources;

  const filteredList = sourceList.filter((r) => {
    if (selectedCategory !== "all" && r.category !== selectedCategory) return false;
    if (!searchTerm.trim()) return true;
    const q = searchTerm.trim().toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      r.source.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.skills.some((s) => s.toLowerCase().includes(q))
    );
  });

  return (
    <DashboardLayout pageTitle="Learning Resources" breadcrumbSection="Learning" allowGuestShell>
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
            <BookOpen className="h-3.5 w-3.5 text-brand-primary" />
            Learning Resource Discovery
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
            Curated Official Documentation & Practice Resources
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Connected to your active roadmap and missing skills. Every resource shows its source and
            honest URL verification status.
          </p>
        </div>

        {/* View Tabs + Filters */}
        <div className="mb-6 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
              {isAuthenticated && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveTab("recommended")}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === "recommended"
                        ? "bg-white text-brand-primary shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Recommended ({recommendedForYou.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab("roadmap")}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                      activeTab === "roadmap"
                        ? "bg-white text-brand-primary shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Based on Roadmap ({basedOnRoadmap.length})
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setActiveTab("all")}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === "all"
                    ? "bg-white text-brand-primary shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Resources ({allResources.length})
              </button>
            </div>

            {nextMilestoneTitle && activeTab === "roadmap" && (
              <span className="text-xs text-slate-500">
                Current focus: <strong className="text-slate-800">{nextMilestoneTitle}</strong>
              </span>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by skill, title, or platform..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading learning resources...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <AlertCircle className="mx-auto h-8 w-8 text-red-500" />
            <p className="mt-3 font-medium text-slate-900">{error}</p>
            <Button
              type="button"
              onClick={() => void loadResources()}
              className="mt-4 bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              Retry
            </Button>
          </div>
        ) : filteredList.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
            <BookOpen className="mx-auto h-9 w-9 text-slate-400" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              No matching resources found
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {activeTab !== "all"
                ? "Complete your assessment or generate a roadmap to see personalized recommendations, or browse All Resources."
                : "Try adjusting your search or category filter."}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setActiveTab("all");
                setSelectedCategory("all");
                setSearchTerm("");
              }}
              className="mt-4 border-slate-300 bg-white text-slate-700"
            >
              View All Resources
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filteredList.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default ResourceLibrary;
