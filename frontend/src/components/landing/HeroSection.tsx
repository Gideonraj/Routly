import {
  ArrowRight,
  Award,
  Bot,
  CheckCircle2,
  Compass,
  LayoutDashboard,
  Map,
  Target,
} from "lucide-react";
import { BrandLogo, BrandLogoMark } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";

interface HeroSectionProps {
  isAuthenticated: boolean;
  onGetStarted: () => void;
  onExploreHowItWorks: () => void;
}

export const HeroSection = ({
  isAuthenticated,
  onGetStarted,
  onExploreHowItWorks,
}: HeroSectionProps) => {
  return (
    <section
      id="home"
      className="relative overflow-hidden border-b border-brand-border bg-brand-bg"
    >
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
        {/* Centered Hero Copy */}
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-brand-border bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-text shadow-sm">
            <BrandLogoMark className="h-4 w-4 rounded" />
            <span>Your Future, Powered by AI</span>
          </div>

          <h1 className="mt-6 font-display text-4xl font-bold leading-[1.12] tracking-tight text-brand-text sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
            Discover Your Path.
            <span className="mt-1.5 block text-brand-primary">Build Your Future.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-brand-muted sm:text-lg">
            Confused about what comes next? CareerPath AI helps you discover the right career,
            understand the skills you need, and create a personalized roadmap to achieve your goals.
          </p>

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button
              type="button"
              size="lg"
              onClick={onGetStarted}
              className="h-12 w-full rounded-xl bg-brand-primary px-7 text-sm font-semibold text-brand-text shadow-sm transition-colors hover:bg-brand-primary-hover sm:w-auto"
            >
              {isAuthenticated ? "Open Your Workspace" : "Get Started for Free"}
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              onClick={onExploreHowItWorks}
              className="h-12 w-full rounded-xl border-brand-border bg-white px-7 text-sm font-semibold text-brand-text hover:bg-brand-surface sm:w-auto"
            >
              Explore How It Works
            </Button>
          </div>

          <p className="mt-6 text-xs font-medium tracking-wide text-brand-muted">
            Personalized Guidance &nbsp;&bull;&nbsp; Smart Learning &nbsp;&bull;&nbsp; Career Clarity
          </p>
        </div>

        {/* Realistic SaaS Dashboard Product Preview */}
        <div className="mx-auto mt-14 max-w-5xl">
          <div className="overflow-hidden rounded-2xl border border-brand-border bg-brand-surface shadow-[0_20px_50px_-20px_rgba(17,24,39,0.12)]">
            {/* App Window Chrome */}
            <div className="flex items-center justify-between border-b border-brand-border bg-white px-4 py-3">
              <div className="flex items-center gap-1.5" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200" />
              </div>
              <div className="rounded-md border border-brand-border bg-brand-surface px-3 py-1 text-[11px] font-medium text-brand-muted">
                CareerPath AI &mdash; Student Workspace Preview
              </div>
              <div className="hidden text-[11px] font-medium text-brand-primary sm:block">
                Sample View
              </div>
            </div>

            {/* App Body */}
            <div className="grid grid-cols-1 md:grid-cols-12">
              {/* Mini Sidebar Preview */}
              <aside
                aria-hidden="true"
                className="hidden border-r border-brand-border bg-white p-4 md:col-span-3 md:block"
              >
                <div className="pb-4">
                  <BrandLogo variant="full" size="sm" />
                </div>
                <div className="space-y-1 text-xs">
                  {[
                    { label: "Dashboard", icon: LayoutDashboard, active: true },
                    { label: "Explore Careers", icon: Compass, active: false },
                    { label: "Skill Gap Analysis", icon: Target, active: false },
                    { label: "Learning Roadmap", icon: Map, active: false },
                    { label: "AI Career Consultant", icon: Bot, active: false },
                  ].map((nav) => (
                    <div
                      key={nav.label}
                      className={`flex items-center gap-2 rounded-lg px-2.5 py-2 font-medium ${
                        nav.active
                          ? "bg-brand-light text-brand-primary"
                          : "text-brand-muted"
                      }`}
                    >
                      <nav.icon className="h-3.5 w-3.5" />
                      <span className="truncate">{nav.label}</span>
                    </div>
                  ))}
                </div>

                {/* AI Career Assistant Preview Widget */}
                <div className="mt-5 rounded-xl border border-brand-border bg-brand-light p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-brand-text">
                    <Bot className="h-3.5 w-3.5 text-brand-primary" />
                    AI Career Assistant
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed text-brand-text-secondary">
                    &ldquo;Focus on JavaScript fundamentals before diving into React components this week.&rdquo;
                  </p>
                </div>
              </aside>

              {/* Main Workspace Preview */}
              <div className="space-y-4 p-4 sm:p-6 md:col-span-9">
                {/* Top Row: Readiness Score + Skill Progress */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Career Readiness Score */}
                  <div className="rounded-xl border border-brand-border bg-white p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-brand-muted">
                        Career Readiness Score
                      </span>
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-light text-brand-primary">
                        <Award className="h-4 w-4" aria-hidden="true" />
                      </div>
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="font-display text-2xl font-bold text-brand-text">74%</span>
                      <span className="rounded-full bg-brand-light px-2 py-0.5 text-[10px] font-semibold text-brand-primary">
                        Full Stack Developer
                      </span>
                    </div>
                    <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full w-[74%] rounded-full bg-brand-primary" />
                    </div>
                  </div>

                  {/* Skill Progress */}
                  <div className="rounded-xl border border-brand-border bg-white p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-brand-muted">Skill Progress</span>
                      <span className="text-[11px] font-semibold text-brand-success">
                        4 of 6 core skills
                      </span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {[
                        { name: "HTML, CSS & Responsive UI", pct: 90 },
                        { name: "JavaScript & TypeScript", pct: 70 },
                        { name: "Backend APIs & Databases", pct: 45 },
                      ].map((skill) => (
                        <div key={skill.name}>
                          <div className="flex justify-between text-[11px]">
                            <span className="font-medium text-brand-text">{skill.name}</span>
                            <span className="text-brand-muted">{skill.pct}%</span>
                          </div>
                          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-brand-primary"
                              style={{ width: `${skill.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Row: Recommended Careers + Personalized Roadmap */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* Recommended Career Paths */}
                  <div className="rounded-xl border border-brand-border bg-white p-4">
                    <div className="text-xs font-semibold text-brand-text">
                      Recommended Career Paths
                    </div>
                    <div className="mt-3 space-y-2">
                      {[
                        { role: "Full Stack Developer", tag: "Software Development" },
                        { role: "AI / ML Engineer", tag: "Artificial Intelligence" },
                        { role: "Data Analyst", tag: "Data & Analytics" },
                      ].map((item, idx) => (
                        <div
                          key={item.role}
                          className="flex items-center justify-between rounded-lg border border-brand-border/70 bg-brand-surface px-3 py-2"
                        >
                          <div>
                            <div className="text-xs font-semibold text-brand-text">{item.role}</div>
                            <div className="text-[10px] text-brand-muted">{item.tag}</div>
                          </div>
                          <span className="rounded-md border border-brand-border bg-white px-2 py-0.5 text-[10px] font-semibold text-brand-primary">
                            #{idx + 1} Fit
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Personalized Learning Roadmap */}
                  <div className="rounded-xl border border-brand-border bg-white p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-brand-text">
                        Personalized Learning Roadmap
                      </span>
                      <span className="text-[11px] font-medium text-brand-primary">Phase 2 of 4</span>
                    </div>
                    <div className="mt-3 space-y-2.5 text-xs">
                      <div className="flex items-center gap-2 text-brand-muted">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-success" />
                        <span className="line-through">Web Foundations &amp; Git</span>
                      </div>
                      <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-brand-light px-2.5 py-2 font-medium text-brand-text">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-brand-primary" />
                        <span>Interactive React &amp; State Management</span>
                      </div>
                      <div className="flex items-center gap-2 text-brand-muted">
                        <span className="h-2 w-2 shrink-0 rounded-full bg-slate-300" />
                        <span>REST APIs &amp; Portfolio Capstone</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
