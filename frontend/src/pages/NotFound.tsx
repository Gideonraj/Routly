import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Brain, Home } from "lucide-react";

import SiteFooter from "@/components/layout/SiteFooter";
import SiteNavbar from "@/components/layout/SiteNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const NotFound = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    console.warn("404: Route not found:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <SiteNavbar />
      <main className="flex items-center justify-center px-4 py-20">
        <Card className="w-full max-w-md border-slate-200 bg-white shadow-sm">
          <CardContent className="py-12 text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-brand-primary">
              <Brain className="h-8 w-8 text-white" aria-hidden="true" />
            </div>
            <h1 className="mb-3 font-display text-6xl font-bold text-brand-primary">404</h1>
            <h2 className="mb-3 text-2xl font-semibold text-slate-900">Page Not Found</h2>
            <p className="mb-8 text-sm text-slate-600">
              The page you&apos;re looking for doesn&apos;t exist or has been moved. Let&apos;s get
              you back on track with your career journey.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Button
                type="button"
                onClick={() => navigate("/")}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                <Home className="mr-2 h-4 w-4" aria-hidden="true" />
                Go Home
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(-1)}
                className="border-slate-300 bg-white text-slate-800 hover:bg-slate-100"
              >
                <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
                Go Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
};

export default NotFound;
