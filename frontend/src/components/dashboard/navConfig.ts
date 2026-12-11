import {
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  ClipboardCheck,
  Compass,
  LayoutDashboard,
  Map,
  MessageSquareText,
  Settings,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const SIDEBAR_NAV_GROUPS: NavGroup[] = [
  {
    title: "MAIN",
    items: [
      { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { label: "Career Assessment", path: "/assessment", icon: ClipboardCheck },
      { label: "Explore Careers", path: "/careers", icon: Compass },
      { label: "Skill Gap Analysis", path: "/skill-gap", icon: Target },
    ],
  },
  {
    title: "LEARNING",
    items: [
      { label: "My Learning Roadmap", path: "/roadmap", icon: Map },
      { label: "AI Tutor", path: "/ai-tutor", icon: Bot },
      { label: "Learning Resources", path: "/resources", icon: BookOpen },
      { label: "Study Planner", path: "/study-planner", icon: Calendar },
      { label: "Progress Analytics", path: "/progress", icon: BarChart3 },
    ],
  },
  {
    title: "AI TOOLS",
    items: [{ label: "AI Career Consultant", path: "/career-consultation", icon: MessageSquareText }],
  },
];

export const ALL_NAV_ITEMS: NavItem[] = [
  ...SIDEBAR_NAV_GROUPS.flatMap((g) => g.items),
  { label: "Notifications", path: "/notifications", icon: Sparkles },
  { label: "Settings & Profile", path: "/profile", icon: Settings },
];
