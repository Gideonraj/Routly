import { ClipboardCheck, Compass, Map, Target } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Discover Yourself",
    description: "Complete your career assessment to map your interests, strengths, and study pace.",
    icon: ClipboardCheck,
  },
  {
    number: "02",
    title: "Explore Opportunities",
    description: "Discover suitable career paths, typical roles, and day-to-day responsibilities.",
    icon: Compass,
  },
  {
    number: "03",
    title: "Identify Skill Gaps",
    description: "Understand what skills you already have and which ones you need to learn next.",
    icon: Target,
  },
  {
    number: "04",
    title: "Follow Your Roadmap",
    description: "Build skills step by step, follow weekly study sessions, and track real progress.",
    icon: Map,
  },
];

export const HowItWorksSection = () => {
  return (
    <section id="how-it-works" className="border-b border-brand-border bg-white py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600">
            How It Works
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Your Journey From Confusion to Confidence
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Four clear steps designed to turn big career questions into an actionable weekly plan.
          </p>
        </div>

        {/* Desktop Horizontal Timeline / Mobile Vertical Timeline */}
        <div className="relative mt-14">
          {/* Connecting rail on desktop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-12 right-12 top-6 hidden h-px bg-slate-200 lg:block"
          />
          {/* Connecting rail on mobile */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-6 left-6 top-6 w-px bg-slate-200 lg:hidden"
          />

          <ol className="grid grid-cols-1 gap-8 lg:grid-cols-4 lg:gap-6">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.number} className="relative flex gap-5 lg:flex-col lg:gap-0">
                  <div className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-brand-border bg-white text-brand-primary shadow-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>

                  <div className="lg:mt-6">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-primary">
                      Step {step.number}
                    </span>
                    <h3 className="mt-1.5 text-base font-semibold text-slate-900">{step.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">
                      {step.description}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
