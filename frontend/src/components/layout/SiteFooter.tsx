import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/brand/BrandLogo";

const SiteFooter = () => {
  const navigate = useNavigate();

  return (
    <footer className="border-t border-zinc-800 bg-brand-charcoal text-zinc-300">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4">
          <div>
            <BrandLogo variant="full" size="sm" theme="dark" />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-zinc-400">
              AI-powered career guidance, skill gap analysis, personalized learning roadmaps, and
              study planning built for measurable student progress.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Career Intelligence
            </h4>
            <div className="mt-3 space-y-2 text-sm">
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/assessment")}
              >
                Career Assessment
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/careers")}
              >
                Explore Careers
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/skill-gap")}
              >
                Skill Gap Analysis
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/career-consultation")}
              >
                AI Career Consultant
              </button>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Learning &amp; Planning
            </h4>
            <div className="mt-3 space-y-2 text-sm">
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/roadmap")}
              >
                My Learning Roadmap
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/study-planner")}
              >
                Study Planner
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/resources")}
              >
                Learning Resources
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/ai-tutor")}
              >
                AI Tutor
              </button>
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Workspace
            </h4>
            <div className="mt-3 space-y-2 text-sm">
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/dashboard")}
              >
                Dashboard
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/progress")}
              >
                Progress Analytics
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/notifications")}
              >
                Notifications
              </button>
              <button
                type="button"
                className="block text-zinc-300 transition-colors hover:text-brand-gold-soft"
                onClick={() => navigate("/profile")}
              >
                Settings &amp; Profile
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-zinc-800 pt-6 text-xs text-zinc-400">
          © 2026 <span className="text-brand-gold-soft">CareerPath AI</span>. Built for structured
          career clarity and personalized learning.
        </div>
      </div>
    </footer>
  );
};

export default SiteFooter;
