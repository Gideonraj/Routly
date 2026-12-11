import {
  ArrowRight,
  BarChart3,
  Brain,
  Cloud,
  Code2,
  Palette,
  Shield,
  type LucideIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

interface CareerCategory {
  title: string;
  description: string;
  skills: string[];
  icon: LucideIcon;
  searchQuery: string;
}

const CAREER_CATEGORIES: CareerCategory[] = [
  {
    title: "Software Development",
    description:
      "Design, build, and maintain web, mobile, and backend applications used by people every day.",
    skills: ["JavaScript", "React", "Node.js", "Git"],
    icon: Code2,
    searchQuery: "Software",
  },
  {
    title: "Artificial Intelligence & Machine Learning",
    description:
      "Build intelligent models and systems that learn from data, automate workflows, and solve complex problems.",
    skills: ["Python", "Machine Learning", "Math & Stats", "Deep Learning"],
    icon: Brain,
    searchQuery: "AI",
  },
  {
    title: "Data Science & Analytics",
    description:
      "Transform raw data into clear insights, visual dashboards, and evidence-backed product decisions.",
    skills: ["SQL", "Python", "Data Visualization", "Statistics"],
    icon: BarChart3,
    searchQuery: "Data",
  },
  {
    title: "Cybersecurity",
    description:
      "Protect applications, networks, and sensitive systems by identifying vulnerabilities and defending infrastructure.",
    skills: ["Networking", "Linux", "Security Fundamentals", "Risk Analysis"],
    icon: Shield,
    searchQuery: "Security",
  },
  {
    title: "Cloud Computing",
    description:
      "Architect, deploy, and scale reliable cloud infrastructure and automated delivery pipelines.",
    skills: ["Cloud Basics", "Docker", "CI/CD", "Linux"],
    icon: Cloud,
    searchQuery: "Cloud",
  },
  {
    title: "Design & Product",
    description:
      "Shape intuitive user experiences, conduct user research, and guide digital products from idea to launch.",
    skills: ["UI/UX Design", "Figma", "Prototyping", "Product Thinking"],
    icon: Palette,
    searchQuery: "Design",
  },
];

export const CareerExplorationSection = () => {
  const navigate = useNavigate();

  return (
    <section id="careers" className="border-b border-brand-border bg-brand-surface py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center rounded-full border border-brand-border bg-brand-light px-3 py-1 text-xs font-semibold text-brand-primary">
              Career Explorer
            </span>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Explore Careers That Shape Tomorrow
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              Understand core domains, typical responsibilities, and the foundational skills
              required to get started.
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/careers")}
            className="rounded-xl border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900"
          >
            View All Career Paths
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {CAREER_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <article
                key={category.title}
                className="flex flex-col justify-between rounded-2xl border border-brand-border bg-white p-6 shadow-sm transition-all duration-200 hover:border-brand-border hover:shadow-md"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-brand-border bg-brand-light text-brand-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold tracking-tight text-slate-900">
                    {category.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {category.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {category.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      navigate(`/careers?search=${encodeURIComponent(category.searchQuery)}`)
                    }
                    className="w-full justify-between rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-brand-border hover:bg-brand-light/40 hover:text-brand-primary"
                  >
                    <span>Explore</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CareerExplorationSection;
