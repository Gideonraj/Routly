import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bot,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  HelpCircle,
  MessageSquareText,
  Settings,
} from "lucide-react";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { SIDEBAR_NAV_GROUPS, type NavItem } from "./navConfig";

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const Sidebar = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onMobileOpenChange,
}: SidebarProps) => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [helpOpen, setHelpOpen] = useState(false);

  const handleNavigate = (path: string) => {
    onMobileOpenChange(false);
    navigate(path);
  };

  const renderNavButton = (item: NavItem, isCollapsed: boolean) => {
    const isActive =
      pathname === item.path ||
      (item.path === "/assessment" && pathname.startsWith("/assessment"));
    const Icon = item.icon;

    const button = (
      <button
        key={item.path}
        type="button"
        aria-current={isActive ? "page" : undefined}
        onClick={() => handleNavigate(item.path)}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-[8px] px-3 py-2.5 text-[13.5px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary",
          isCollapsed ? "justify-center px-2" : "justify-start",
          isActive
            ? "bg-brand-light font-semibold text-brand-text before:absolute before:bottom-1.5 before:left-0 before:top-1.5 before:w-[3px] before:rounded-r-full before:bg-brand-primary"
            : "font-medium text-brand-text-secondary hover:bg-brand-bg hover:text-brand-text",
        )}
      >
        <Icon
          className={cn(
            "h-[17px] w-[17px] shrink-0 transition-colors",
            isActive
              ? "text-brand-primary"
              : "text-brand-muted group-hover:text-brand-text",
          )}
          aria-hidden="true"
        />
        {!isCollapsed && <span className="truncate">{item.label}</span>}
      </button>
    );

    if (isCollapsed) {
      return (
        <Tooltip key={item.path} delayDuration={150}>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent
            side="right"
            className="border-zinc-800 bg-brand-charcoal text-xs font-medium text-white"
          >
            {item.label}
          </TooltipContent>
        </Tooltip>
      );
    }

    return button;
  };

  const renderSidebarBody = (isCollapsed: boolean, showCollapseToggle: boolean) => (
    <div className="flex h-full flex-col bg-white">
      {/* Brand Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-brand-border px-4",
          isCollapsed ? "justify-center px-2" : "justify-between",
        )}
      >
        <button
          type="button"
          onClick={() => handleNavigate("/")}
          className="flex items-center rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          aria-label="CareerPath AI Home"
        >
          <BrandLogo
            variant={isCollapsed ? "icon" : "full"}
            size="md"
            subtitle={isCollapsed ? undefined : "Career Workspace"}
          />
        </button>

        {showCollapseToggle && !isCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-muted transition-colors hover:bg-brand-surface hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Expand toggle when collapsed */}
      {showCollapseToggle && isCollapsed && (
        <div className="flex justify-center border-b border-brand-border py-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand sidebar"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-brand-muted transition-colors hover:bg-brand-surface hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <nav
        aria-label="Sidebar navigation"
        className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-5"
      >
        <div className="space-y-6">
          {SIDEBAR_NAV_GROUPS.map((group) => (
            <div key={group.title}>
              {!isCollapsed ? (
                <div className="mb-2 px-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-brand-muted">
                  {group.title}
                </div>
              ) : (
                <div className="mx-auto mb-2.5 h-px w-6 bg-brand-border" aria-hidden="true" />
              )}
              <div className="space-y-1">
                {group.items.map((item) => renderNavButton(item, isCollapsed))}
              </div>
            </div>
          ))}
        </div>

        {/* Workspace Quick-Launch Card (fills sidebar cleanly when expanded) */}
        {!isCollapsed && (
          <div className="mt-6 rounded-[12px] border border-brand-border bg-brand-bg p-3.5">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-brand-charcoal text-brand-gold-soft">
                <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-brand-text">AI Study Companion</div>
                <div className="text-[11px] text-brand-muted">Instant concept &amp; career help</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleNavigate("/ai-tutor")}
              className="mt-3 flex w-full items-center justify-center rounded-[8px] bg-brand-primary px-3 py-1.5 text-xs font-semibold text-brand-text shadow-sm transition-colors hover:bg-brand-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              Ask AI Tutor
            </button>
          </div>
        )}
      </nav>

      {/* Bottom Section: Settings, Help & Support, User Profile */}
      <div className="shrink-0 border-t border-brand-border bg-brand-bg/50 p-3">
        <div className="space-y-0.5">
          {renderNavButton({ label: "Settings", path: "/profile", icon: Settings }, isCollapsed)}

          {isCollapsed ? (
            <Tooltip delayDuration={150}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setHelpOpen(true)}
                  className="group flex w-full items-center justify-center rounded-lg px-2 py-2 text-[13.5px] font-medium text-brand-text-secondary transition-colors hover:bg-brand-surface hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                >
                  <HelpCircle
                    className="h-[17px] w-[17px] shrink-0 text-brand-muted group-hover:text-brand-text"
                    aria-hidden="true"
                  />
                </button>
              </TooltipTrigger>
              <TooltipContent
                side="right"
                className="border-zinc-800 bg-brand-charcoal text-xs font-medium text-white"
              >
                Help &amp; Support
              </TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={() => setHelpOpen(true)}
              className="group flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium text-brand-text-secondary transition-colors hover:bg-brand-surface hover:text-brand-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <HelpCircle
                className="h-[17px] w-[17px] shrink-0 text-brand-muted group-hover:text-brand-text"
                aria-hidden="true"
              />
              <span className="truncate">Help &amp; Support</span>
            </button>
          )}
        </div>

        {/* User Profile Card */}
        <button
          type="button"
          onClick={() => handleNavigate("/profile")}
          className={cn(
            "mt-3 flex w-full items-center gap-2.5 rounded-[10px] border border-brand-border bg-white p-2 text-left shadow-sm transition-colors hover:border-brand-primary/60 hover:bg-brand-light/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary",
            isCollapsed && "justify-center p-1.5",
          )}
          aria-label="Open user profile"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-charcoal text-xs font-semibold text-brand-gold-soft">
            {getInitials(user?.name)}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-semibold text-brand-text">
                {user?.name || "Student Account"}
              </div>
              <div className="truncate text-[11px] text-brand-muted">
                {user?.email || "View profile"}
              </div>
            </div>
          )}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden border-r border-brand-border bg-white transition-[width] duration-200 ease-in-out lg:block",
          collapsed ? "w-[72px]" : "w-64",
        )}
      >
        {renderSidebarBody(collapsed, true)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="w-72 border-r border-brand-border bg-white p-0 text-brand-text"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Navigation Menu</SheetTitle>
          </SheetHeader>
          {renderSidebarBody(false, false)}
        </SheetContent>
      </Sheet>

      {/* Help & Support Dialog */}
      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="border-brand-border bg-white text-brand-text sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold text-brand-text">
              Help &amp; Support
            </DialogTitle>
            <DialogDescription className="text-sm text-brand-muted">
              Get guidance on your career path, roadmap, or study schedule.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2 space-y-2.5">
            <button
              type="button"
              onClick={() => {
                setHelpOpen(false);
                navigate("/ai-tutor");
              }}
              className="flex w-full items-start gap-3 rounded-xl border border-brand-border p-3.5 text-left transition-colors hover:border-brand-primary/60 hover:bg-brand-light/50"
            >
              <Bot className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" />
              <div>
                <div className="text-sm font-medium text-brand-text">Ask AI Tutor</div>
                <div className="text-xs text-brand-muted">
                  Get instant explanations, coding practice, and interview prep.
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setHelpOpen(false);
                navigate("/career-consultation");
              }}
              className="flex w-full items-start gap-3 rounded-xl border border-brand-border p-3.5 text-left transition-colors hover:border-brand-primary/60 hover:bg-brand-light/50"
            >
              <MessageSquareText className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" />
              <div>
                <div className="text-sm font-medium text-brand-text">AI Career Consultant</div>
                <div className="text-xs text-brand-muted">
                  Discuss career transitions, role comparisons, and next steps.
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => {
                setHelpOpen(false);
                navigate("/assessment");
              }}
              className="flex w-full items-start gap-3 rounded-xl border border-brand-border p-3.5 text-left transition-colors hover:border-brand-primary/60 hover:bg-brand-light/50"
            >
              <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-primary" />
              <div>
                <div className="text-sm font-medium text-brand-text">Retake Career Assessment</div>
                <div className="text-xs text-brand-muted">
                  Update your skills and interests to refresh recommendations.
                </div>
              </div>
            </button>
          </div>
          <div className="mt-2 flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setHelpOpen(false)}
              className="border-brand-border bg-white text-brand-text hover:bg-brand-surface"
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Sidebar;
