import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { AlertCircle, CheckCircle2, Loader2, UserPlus } from "lucide-react";

import SiteFooter from "@/components/layout/SiteFooter";
import SiteNavbar from "@/components/layout/SiteNavbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";

const registrationSchema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
    email: z.string().trim().email("Please enter a valid email address.").max(255),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password cannot exceed 128 characters.")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
      .regex(/[a-z]/, "Password must include at least one lowercase letter.")
      .regex(/[0-9]/, "Password must include at least one number."),
    confirmPassword: z.string(),
    currentYear: z.string().optional(),
    branch: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type RegistrationFormState = z.infer<typeof registrationSchema>;
type FieldErrors = Partial<Record<keyof RegistrationFormState, string>>;

const initialFormState: RegistrationFormState = {
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  currentYear: "",
  branch: "",
};

const Registration = () => {
  const navigate = useNavigate();
  const { register, isAuthenticated, isLoading } = useAuth();
  const [formData, setFormData] = useState<RegistrationFormState>(initialFormState);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isLoading && isAuthenticated && !successMessage) {
      navigate("/dashboard", { replace: true });
    }
  }, [isLoading, isAuthenticated, successMessage, navigate]);

  const updateField = (field: keyof RegistrationFormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setServerError(null);
    setSuccessMessage(null);

    const result = registrationSchema.safeParse(formData);
    if (!result.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof RegistrationFormState | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await register({
        name: result.data.name,
        email: result.data.email,
        password: result.data.password,
        confirmPassword: result.data.confirmPassword,
        ...(result.data.currentYear ? { currentYear: result.data.currentYear } : {}),
        ...(result.data.branch ? { branch: result.data.branch } : {}),
      });

      setSuccessMessage("Account created successfully. Redirecting to your dashboard...");
      setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 600);
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
      } else {
        setServerError("Unable to create account right now. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-brand-bg text-brand-text">
      <SiteNavbar />

      <main className="mx-auto max-w-xl px-4 py-12">
        <div className="mb-6 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-border bg-brand-light px-3 py-1 text-xs font-medium text-brand-primary">
            <UserPlus className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
            Account Registration
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
            Create Your Account
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Join CareerPath AI to save your profile, career assessments, roadmaps, and study plans.
          </p>
        </div>

        <Card className="border-slate-200 bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-xl text-slate-900">Registration Details</CardTitle>
            <CardDescription className="text-slate-600">
              Passwords are securely hashed on the server and never stored in browser storage.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {serverError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{serverError}</span>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-brand-success"
                    aria-hidden="true"
                  />
                  <span>{successMessage}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-slate-800">
                  Full Name
                </Label>
                <Input
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={formData.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.name)}
                  className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                />
                {errors.name && <p className="text-xs text-red-600">{errors.name}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-slate-800">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.email)}
                  className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                />
                {errors.email && <p className="text-xs text-red-600">{errors.email}</p>}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="password" className="text-slate-800">
                    Password
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    placeholder="8+ chars, upper, lower, number"
                    value={formData.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.password)}
                    className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                  {errors.password && <p className="text-xs text-red-600">{errors.password}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword" className="text-slate-800">
                    Confirm Password
                  </Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={formData.confirmPassword}
                    onChange={(e) => updateField("confirmPassword", e.target.value)}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    className="border-slate-300 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-red-600">{errors.confirmPassword}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="currentYear" className="text-slate-800">
                    Current Stage (Optional)
                  </Label>
                  <Select
                    value={formData.currentYear}
                    onValueChange={(value) => updateField("currentYear", value)}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id="currentYear"
                      className="border-slate-300 bg-white text-slate-900"
                    >
                      <SelectValue placeholder="Select stage" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1st">1st Year</SelectItem>
                      <SelectItem value="2nd">2nd Year</SelectItem>
                      <SelectItem value="3rd">3rd Year</SelectItem>
                      <SelectItem value="4th">4th Year</SelectItem>
                      <SelectItem value="graduated">Graduated</SelectItem>
                      <SelectItem value="professional">Working Professional</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="branch" className="text-slate-800">
                    Field / Branch (Optional)
                  </Label>
                  <Select
                    value={formData.branch}
                    onValueChange={(value) => updateField("branch", value)}
                    disabled={isSubmitting}
                  >
                    <SelectTrigger
                      id="branch"
                      className="border-slate-300 bg-white text-slate-900"
                    >
                      <SelectValue placeholder="Select branch" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Computer Science">Computer Science</SelectItem>
                      <SelectItem value="Electronics">Electronics</SelectItem>
                      <SelectItem value="Mechanical">Mechanical</SelectItem>
                      <SelectItem value="Civil">Civil</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                    Creating Account...
                  </>
                ) : (
                  "Create Account"
                )}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-brand-primary hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </main>

      <SiteFooter />
    </div>
  );
};

export default Registration;
