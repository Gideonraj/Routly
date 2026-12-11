import {
  ArrowUpRight,
  BookOpen,
  Bot,
  Calendar,
  ClipboardCheck,
  Compass,
  Map,
  MessageSquareText,
  Target,
  type LucideIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

interface FeatureItem {
  title: string;
  description: string;
  icon: LucideIcon;
  path: string;
}

const FEATURES: FeatureItem[] = [
  {
    title: "AI Career Assessment",
    description: "Discover your interests, strengths and career preferences.",
    icon: ClipboardCheck,
    path: "/assessment",
  },
  {
    title: "Career Discovery",
    description: "Explore career paths, job roles and emerging opportunities.",
    icon: Compass,
    path: "/careers",
  },
  {
    title: "Skill Gap Analysis",
    description: "Understand the skills you have and the skills you need.",
    icon: Target,
    path: "/skill-gap",
  },
  {
    title: "Personalized Learning Roadmap",
    description: "Get a structured step-by-step learning journey.",
    icon: Map,
    path: "/roadmap",
  },
  {
    title: "AI Career Consultant",
    description: "Get personalized guidance and career-related answers.",
    icon: MessageSquareText,
    path: "/career-consultation",
  },
  {
    title: "AI Tutor",
    description: "Learn difficult concepts with interactive AI assistance.",
    icon: Bot,
    path: "/ai-tutor",
  },
  {
    title: "Learning Resources",
    description: "Discover curated courses, tutorials and learning materials.",
    icon: BookOpen,
    path: "/resources",
  },
  {
    title: "Smart Study Planner",
    description: "Organize your learning goals and daily activities.",
    icon: Calendar,
    path: "/study-planner",
  },
];

export const FeaturesSection = () => {
  const navigate = useNavigate();

  return (
    <section id="features" className="border-b border-brand-border bg-brand-surface py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-light px-3 py-1 text-xs font-semibold text-brand-primary">
            Platform Capabilities
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Everything You Need to Shape Your Future
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Every tool works together so you can move seamlessly from self-discovery to daily
            learning execution.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <button
                key={feature.title}
                type="button"
                onClick={() => navigate(feature.path)}
                className="group flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-border hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-brand-light text-brand-primary transition-colors group-hover:bg-brand-primary group-hover:text-brand-text">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <ArrowUpRight
                      className="h-4 w-4 text-slate-300 transition-colors group-hover:text-brand-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {feature.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default FeaturesSection;
