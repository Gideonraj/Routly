import { lazy, Suspense } from "react";
import { Loader2 } from "lucide-react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ProtectedRoute from "./components/auth/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import Index from "./pages/Index";

// Route-level code splitting so the landing page never downloads heavy authenticated/chart bundles
const Assessment = lazy(() => import("./pages/Assessment"));
const AssessmentResults = lazy(() => import("./pages/AssessmentResults"));
const Careers = lazy(() => import("./pages/Careers"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Profile = lazy(() => import("./pages/Profile"));
const Progress = lazy(() => import("./pages/Progress"));
const Registration = lazy(() => import("./pages/Registration"));
const CareerConsultation = lazy(() => import("./pages/CareerConsultation"));
const RoadmapGeneration = lazy(() => import("./pages/RoadmapGeneration"));
const ModuleLearningWorkspace = lazy(() => import("./pages/ModuleLearningWorkspace"));
const ScheduleIntegration = lazy(() => import("./pages/ScheduleIntegration"));
const SkillGap = lazy(() => import("./pages/SkillGap"));
const StudyPlanner = lazy(() => import("./pages/StudyPlanner"));
const ResourceLibrary = lazy(() => import("./pages/ResourceLibrary"));
const AITutorChat = lazy(() => import("./pages/AITutorChat"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const RouteLoadingFallback = () => (
  <div
    role="status"
    aria-live="polite"
    className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600"
  >
    <div className="flex flex-col items-center gap-3">
      <Loader2 className="h-7 w-7 animate-spin text-brand-primary" aria-hidden="true" />
      <p className="text-sm font-medium">Loading page...</p>
    </div>
  </div>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoadingFallback />}>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Registration />} />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessment"
                element={
                  <ProtectedRoute>
                    <Assessment />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/assessment/results"
                element={
                  <ProtectedRoute>
                    <AssessmentResults />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/skill-gap"
                element={
                  <ProtectedRoute>
                    <SkillGap />
                  </ProtectedRoute>
                }
              />
              <Route path="/careers" element={<Careers />} />
              <Route path="/career-consultation" element={<CareerConsultation />} />
              <Route
                path="/roadmap"
                element={
                  <ProtectedRoute>
                    <RoadmapGeneration />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/roadmap/:roadmapId/module/:milestoneId"
                element={
                  <ProtectedRoute>
                    <ModuleLearningWorkspace />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/study-planner"
                element={
                  <ProtectedRoute>
                    <StudyPlanner />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedRoute>
                    <Notifications />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/progress"
                element={
                  <ProtectedRoute>
                    <Progress />
                  </ProtectedRoute>
                }
              />
              <Route path="/schedule" element={<ScheduleIntegration />} />
              <Route path="/resources" element={<ResourceLibrary />} />
              <Route path="/ai-tutor" element={<AITutorChat />} />
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
