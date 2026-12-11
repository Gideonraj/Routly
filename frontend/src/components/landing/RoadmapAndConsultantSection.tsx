import {
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Circle,
  Clock,
  Map,
  MessageSquareText,
  Sparkles,
  User,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface RoadmapAndConsultantSectionProps {
  isAuthenticated: boolean;
}

export const RoadmapAndConsultantSection = ({
  isAuthenticated,
}: RoadmapAndConsultantSectionProps) => {
  const navigate = useNavigate();

  return (
    <>
      {/* 9. Personalized Learning Section */}
      <section className="border-b border-brand-border bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left Copy */}
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-light px-3 py-1 text-xs font-semibold text-brand-primary">
                <Map className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                Structured Learning Roadmaps
              </span>

              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Not Just Career Advice. A Plan to Get There.
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                Whether you are in Class 9&ndash;12 exploring early foundations or a college student
                preparing for internships, CareerPath AI adapts to your current knowledge level and
                builds a step-by-step path toward your target role.
              </p>

              <ul className="mt-6 space-y-3 text-sm text-slate-700">
                {[
                  "Starts from the skills you already have and focuses on your exact gaps",
                  "Breaks large goals into clear phases, milestones, and mini-projects",
                  "Pairs each milestone with curated official documentation and practice labs",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <Button
                  type="button"
                  onClick={() => navigate(isAuthenticated ? "/roadmap" : "/register")}
                  className="rounded-xl bg-brand-primary px-5 text-brand-text hover:bg-brand-primary-hover"
                >
                  {isAuthenticated ? "View My Roadmap" : "Build Your Roadmap"}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </div>

            {/* Right: Visual Learning Roadmap Preview */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-brand-border bg-brand-bg p-5 shadow-sm sm:p-6">
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-brand-border bg-white p-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-primary">
                      Career Goal
                    </div>
                    <h3 className="mt-0.5 text-base font-bold text-slate-900">
                      Full Stack Web Developer
                    </h3>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {["HTML & CSS", "JavaScript", "React", "Node.js", "SQL"].map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-display text-2xl font-bold text-brand-primary">45%</div>
                    <div className="text-[11px] text-slate-500">Overall Progress</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 px-1">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                    <div className="h-full w-[45%] rounded-full bg-brand-primary" />
                  </div>
                </div>

                {/* Learning Milestones */}
                <div className="mt-5 space-y-3">
                  {[
                    {
                      phase: "Phase 1 • Completed",
                      title: "Web & Programming Foundations",
                      hours: "12h",
                      status: "done" as const,
                      resource: "MDN Web Docs — HTML & CSS Guide",
                    },
                    {
                      phase: "Phase 2 • In Progress",
                      title: "Modern JavaScript & React Components",
                      hours: "18h",
                      status: "active" as const,
                      resource: "React Official Learn Guide + Mini Project",
                    },
                    {
                      phase: "Phase 3 • Upcoming",
                      title: "Backend APIs, Databases & Deployment",
                      hours: "16h",
                      status: "upcoming" as const,
                      resource: "REST API & SQL Fundamentals Lab",
                    },
                  ].map((milestone) => (
                    <div
                      key={milestone.title}
                      className={`rounded-xl border p-4 ${
                        milestone.status === "active"
                          ? "border-brand-border bg-white shadow-sm"
                          : "border-slate-200/70 bg-white/75"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {milestone.status === "done" ? (
                            <CheckCircle2
                              className="mt-0.5 h-4 w-4 shrink-0 text-brand-success"
                              aria-hidden="true"
                            />
                          ) : milestone.status === "active" ? (
                            <span
                              className="mt-1.5 flex h-3 w-3 shrink-0 items-center justify-center rounded-full bg-brand-primary ring-4 ring-brand-light"
                              aria-hidden="true"
                            />
                          ) : (
                            <Circle
                              className="mt-0.5 h-4 w-4 shrink-0 text-slate-300"
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <div className="text-[11px] font-medium text-slate-500">
                              {milestone.phase}
                            </div>
                            <div className="text-sm font-semibold text-slate-900">
                              {milestone.title}
                            </div>
                            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600 ring-1 ring-slate-200/70">
                              <BookOpen className="h-3 w-3 text-brand-primary" aria-hidden="true" />
                              <span>Suggested: {milestone.resource}</span>
                            </div>
                          </div>
                        </div>

                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-500">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {milestone.hours}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. AI Consultant Section */}
      <section className="border-b border-brand-border bg-brand-surface py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            {/* Left: Chat Interface Preview */}
            <div className="order-2 lg:order-1 lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-brand-border bg-white shadow-sm">
                {/* Chat Header */}
                <div className="flex items-center justify-between border-b border-brand-border bg-slate-50/70 px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-primary text-brand-text">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-900">
                        AI Career Consultant
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Personalized Career Guidance Companion
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2.5 py-0.5 text-[11px] font-medium text-brand-primary">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Sample Conversation
                  </span>
                </div>

                {/* Chat Messages */}
                <div className="space-y-4 p-5">
                  {/* Student Message */}
                  <div className="flex items-start justify-end gap-2.5">
                    <div className="max-w-md rounded-2xl rounded-tr-sm bg-brand-primary px-4 py-3 text-xs leading-relaxed text-brand-text sm:text-sm">
                      I&apos;m in 2nd year college and enjoy both coding and analyzing datasets. How
                      do I decide between Software Development and Data Science?
                    </div>
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </div>

                  {/* AI Consultant Reply */}
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-light text-brand-primary ring-1 ring-brand-light">
                      <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div className="max-w-lg space-y-2.5 rounded-2xl rounded-tl-sm border border-brand-border bg-slate-50/70 px-4 py-3.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                      <p>
                        Both paths value strong problem-solving, but their daily work feels quite
                        different:
                      </p>
                      <ul className="space-y-1.5 pl-4 text-xs text-slate-600 sm:text-[13px]">
                        <li className="list-disc">
                          <strong className="text-slate-900">Software Development</strong> focuses
                          on designing and building products, APIs, and user interfaces.
                        </li>
                        <li className="list-disc">
                          <strong className="text-slate-900">Data Science</strong> focuses on
                          statistics, cleaning datasets, modeling patterns, and communicating
                          insights.
                        </li>
                      </ul>
                      <p className="text-xs text-slate-600 sm:text-[13px]">
                        A great next step is to build one small web app and one Python data analysis
                        notebook over the next two weeks to see which workflow energizes you more.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Chat Footer Prompt Chips */}
                <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3">
                  <div className="flex flex-wrap gap-2">
                    {[
                      "Compare required skills",
                      "Suggest beginner projects",
                      "Build a 6-week roadmap",
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => navigate("/career-consultation")}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-brand-border hover:text-brand-primary"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right Copy */}
            <div className="order-1 lg:order-2 lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-light px-3 py-1 text-xs font-semibold text-brand-primary">
                <MessageSquareText className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                AI Career Companion
              </span>

              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Have Questions About Your Future?
              </h2>

              <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
                Get personalized guidance, explore career possibilities and make more confident
                decisions with your AI career companion.
              </p>

              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                CareerPath AI provides structured information and learning recommendations to help
                you explore options thoughtfully — empowering your own decisions at every stage.
              </p>

              <div className="mt-7 flex flex-wrap gap-3">
                <Button
                  type="button"
                  onClick={() => navigate("/career-consultation")}
                  className="rounded-xl bg-brand-primary px-5 text-brand-text hover:bg-brand-primary-hover"
                >
                  Ask AI Career Consultant
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/ai-tutor")}
                  className="rounded-xl border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  Try AI Tutor
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default RoadmapAndConsultantSection;
