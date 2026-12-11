import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
  X,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/context/AuthContext";
import { fetchNotifications } from "@/lib/phase5Api";
import { ALL_NAV_ITEMS } from "./navConfig";

interface TopNavbarProps {
  pageTitle: string;
  breadcrumbSection?: string;
  onOpenMobileSidebar: () => void;
}

function getInitials(name?: string | null): string {
  if (!name) return "U";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const TopNavbar = ({
  pageTitle,
  breadcrumbSection = "Workspace",
  onOpenMobileSidebar,
}: TopNavbarProps) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void fetchNotifications()
      .then((res) => setUnreadCount(res.unreadCount))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ALL_NAV_ITEMS.slice(0, 6);
    return ALL_NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(q));
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (filteredItems.length > 0) {
      setSearchOpen(false);
      setSearchQuery("");
      navigate(filteredItems[0].path);
    } else {
      setSearchOpen(false);
      navigate(`/careers?search=${encodeURIComponent(trimmed)}`);
    }
  };

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate("/", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-brand-border bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Left: Mobile menu button + Breadcrumb / Page Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
          <span className="hidden text-slate-400 sm:inline">{breadcrumbSection}</span>
          <ChevronRight className="hidden h-3.5 w-3.5 text-slate-300 sm:inline" aria-hidden="true" />
          <span className="truncate font-semibold text-slate-900">{pageTitle}</span>
        </nav>
      </div>

      {/* Right: Search + Notifications + Profile Dropdown */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Search Input with quick jump dropdown */}
        <div ref={searchContainerRef} className="relative hidden sm:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Jump to page or search careers..."
              aria-label="Search pages or careers"
              className="h-9 w-56 rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 transition-all focus:w-72 focus:border-brand-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary/20 lg:w-64"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>

          {searchOpen && (
            <div className="absolute right-0 mt-2 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <div className="px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                {searchQuery.trim() ? "Matching Pages" : "Quick Navigation"}
              </div>
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery("");
                        navigate(item.path);
                      }}
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 hover:text-brand-primary"
                    >
                      <Icon className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{item.label}</span>
                    </button>
                  );
                })
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    navigate(`/careers?search=${encodeURIComponent(searchQuery.trim())}`);
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-medium text-brand-primary hover:bg-brand-light/60"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Search careers for &ldquo;{searchQuery.trim()}&rdquo;</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <button
          type="button"
          onClick={() => navigate("/notifications")}
          aria-label={
            unreadCount > 0 ? `Notifications (${unreadCount} unread)` : "Notifications"
          }
          className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-brand-border bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-semibold text-brand-text ring-2 ring-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>

        {/* User Avatar & Profile Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Open profile menu"
              className="flex items-center gap-2 rounded-xl border border-brand-border bg-white py-1 pl-1 pr-2.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-primary text-xs font-semibold text-brand-text">
                {getInitials(user?.name)}
              </div>
              <span className="hidden max-w-[120px] truncate text-xs font-medium text-slate-700 md:inline">
                {user?.name || "Account"}
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="w-56 rounded-xl border border-slate-200 bg-white p-1.5 text-slate-900 shadow-lg"
          >
            <DropdownMenuLabel className="px-2.5 py-2 font-normal">
              <div className="truncate text-sm font-semibold text-slate-900">
                {user?.name || "Student"}
              </div>
              <div className="truncate text-xs text-slate-500">{user?.email || ""}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-slate-100" />
            <DropdownMenuItem
              onClick={() => navigate("/profile")}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:bg-slate-100 focus:text-slate-900"
            >
              <User className="mr-2 h-3.5 w-3.5 text-slate-400" />
              Profile &amp; Preferences
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => navigate("/progress")}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:bg-slate-100 focus:text-slate-900"
            >
              <BarChart3 className="mr-2 h-3.5 w-3.5 text-slate-400" />
              Progress Analytics
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => navigate("/profile")}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 focus:bg-slate-100 focus:text-slate-900"
            >
              <Settings className="mr-2 h-3.5 w-3.5 text-slate-400" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-slate-100" />
            <DropdownMenuItem
              onClick={() => void handleLogout()}
              disabled={loggingOut}
              className="cursor-pointer rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 focus:bg-red-50 focus:text-red-700"
            >
              <LogOut className="mr-2 h-3.5 w-3.5" />
              {loggingOut ? "Signing out..." : "Sign Out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};

export default TopNavbar;
