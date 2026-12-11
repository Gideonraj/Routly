import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface FinalCtaAndFooterProps {
  isAuthenticated: boolean;
}

type InfoModalKey = "about" | "contact" | "privacy" | "terms" | null;

const INFO_CONTENT: Record<
  Exclude<InfoModalKey, null>,
  { title: string; subtitle: string; body: string[] }
> = {
  about: {
    title: "About CareerPath AI",
    subtitle: "Structured career discovery and learning guidance for students.",
    body: [
      "CareerPath AI is designed for school students (Classes 9–12) and college learners who want clear, practical direction when choosing a career and building real-world skills.",
      "By combining a transparent career assessment, skill gap analysis, structured learning roadmaps, a smart study planner, and AI-assisted guidance in one workspace, students can focus on consistent learning instead of guesswork.",
    ],
  },
  contact: {
    title: "Contact & Support",
    subtitle: "Need help with your account, roadmap, or study schedule?",
    body: [
      "For guidance on career choices, learning milestones, or study topics, you can use the built-in AI Career Consultant and AI Tutor directly inside the platform.",
      "For institutional inquiries, college partnerships, or technical support, reach out to your CareerPath AI workspace administrator or support team.",
    ],
  },
  privacy: {
    title: "Privacy Policy",
    subtitle: "How CareerPath AI handles your account and learning data.",
    body: [
      "Account passwords are securely hashed on the server and authenticated sessions use HttpOnly server-side cookies. Plaintext passwords are never stored in browser storage.",
      "Your assessment responses, skill gap snapshots, roadmaps, and study plans are stored solely to personalize your CareerPath AI workspace and track your progress.",
    ],
  },
  terms: {
    title: "Terms & Conditions",
    subtitle: "Guidelines for using CareerPath AI.",
    body: [
      "CareerPath AI provides educational career exploration tools, learning roadmaps, and AI-assisted study guidance to support informed decision-making.",
      "Recommendations and AI responses are informational resources and do not guarantee specific employment, admission, or career outcomes.",
    ],
  },
};

export const FinalCtaAndFooter = ({ isAuthenticated }: FinalCtaAndFooterProps) => {
  const navigate = useNavigate();
  const [activeModal, setActiveModal] = useState<InfoModalKey>(null);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const modalData = activeModal ? INFO_CONTENT[activeModal] : null;

  return (
    <>
      {/* 11. Final CTA Section */}
      <section className="bg-brand-bg py-16 sm:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl border border-brand-border bg-brand-surface px-6 py-12 text-center shadow-sm sm:px-12 sm:py-16">
            <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold tracking-tight text-brand-text sm:text-4xl">
              Your Future Doesn&apos;t Have to Be Uncertain.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-brand-text-secondary sm:text-base">
              Start understanding your strengths, exploring opportunities and building the skills
              that move you forward.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                size="lg"
                onClick={() => navigate(isAuthenticated ? "/dashboard" : "/register")}
                className="h-12 rounded-xl bg-brand-primary px-8 text-sm font-semibold text-brand-text shadow-sm hover:bg-brand-primary-hover"
              >
                Start Your Career Journey
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 12. Footer — Charcoal Background, White Text, Champagne Gold Highlights */}
      <footer className="border-t border-zinc-800 bg-brand-charcoal text-zinc-300">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand & Description */}
            <div className="md:col-span-5">
              <button
                type="button"
                onClick={() => scrollToSection("home")}
                className="flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                aria-label="CareerPath AI Home"
              >
                <BrandLogo variant="full" size="md" theme="dark" />
              </button>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-zinc-400">
                Helping students discover opportunities, develop skills and build a clearer future.
              </p>
            </div>

            {/* Platform Links */}
            <div className="md:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Platform
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection("home")}
                    className="text-zinc-300 transition-colors hover:text-brand-gold-soft"
                  >
                    Home
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => scrollToSection("features")}
                    className="text-zinc-300 transition-colors hover:text-brand-gold-soft"
                  >
                    Features
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigate("/careers")}
                    className="text-zinc-300 transition-colors hover:text-brand-gold-soft"
                  >
                    Explore Careers
                  </button>
                </li>
              </ul>
            </div>

            {/* Company & Legal Links */}
            <div className="md:col-span-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
                Company &amp; Legal
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("about")}
                    className="text-zinc-300 transition-colors hover:text-brand-gold-soft"
                  >
                    About Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("contact")}
                    className="text-zinc-300 transition-colors hover:text-brand-gold-soft"
                  >
                    Contact
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("privacy")}
                    className="text-zinc-300 transition-colors hover:text-brand-gold-soft"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setActiveModal("terms")}
                    className="text-zinc-300 transition-colors hover:text-brand-gold-soft"
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 border-t border-zinc-800 pt-6 text-xs text-zinc-400">
            &copy; {new Date().getFullYear()} <span className="text-brand-gold-soft">CareerPath AI</span>. All rights reserved.
          </div>
        </div>
      </footer>

      {/* Info / Legal Dialog so every footer link is functional */}
      <Dialog open={Boolean(activeModal)} onOpenChange={(open) => !open && setActiveModal(null)}>
        <DialogContent className="border-slate-200 bg-white text-slate-900 sm:max-w-lg">
          {modalData && (
            <>
              <DialogHeader>
                <DialogTitle className="text-lg font-semibold text-slate-900">
                  {modalData.title}
                </DialogTitle>
                <DialogDescription className="text-sm text-slate-500">
                  {modalData.subtitle}
                </DialogDescription>
              </DialogHeader>
              <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-600">
                {modalData.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <div className="mt-4 flex justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveModal(null)}
                  className="border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  Close
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};

export default FinalCtaAndFooter;
