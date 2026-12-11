import { useNavigate } from "react-router-dom";

import { CareerExplorationSection } from "@/components/landing/CareerExplorationSection";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { FinalCtaAndFooter } from "@/components/landing/FinalCtaAndFooter";
import { HeroSection } from "@/components/landing/HeroSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { RoadmapAndConsultantSection } from "@/components/landing/RoadmapAndConsultantSection";
import { ValueAndProblemSection } from "@/components/landing/ValueAndProblemSection";
import { useAuth } from "@/context/AuthContext";

const Index = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleGetStarted = () => {
    navigate(isAuthenticated ? "/dashboard" : "/register");
  };

  const handleExploreHowItWorks = () => {
    const target = document.getElementById("how-it-works");
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-white text-slate-900">
      <LandingNavbar />

      <main>
        <HeroSection
          isAuthenticated={isAuthenticated}
          onGetStarted={handleGetStarted}
          onExploreHowItWorks={handleExploreHowItWorks}
        />

        <ValueAndProblemSection />

        <FeaturesSection />

        <HowItWorksSection />

        <CareerExplorationSection />

        <RoadmapAndConsultantSection isAuthenticated={isAuthenticated} />
      </main>

      <FinalCtaAndFooter isAuthenticated={isAuthenticated} />
    </div>
  );
};

export default Index;
