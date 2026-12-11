import {
  Compass,
  HelpCircle,
  Layers,
  Route,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";

const VALUE_PILLARS = [
  {
    icon: Sparkles,
    title: "Discover your strengths",
    description:
      "Uncover your natural interests, problem-solving style, and academic strengths through a structured career assessment.",
  },
  {
    icon: Compass,
    title: "Understand future opportunities",
    description:
      "Explore modern career roles across technology and product domains with clear descriptions and real skill expectations.",
  },
  {
    icon: ShieldCheck,
    title: "Build skills with confidence",
    description:
      "Replace guesswork with a step-by-step roadmap, curated resources, and a realistic weekly study schedule.",
  },
];

const STUDENT_PROBLEMS = [
  {
    icon: HelpCircle,
    title: "Too Many Career Options",
    description:
      "Students don't know which career matches their interests, strengths, or long-term goals.",
  },
  {
    icon: Layers,
    title: "Unclear Skill Requirements",
    description:
      "Students don't know what practical skills companies and modern industries actually expect.",
  },
  {
    icon: Route,
    title: "No Clear Learning Direction",
    description:
      "Students struggle to turn broad career ambitions into a structured, weekly learning plan.",
  },
];

export const ValueAndProblemSection = () => {
  return (
    <>
      {/* 4. Trust / Value Section */}
      <section className="border-b border-brand-border bg-brand-surface py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Your Career Journey Starts With Clarity
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Built for school students (Classes 9&ndash;12) and college learners looking for
              structured, honest guidance.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {VALUE_PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm transition-colors hover:border-brand-border"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-brand-border bg-brand-light text-brand-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Problem Section */}
      <section className="border-b border-brand-border bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
              Why Students Feel Stuck
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Choosing a Career Shouldn&apos;t Feel Confusing.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {STUDENT_PROBLEMS.map((problem, index) => {
              const Icon = problem.icon;
              return (
                <div
                  key={problem.title}
                  className="rounded-2xl border border-brand-border bg-slate-50/60 p-6"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-400">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-semibold text-slate-900">{problem.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {problem.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-brand-border bg-brand-light/60 px-6 py-5 text-center">
            <div className="flex flex-col items-center justify-center gap-2 sm:flex-row">
              <TrendingUp className="h-5 w-5 shrink-0 text-brand-primary" aria-hidden="true" />
              <p className="text-sm font-medium text-brand-text sm:text-base">
                CareerPath AI brings career discovery, skill development and personalized guidance
                together in one platform.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default ValueAndProblemSection;
