import { useState, type ReactNode } from "react";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteNavbar from "@/components/layout/SiteNavbar";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";
import { Sidebar } from "./Sidebar";
import { TopNavbar } from "./TopNavbar";

interface DashboardLayoutProps {
  pageTitle?: string;
  breadcrumbSection?: string;
  children: ReactNode;
  allowGuestShell?: boolean;
}

export const DashboardLayout = ({
  pageTitle = "Dashboard",
  breadcrumbSection = "Workspace",
  children,
  allowGuestShell = false,
}: DashboardLayoutProps) => {
  const { isAuthenticated } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  if (allowGuestShell && !isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col bg-brand-bg text-slate-900">
        <SiteNavbar />
        <main className="mx-auto w-full max-w-[1360px] flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg text-slate-900">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileSidebarOpen}
        onMobileOpenChange={setMobileSidebarOpen}
      />

      <div
        className={cn(
          "flex min-h-screen flex-col transition-[padding] duration-200 ease-in-out",
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-64",
        )}
      >
        <TopNavbar
          pageTitle={pageTitle}
          breadcrumbSection={breadcrumbSection}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
        />

        <main className="mx-auto w-full max-w-[1360px] flex-1 overflow-x-hidden px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
