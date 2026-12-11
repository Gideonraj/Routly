import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save, User } from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Badge } from "@/components/ui/badge";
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
import { ApiError, type WorkMode } from "@/lib/api";

function parseCommaList(input: string): string[] {
  return input
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

const Profile = () => {
  const { user, updateProfile, updatePreferences } = useAuth();

  const [name, setName] = useState(user?.name ?? "");
  const [educationLevel, setEducationLevel] = useState(user?.studentProfile?.educationLevel ?? "");
  const [institution, setInstitution] = useState(user?.studentProfile?.institution ?? "");
  const [degree, setDegree] = useState(user?.studentProfile?.degree ?? "");
  const [branch, setBranch] = useState(user?.studentProfile?.branch ?? "");
  const [currentYear, setCurrentYear] = useState(user?.studentProfile?.currentYear ?? "");
  const [graduationYear, setGraduationYear] = useState(
    user?.studentProfile?.graduationYear ? String(user.studentProfile.graduationYear) : "",
  );

  const [preferredDomains, setPreferredDomains] = useState(
    (user?.careerPreference?.preferredDomains ?? []).join(", "),
  );
  const [preferredRoles, setPreferredRoles] = useState(
    (user?.careerPreference?.preferredRoles ?? []).join(", "),
  );
  const [preferredLocations, setPreferredLocations] = useState(
    (user?.careerPreference?.preferredLocations ?? []).join(", "),
  );
  const [preferredWorkMode, setPreferredWorkMode] = useState<WorkMode>(
    user?.careerPreference?.preferredWorkMode ?? "FLEXIBLE",
  );
  const [weeklyStudyHours, setWeeklyStudyHours] = useState(
    user?.careerPreference?.weeklyStudyHours !== null &&
      user?.careerPreference?.weeklyStudyHours !== undefined
      ? String(user.careerPreference.weeklyStudyHours)
      : "",
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileStatus, setProfileStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsStatus, setPrefsStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingProfile) return;
    setProfileStatus(null);
    setSavingProfile(true);

    try {
      const parsedGradYear = graduationYear.trim() ? Number(graduationYear.trim()) : null;
      if (
        parsedGradYear !== null &&
        (!Number.isInteger(parsedGradYear) || parsedGradYear < 1980 || parsedGradYear > 2040)
      ) {
        setProfileStatus({ type: "error", message: "Graduation year must be between 1980 and 2040." });
        return;
      }

      await updateProfile({
        name: name.trim(),
        educationLevel: educationLevel.trim() || null,
        institution: institution.trim() || null,
        degree: degree.trim() || null,
        branch: branch.trim() || null,
        currentYear: currentYear.trim() || null,
        graduationYear: parsedGradYear,
      });
      setProfileStatus({ type: "success", message: "Student profile updated." });
    } catch (err) {
      setProfileStatus({
        type: "error",
        message: err instanceof ApiError ? err.message : "Unable to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPrefs) return;
    setPrefsStatus(null);
    setSavingPrefs(true);

    try {
      const parsedHours = weeklyStudyHours.trim() ? Number(weeklyStudyHours.trim()) : null;
      if (
        parsedHours !== null &&
        (!Number.isInteger(parsedHours) || parsedHours < 0 || parsedHours > 168)
      ) {
        setPrefsStatus({ type: "error", message: "Weekly study hours must be between 0 and 168." });
        return;
      }

      await updatePreferences({
        preferredDomains: parseCommaList(preferredDomains),
        preferredRoles: parseCommaList(preferredRoles),
        preferredLocations: parseCommaList(preferredLocations),
        preferredWorkMode,
        weeklyStudyHours: parsedHours,
      });
      setPrefsStatus({ type: "success", message: "Career preferences updated." });
    } catch (err) {
      setPrefsStatus({
        type: "error",
        message: err instanceof ApiError ? err.message : "Unable to update preferences.",
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Settings & Profile" breadcrumbSection="Workspace">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-border bg-white p-6 shadow-sm">
          <div>
            <Badge
              variant="outline"
              className="mb-2 border-brand-border bg-brand-light text-brand-text"
            >
              <User className="mr-1.5 h-3.5 w-3.5" />
              Account Profile
            </Badge>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              {user?.name}
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">{user?.email}</p>
          </div>
          <Badge variant="secondary" className="bg-slate-100 text-slate-700">
            {user?.role}
          </Badge>
        </div>

        <Card className="rounded-2xl border-brand-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">Student Profile</CardTitle>
            <CardDescription className="text-slate-500">
              Manage your academic and background details.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {profileStatus && (
                <div
                  role="status"
                  className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${
                    profileStatus.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {profileStatus.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertCircle className="h-4 w-4" />
                  )}
                  <span>{profileStatus.message}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="profileName" className="text-slate-700">Full Name</Label>
                  <Input
                    id="profileName"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={savingProfile}
                    className="border-slate-200 bg-white text-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="educationLevel" className="text-slate-700">Education Level</Label>
                  <Input
                    id="educationLevel"
                    placeholder="e.g., Undergraduate, Graduate"
                    value={educationLevel}
                    onChange={(e) => setEducationLevel(e.target.value)}
                    disabled={savingProfile}
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="institution" className="text-slate-700">Institution</Label>
                  <Input
                    id="institution"
                    placeholder="University or College"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    disabled={savingProfile}
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="degree" className="text-slate-700">Degree</Label>
                  <Input
                    id="degree"
                    placeholder="e.g., B.Tech, B.S."
                    value={degree}
                    onChange={(e) => setDegree(e.target.value)}
                    disabled={savingProfile}
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="branch" className="text-slate-700">Branch / Major</Label>
                  <Input
                    id="branch"
                    placeholder="e.g., Computer Science"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    disabled={savingProfile}
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="currentYear" className="text-slate-700">Current Year</Label>
                    <Input
                      id="currentYear"
                      placeholder="e.g., 3rd"
                      value={currentYear}
                      onChange={(e) => setCurrentYear(e.target.value)}
                      disabled={savingProfile}
                      className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="graduationYear" className="text-slate-700">Grad Year</Label>
                    <Input
                      id="graduationYear"
                      type="number"
                      placeholder="2027"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      disabled={savingProfile}
                      className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              <Button
                type="submit"
                disabled={savingProfile}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                {savingProfile ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Profile
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-brand-border bg-white shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-slate-900">
              Career Preferences
            </CardTitle>
            <CardDescription className="text-slate-500">
              Comma-separated domains, target roles, and locations used to personalize CareerPath AI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSavePreferences} className="space-y-4">
              {prefsStatus && (
                <div
                  role="status"
                  className={`flex items-center gap-2 rounded-xl border p-3 text-sm ${
                    prefsStatus.type === "success"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  {prefsStatus.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <AlertCircle className="h-4 w-4" />
                  )}
                  <span>{prefsStatus.message}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="preferredDomains" className="text-slate-700">Preferred Domains</Label>
                <Input
                  id="preferredDomains"
                  placeholder="e.g., Full-Stack Development, AI/ML, Cloud"
                  value={preferredDomains}
                  onChange={(e) => setPreferredDomains(e.target.value)}
                  disabled={savingPrefs}
                  className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="preferredRoles" className="text-slate-700">Preferred Roles</Label>
                <Input
                  id="preferredRoles"
                  placeholder="e.g., Backend Engineer, ML Engineer"
                  value={preferredRoles}
                  onChange={(e) => setPreferredRoles(e.target.value)}
                  disabled={savingPrefs}
                  className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="preferredWorkMode" className="text-slate-700">Work Mode</Label>
                  <Select
                    value={preferredWorkMode}
                    onValueChange={(v) => setPreferredWorkMode(v as WorkMode)}
                  >
                    <SelectTrigger
                      id="preferredWorkMode"
                      className="border-slate-200 bg-white text-slate-900"
                    >
                      <SelectValue placeholder="Work mode" />
                    </SelectTrigger>
                    <SelectContent className="border-slate-200 bg-white text-slate-900">
                      <SelectItem value="FLEXIBLE">Flexible</SelectItem>
                      <SelectItem value="REMOTE">Remote</SelectItem>
                      <SelectItem value="HYBRID">Hybrid</SelectItem>
                      <SelectItem value="ONSITE">On-site</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="preferredLocations" className="text-slate-700">Preferred Locations</Label>
                  <Input
                    id="preferredLocations"
                    placeholder="e.g., Remote, Bengaluru"
                    value={preferredLocations}
                    onChange={(e) => setPreferredLocations(e.target.value)}
                    disabled={savingPrefs}
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="weeklyStudyHours" className="text-slate-700">Weekly Study Hours</Label>
                  <Input
                    id="weeklyStudyHours"
                    type="number"
                    min={0}
                    max={168}
                    placeholder="14"
                    value={weeklyStudyHours}
                    onChange={(e) => setWeeklyStudyHours(e.target.value)}
                    disabled={savingPrefs}
                    className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={savingPrefs}
                className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
              >
                {savingPrefs ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                Save Preferences
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default Profile;
