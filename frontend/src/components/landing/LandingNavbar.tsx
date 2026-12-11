import { ArrowRight, LogOut, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/context/AuthContext";

interface NavLinkItem {
  label: string;
  type: "scroll" | "route";
  target: string;
}

const NAV_LINKS: NavLinkItem[] = [
  { label: "Home", type: "scroll", target: "home" },
  { label: "Features", type: "scroll", target: "features" },
  { label: "How It Works", type: "scroll", target: "how-it-works" },
  { label: "Explore Careers", type: "route", target: "/careers" },
  { label: "Resources", type: "route", target: "/resources" },
];

export const LandingNavbar = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("home");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);

      const scrollPos = window.scrollY + 140;
      const howEl = document.getElementById("how-it-works");
      const featEl = document.getElementById("features");

      if (howEl && scrollPos >= howEl.offsetTop) {
        setActiveSection("how-it-works");
      } else if (featEl && scrollPos >= featEl.offsetTop) {
        setActiveSection("features");
      } else {
        setActiveSection("home");
      }
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNavClick = (item: NavLinkItem) => {
    setMobileOpen(false);
    if (item.type === "route") {
      navigate(item.target);
      return;
    }
    setActiveSection(item.target);
    const el = document.getElementById(item.target);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      setMobileOpen(false);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="sticky top-0 z-50 w-full bg-brand-bg/80 px-3 pt-3 backdrop-blur-md sm:px-6">
      <header
        className={`mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 rounded-2xl border px-3.5 transition-all duration-200 sm:px-5 ${
          scrolled
            ? "border-brand-border bg-white/95 shadow-[0_10px_30px_-10px_rgba(24,24,27,0.1)]"
            : "border-brand-border/90 bg-white/90 shadow-[0_4px_20px_-8px_rgba(24,24,27,0.06)]"
        }`}
      >
        {/* Left: Brand Logo */}
        <button
          type="button"
          onClick={() => handleNavClick({ label: "Home", type: "scroll", target: "home" })}
          className="flex shrink-0 items-center rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          aria-label="CareerPath AI Home"
        >
          <BrandLogo variant="full" size="sm" />
        </button>

        {/* Center: Floating Segmented Navigation Tray */}
        <nav
          aria-label="Landing page navigation"
          className="hidden items-center gap-0.5 rounded-full border border-brand-border/80 bg-brand-surface/75 p-1 lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive = item.type === "scroll" && activeSection === item.target;
            return (
              <button
                key={item.label}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => handleNavClick(item)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  isActive
                    ? "bg-white font-semibold text-brand-text shadow-sm"
                    : "font-medium text-brand-text-secondary hover:text-brand-text"
                }`}
              >
                {isActive && (
                  <span
                    className="h-1.5 w-1.5 rounded-full bg-brand-primary"
                    aria-hidden="true"
                  />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Auth Actions */}
        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          {!isLoading && isAuthenticated && user ? (
            <>
              <button
                type="button"
                onClick={() => void handleLogout()}
                disabled={loggingOut}
                title="Log Out"
                className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-brand-text-secondary transition-colors hover:bg-brand-surface hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{loggingOut ? "Signing out..." : "Log Out"}</span>
              </button>
              <Button
                type="button"
                size="sm"
                onClick={() => navigate("/dashboard")}
                className="h-8 rounded-full bg-brand-primary px-4 text-xs font-semibold text-brand-text shadow-sm transition-colors hover:bg-brand-primary-hover"
              >
                Open Dashboard
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => navigate("/login")}
                className="h-8 rounded-full px-3.5 text-xs font-medium text-brand-text-secondary transition-colors hover:bg-brand-surface hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                Log In
              </button>
              <Button
                type="button"
                size="sm"
                onClick={() => navigate("/register")}
                className="h-8 rounded-full bg-brand-primary px-4 text-xs font-semibold text-brand-text shadow-sm transition-colors hover:bg-brand-primary-hover"
              >
                Get Started
                <ArrowRight className="ml-1 h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex items-center lg:hidden">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Open navigation menu"
                className="h-8 w-8 rounded-full border-brand-border bg-white text-brand-text hover:bg-brand-surface"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex w-72 flex-col border-l border-brand-border bg-white text-brand-text"
            >
              <SheetHeader className="text-left">
                <SheetTitle className="text-brand-text">
                  <BrandLogo variant="full" size="md" />
                </SheetTitle>
              </SheetHeader>

              <div className="mt-6 flex flex-col gap-1">
                {NAV_LINKS.map((item) => {
                  const isActive = item.type === "scroll" && activeSection === item.target;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => handleNavClick(item)}
                      className={`flex items-center gap-2 rounded-[10px] px-3 py-2.5 text-left text-sm transition-colors ${
                        isActive
                          ? "bg-brand-light font-semibold text-brand-text"
                          : "font-medium text-brand-text-secondary hover:bg-brand-bg hover:text-brand-text"
                      }`}
                    >
                      {isActive && (
                        <span
                          className="h-1.5 w-1.5 rounded-full bg-brand-primary"
                          aria-hidden="true"
                        />
                      )}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-col gap-2.5 border-t border-brand-border pt-5">
                {!isLoading && isAuthenticated && user ? (
                  <>
                    <Button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate("/dashboard");
                      }}
                      className="h-10 w-full rounded-full bg-brand-primary font-semibold text-brand-text hover:bg-brand-primary-hover"
                    >
                      Open Dashboard
                      <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void handleLogout()}
                      disabled={loggingOut}
                      className="h-10 w-full rounded-full border-brand-border bg-white text-brand-text-secondary hover:bg-brand-surface hover:text-brand-text"
                    >
                      <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
                      {loggingOut ? "Signing out..." : "Log Out"}
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate("/login");
                      }}
                      className="h-10 w-full rounded-full border-brand-border bg-white text-brand-text hover:bg-brand-surface"
                    >
                      Log In
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        navigate("/register");
                      }}
                      className="h-10 w-full rounded-full bg-brand-primary font-semibold text-brand-text hover:bg-brand-primary-hover"
                    >
                      Get Started
                    </Button>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
    </div>
  );
};

export default LandingNavbar;
