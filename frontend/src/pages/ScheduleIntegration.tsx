import { useState } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useScrollReveal } from "@/hooks/use-scroll-reveal";
import { RefreshCw, Copy, Printer, Clock, AlertTriangle, Check } from "lucide-react";

type ActivityPeriod = "morning" | "daytime" | "evening";

interface Activity {
  id: string;
  icon: string;
  label: string;
  duration: number;
  category: string;
  period: ActivityPeriod;
  checked: boolean;
}

interface TimelineItem {
  name: string;
  icon: string;
  category: string;
  color: string;
  duration: number;
  start: number;
  end: number;
  hasConflict?: boolean;
}

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

const parseMinutesFromTime = (value: string): number | null => {
  if (!TIME_PATTERN.test(value)) return null;
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};

const parseNonNegativeMinutes = (value: string, label: string): { value: number | null; error?: string } => {
  const trimmed = value.trim();
  if (trimmed === "") {
    return { value: null, error: `${label} is required (enter 0 or more minutes).` };
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 0 || num > 360) {
    return { value: null, error: `${label} must be a whole number between 0 and 360 minutes.` };
  }
  return { value: num };
};

const toTimeString = (totalMin: number): string => {
  if (!Number.isFinite(totalMin)) return "--:--";
  const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const h = String(Math.floor(m / 60)).padStart(2, "0");
  const min = String(m % 60).padStart(2, "0");
  return `${h}:${min}`;
};

const formatDuration = (minutes: number): string => {
  const safe = Math.max(0, Math.round(Number.isFinite(minutes) ? minutes : 0));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h}h ${m}m`;
};

const formatGoogleCalendarDateUTC = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
};

const getCategoryColor = (category: string): string => {
  const colors: Record<string, string> = {
    "Morning Routine": "#c9873a",
    Commute: "#475569",
    "College / Work": "#4a7ebb",
    "Meals & Breaks": "#3a9e7a",
    "Study & Learning": "#7a6ebb",
    "Health & Fitness": "#bb4a6e",
    "Mental Wellness": "#8b6eaa",
    "Free Time": "#2d3f52",
    Sleep: "#1a2535",
  };
  return colors[category] || "#2d3f52";
};

const ScheduleIntegration = () => {
  useScrollReveal();
  const [role, setRole] = useState<"student" | "professional">("student");
  const [wakeTime, setWakeTime] = useState("06:00");
  const [prep, setPrep] = useState("30");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [morningTravel, setMorningTravel] = useState("30");
  const [eveningTravel, setEveningTravel] = useState("30");
  const [sleepTime, setSleepTime] = useState("23:00");
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [conflictMessages, setConflictMessages] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [statsSummary, setStatsSummary] = useState({ scheduled: 0, sleep: 0, free: 0, conflicts: 0 });

  const [activities, setActivities] = useState<Activity[]>([
    { id: "walk", icon: "🌅", label: "Morning Walk / Stretching", duration: 20, category: "Morning Routine", period: "morning", checked: false },
    { id: "breakfast", icon: "🍳", label: "Breakfast", duration: 25, category: "Meals & Breaks", period: "morning", checked: false },
    { id: "journal", icon: "📝", label: "Daily Planning / Journaling", duration: 10, category: "Morning Routine", period: "morning", checked: false },
    { id: "lunch", icon: "🍽️", label: "Lunch Break", duration: 40, category: "Meals & Breaks", period: "daytime", checked: false },
    { id: "classBreak", icon: "☕", label: "Between-Class Breaks", duration: 15, category: "Meals & Breaks", period: "daytime", checked: false },
    { id: "selfStudy", icon: "📚", label: "Self Study / Revision", duration: 90, category: "Study & Learning", period: "evening", checked: false },
    { id: "assignment", icon: "💻", label: "Assignment / Project Work", duration: 60, category: "Study & Learning", period: "evening", checked: false },
    { id: "skill", icon: "🧠", label: "Skill Learning (Coding/Design)", duration: 45, category: "Study & Learning", period: "evening", checked: false },
    { id: "reading", icon: "📖", label: "Reading (Books / Articles)", duration: 30, category: "Study & Learning", period: "evening", checked: false },
    { id: "gym", icon: "🏋️", label: "Gym / Fitness", duration: 60, category: "Health & Fitness", period: "evening", checked: false },
    { id: "music", icon: "🎵", label: "Music Classes", duration: 90, category: "Health & Fitness", period: "evening", checked: false },
    { id: "snack", icon: "🫖", label: "Evening Snack / Tea Break", duration: 15, category: "Meals & Breaks", period: "evening", checked: false },
    { id: "dinner", icon: "🍛", label: "Dinner", duration: 40, category: "Meals & Breaks", period: "evening", checked: false },
    { id: "meditation", icon: "🧘", label: "Meditation / Breathing", duration: 15, category: "Mental Wellness", period: "evening", checked: false },
    { id: "winddown", icon: "📵", label: "Screen-Free Wind-Down", duration: 20, category: "Mental Wellness", period: "evening", checked: false },
    { id: "gratitude", icon: "🌙", label: "Gratitude / Reflection Journal", duration: 10, category: "Mental Wellness", period: "evening", checked: false },
    { id: "social", icon: "🤝", label: "Social Activities", duration: 120, category: "Free Time", period: "evening", checked: false },
    { id: "extraCommute", icon: "🚗", label: "Additional Commute", duration: 60, category: "Commute", period: "evening", checked: false },
    { id: "nightRoutine", icon: "🪥", label: "Night Routine (Hygiene etc.)", duration: 20, category: "Mental Wellness", period: "evening", checked: false },
  ]);

  const toggleActivity = (id: string) => {
    setActivities((prev) => prev.map((a) => (a.id === id ? { ...a, checked: !a.checked } : a)));
  };

  const syncWithCalendar = () => {
    if (timeline.length === 0) return;

    const wakeMin = parseMinutesFromTime(wakeTime);
    const sleepMin = parseMinutesFromTime(sleepTime);
    if (wakeMin === null || sleepMin === null) return;

    const now = new Date();
    const startDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      Math.floor(wakeMin / 60),
      wakeMin % 60,
      0,
    );
    const adjustedSleepMin = sleepMin <= wakeMin ? sleepMin + 1440 : sleepMin;
    const endDate = new Date(startDate.getTime() + (adjustedSleepMin - wakeMin) * 60 * 1000);

    const scheduleText = timeline
      .map((item) => `${toTimeString(item.start)} - ${toTimeString(item.end)}: ${item.name} (${item.duration}m)`)
      .join("\n");

    const datesParam = `${formatGoogleCalendarDateUTC(startDate)}/${formatGoogleCalendarDateUTC(endDate)}`;
    const calendarUrl = `https://calendar.google.com/calendar/r/eventedit?text=${encodeURIComponent(
      "CareerPath AI Daily Study Schedule",
    )}&dates=${datesParam}&details=${encodeURIComponent(scheduleText)}`;

    window.open(calendarUrl, "_blank", "noopener,noreferrer");
  };

  const handleCopySchedule = async () => {
    if (timeline.length === 0) return;
    const text = timeline
      .map((t) => `${toTimeString(t.start)}-${toTimeString(t.end)}: ${t.name} (${t.duration}m)`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const generateSchedule = () => {
    setValidationError(null);
    setConflictMessages([]);

    const wake = parseMinutesFromTime(wakeTime);
    const start = parseMinutesFromTime(startTime);
    const end = parseMinutesFromTime(endTime);
    const rawSleep = parseMinutesFromTime(sleepTime);

    if (wake === null || start === null || end === null || rawSleep === null) {
      setValidationError("Please enter valid times (HH:MM) for wake-up, start, end, and sleep.");
      return;
    }

    const prepParsed = parseNonNegativeMinutes(prep, "Fresh-up / Morning Prep");
    if (prepParsed.value === null) {
      setValidationError(prepParsed.error || "Invalid morning prep duration.");
      return;
    }

    const morningTravelParsed = parseNonNegativeMinutes(morningTravel, "Morning Travel");
    if (morningTravelParsed.value === null) {
      setValidationError(morningTravelParsed.error || "Invalid morning travel duration.");
      return;
    }

    const eveningTravelParsed = parseNonNegativeMinutes(eveningTravel, "Evening Travel");
    if (eveningTravelParsed.value === null) {
      setValidationError(eveningTravelParsed.error || "Invalid evening travel duration.");
      return;
    }

    const prepMin = prepParsed.value;
    const morningTravelMin = morningTravelParsed.value;
    const eveningTravelMin = eveningTravelParsed.value;

    // Normalize sleep time so after-midnight sleep (e.g., 00:30) is handled cleanly
    const sleepStart = rawSleep <= wake ? rawSleep + 1440 : rawSleep;

    if (start <= wake) {
      setValidationError(`${role === "student" ? "College" : "Work"} start time must be after wake-up time.`);
      return;
    }

    if (end <= start) {
      setValidationError(`${role === "student" ? "College" : "Work"} end time must be after start time.`);
      return;
    }

    if (sleepStart <= end) {
      setValidationError(`Fixed sleep time must be after ${role === "student" ? "college" : "work"} end time.`);
      return;
    }

    const newTimeline: TimelineItem[] = [];
    const conflicts: string[] = [];

    // 1. Morning Prep
    let morningCursor = wake;
    if (prepMin > 0) {
      newTimeline.push({
        name: "Fresh-up / Morning Prep",
        icon: "🧼",
        category: "Morning Routine",
        color: getCategoryColor("Morning Routine"),
        duration: prepMin,
        start: wake,
        end: wake + prepMin,
      });
      morningCursor = wake + prepMin;
    }

    // 2. Morning Window (between prep and morning commute)
    const morningCommuteStart = start - morningTravelMin;
    if (morningCursor > morningCommuteStart) {
      conflicts.push(
        `Morning prep + morning commute overlaps ${role === "student" ? "college" : "work"} start by ${morningCursor - morningCommuteStart}m.`,
      );
    }

    const checkedActivities = activities.filter((a) => a.checked);
    const morningActivities = checkedActivities.filter((a) => a.period === "morning");
    const daytimeActivities = checkedActivities.filter((a) => a.period === "daytime");
    const eveningActivities = checkedActivities.filter((a) => a.period === "evening");

    const deferredToEvening: Activity[] = [];

    for (const activity of morningActivities) {
      if (morningCursor + activity.duration <= morningCommuteStart) {
        newTimeline.push({
          name: activity.label,
          icon: activity.icon,
          category: activity.category,
          color: getCategoryColor(activity.category),
          duration: activity.duration,
          start: morningCursor,
          end: morningCursor + activity.duration,
        });
        morningCursor += activity.duration;
      } else {
        conflicts.push(
          `"${activity.label}" (${activity.duration}m) did not fit in the morning window before commute.`,
        );
      }
    }

    // Preserve remaining morning gap as Morning Free Time
    if (morningCursor < morningCommuteStart) {
      newTimeline.push({
        name: "Morning Free Time",
        icon: "🕐",
        category: "Free Time",
        color: getCategoryColor("Free Time"),
        duration: morningCommuteStart - morningCursor,
        start: morningCursor,
        end: morningCommuteStart,
      });
    }

    // 3. Morning Commute
    if (morningTravelMin > 0) {
      const overlapsMorning = morningCommuteStart < morningCursor;
      newTimeline.push({
        name: "Morning Commute",
        icon: "🚗",
        category: "Commute",
        color: getCategoryColor("Commute"),
        duration: morningTravelMin,
        start: morningCommuteStart,
        end: start,
        hasConflict: overlapsMorning,
      });
    }

    // 4. Daytime Block (Class / Work) with optional midday breaks
    const workLabel = role === "professional" ? "Work Focus" : "Class / Lecture";
    const totalDaytimeBreakMin = daytimeActivities.reduce((sum, a) => sum + a.duration, 0);
    const workDuration = end - start;

    if (daytimeActivities.length > 0 && workDuration > totalDaytimeBreakMin + 60) {
      // Split the work/class block around midday for daytime breaks (lunch / between-class breaks)
      const firstHalfDuration = Math.floor((workDuration - totalDaytimeBreakMin) / 2);
      const breakStart = start + firstHalfDuration;

      newTimeline.push({
        name: `${workLabel} (Session 1)`,
        icon: role === "professional" ? "💼" : "🎓",
        category: "College / Work",
        color: getCategoryColor("College / Work"),
        duration: firstHalfDuration,
        start,
        end: breakStart,
      });

      let breakCursor = breakStart;
      for (const activity of daytimeActivities) {
        newTimeline.push({
          name: activity.label,
          icon: activity.icon,
          category: activity.category,
          color: getCategoryColor(activity.category),
          duration: activity.duration,
          start: breakCursor,
          end: breakCursor + activity.duration,
        });
        breakCursor += activity.duration;
      }

      if (breakCursor < end) {
        newTimeline.push({
          name: `${workLabel} (Session 2)`,
          icon: role === "professional" ? "💼" : "🎓",
          category: "College / Work",
          color: getCategoryColor("College / Work"),
          duration: end - breakCursor,
          start: breakCursor,
          end,
        });
      }
    } else {
      newTimeline.push({
        name: workLabel,
        icon: role === "professional" ? "💼" : "🎓",
        category: "College / Work",
        color: getCategoryColor("College / Work"),
        duration: workDuration,
        start,
        end,
      });

      for (const activity of daytimeActivities) {
        deferredToEvening.push(activity);
      }
    }

    // 5. Evening Commute
    let eveningCursor = end;
    if (eveningTravelMin > 0) {
      const commuteEnd = end + eveningTravelMin;
      const overlapsSleep = commuteEnd > sleepStart;
      if (overlapsSleep) {
        conflicts.push(
          `Evening commute (${eveningTravelMin}m) overlaps fixed sleep time by ${commuteEnd - sleepStart}m.`,
        );
      }
      newTimeline.push({
        name: "Evening Commute",
        icon: "🚗",
        category: "Commute",
        color: getCategoryColor("Commute"),
        duration: Math.max(0, Math.min(commuteEnd, sleepStart) - end),
        start: end,
        end: Math.min(commuteEnd, sleepStart),
        hasConflict: overlapsSleep,
      });
      eveningCursor = Math.min(commuteEnd, sleepStart);
    }

    // 6. Evening Activities (strictly bounded by sleepStart so nothing overlaps Sleep)
    for (const activity of [...deferredToEvening, ...eveningActivities]) {
      if (eveningCursor + activity.duration <= sleepStart) {
        newTimeline.push({
          name: activity.label,
          icon: activity.icon,
          category: activity.category,
          color: getCategoryColor(activity.category),
          duration: activity.duration,
          start: eveningCursor,
          end: eveningCursor + activity.duration,
        });
        eveningCursor += activity.duration;
      } else {
        conflicts.push(
          `"${activity.label}" (${activity.duration}m) was skipped to avoid overlapping your ${toTimeString(sleepStart)} sleep time.`,
        );
      }
    }

    // 7. Evening Free Time
    if (eveningCursor < sleepStart) {
      newTimeline.push({
        name: "Free Time",
        icon: "🕐",
        category: "Free Time",
        color: getCategoryColor("Free Time"),
        duration: sleepStart - eveningCursor,
        start: eveningCursor,
        end: sleepStart,
      });
    }

    // 8. Sleep
    const sleepDuration = wake + 1440 - sleepStart;
    newTimeline.push({
      name: "Sleep",
      icon: "🌙",
      category: "Sleep",
      color: getCategoryColor("Sleep"),
      duration: sleepDuration,
      start: sleepStart,
      end: wake + 1440,
    });

    // Verify block-to-block overlaps dynamically
    let overlapCount = 0;
    for (let i = 1; i < newTimeline.length; i++) {
      if (newTimeline[i].start < newTimeline[i - 1].end) {
        overlapCount += 1;
        newTimeline[i].hasConflict = true;
      }
    }

    let scheduled = 0;
    let sleep = 0;
    let free = 0;
    for (const item of newTimeline) {
      if (item.category === "Sleep") sleep += item.duration;
      else if (item.category === "Free Time") free += item.duration;
      else scheduled += item.duration;
    }

    setTimeline(newTimeline);
    setConflictMessages(conflicts);
    setStatsSummary({
      scheduled,
      sleep,
      free,
      conflicts: Math.max(conflicts.length, overlapCount),
    });
  };

  return (
    <DashboardLayout pageTitle="Schedule" breadcrumbSection="Learning" allowGuestShell>
      <div className="rounded-2xl bg-[#0d0f1a] px-4 py-8">
        <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-400/20 bg-blue-400/10 mb-4">
            <span className="text-blue-400 text-sm">✦ Daily Routine Schedule Planner</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">Study Schedule Planner</h1>
          <p className="text-gray-400 text-lg">Tell us your routine — we&apos;ll organize your daily timetable without overlapping sleep</p>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - Setup */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7">
            <h2 className="text-xl font-semibold text-white mb-4">Schedule Setup</h2>

            {/* Role Toggle */}
            <div className="flex gap-2 mb-6 bg-gray-800 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={`flex-1 py-2 rounded font-semibold transition ${role === "student" ? "bg-blue-400 text-gray-900" : "text-gray-400"}`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setRole("professional")}
                className={`flex-1 py-2 rounded font-semibold transition ${role === "professional" ? "bg-blue-400 text-gray-900" : "text-gray-400"}`}
              >
                Professional
              </button>
            </div>

            {/* Input Fields */}
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Wake-up Time</label>
                <input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white font-mono" />
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Fresh-up / Morning Prep</label>
                <input type="number" min={0} max={360} value={prep} onChange={(e) => setPrep(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white" /> <span className="text-xs text-gray-500">min</span>
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">{role === "student" ? "College" : "Work"} Start Time</label>
                <input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white font-mono" />
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">{role === "student" ? "College" : "Work"} End Time</label>
                <input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white font-mono" />
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Morning Travel</label>
                <input type="number" min={0} max={360} value={morningTravel} onChange={(e) => setMorningTravel(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white" /> <span className="text-xs text-gray-500">min</span>
              </div>
              <div>
                <label className="text-xs text-gray-400 uppercase tracking-wider">Evening Travel</label>
                <input type="number" min={0} max={360} value={eveningTravel} onChange={(e) => setEveningTravel(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white" /> <span className="text-xs text-gray-500">min</span>
              </div>
              <div className="col-span-2">
                <label className="text-xs text-gray-400 uppercase tracking-wider">Fixed Sleep Time</label>
                <input type="time" value={sleepTime} onChange={(e) => setSleepTime(e.target.value)} className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-2 text-white font-mono" />
              </div>
            </div>

            {validationError && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300"
              >
                <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-red-400" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Activities */}
            <div className="border-t border-gray-700 pt-4 mb-6">
              <h3 className="text-xs text-gray-400 uppercase tracking-wider font-semibold mb-3">Extra Activities</h3>
              <div className="max-h-72 overflow-y-auto space-y-2">
                {activities.map((activity) => (
                  <label key={activity.id} className="flex items-center gap-3 p-2 hover:bg-gray-800 rounded cursor-pointer">
                    <input
                      type="checkbox"
                      checked={activity.checked}
                      onChange={() => toggleActivity(activity.id)}
                      className="w-4 h-4 rounded"
                    />
                    <span className="text-lg">{activity.icon}</span>
                    <span className="text-sm text-white flex-1">{activity.label}</span>
                    <span className="text-[10px] uppercase tracking-wider text-gray-400 border border-gray-700 rounded px-1.5 py-0.5">
                      {activity.period}
                    </span>
                    <span className="text-xs text-gray-500">{activity.duration}m</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <button
              type="button"
              onClick={generateSchedule}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-semibold py-3 rounded-lg transition"
            >
              Generate Schedule →
            </button>
          </div>

          {/* Right Panel - Output */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-7 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold text-white">Your Schedule</h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={generateSchedule}
                  className="p-2 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition"
                  title="Regenerate"
                >
                  <RefreshCw size={16} />
                </button>
                <button
                  type="button"
                  onClick={handleCopySchedule}
                  disabled={timeline.length === 0}
                  className="p-2 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition disabled:opacity-40"
                  title={copied ? "Copied!" : "Copy"}
                >
                  {copied ? <Check size={16} className="text-green-400" /> : <Copy size={16} />}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  disabled={timeline.length === 0}
                  className="p-2 hover:bg-gray-800 rounded text-gray-400 hover:text-white transition disabled:opacity-40"
                  title="Export PDF"
                >
                  <Printer size={16} />
                </button>
              </div>
            </div>

            {conflictMessages.length > 0 && (
              <div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
                <div className="font-semibold flex items-center gap-1.5 text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>{conflictMessages.length} Schedule {conflictMessages.length === 1 ? "Conflict" : "Conflicts"} Detected</span>
                </div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {conflictMessages.map((msg, idx) => (
                    <li key={idx}>{msg}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Timeline */}
            <div className="flex-1 overflow-y-auto mb-6">
              {timeline.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-gray-500">
                  <Clock size={40} className="text-gray-700 mb-2" />
                  <p>Click &apos;Generate Schedule&apos; to build your daily timetable</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {timeline.map((item, idx) => (
                    <div key={`${item.name}-${item.start}-${idx}`} className="flex gap-3">
                      <div className="w-16 text-right text-xs text-gray-500 font-mono pt-1">
                        <div>{toTimeString(item.start)}</div>
                        <div className="text-gray-600">{toTimeString(item.end)}</div>
                      </div>
                      <div className="flex-1">
                        <div
                          className={`bg-gray-800 border-l-4 rounded p-3 text-sm text-white ${item.hasConflict ? "ring-1 ring-amber-500/60" : ""}`}
                          style={{ borderLeftColor: item.color }}
                        >
                          <div className="flex justify-between items-center gap-2">
                            <span>
                              <span className="mr-2">{item.icon}</span>
                              {item.name}
                            </span>
                            <span className="text-xs text-gray-400 border border-gray-700 rounded px-2 py-1">
                              {item.duration}m
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="border-t border-gray-700 pt-4 grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="text-lg font-semibold text-white">{formatDuration(statsSummary.scheduled)}</div>
                <div className="text-xs text-gray-500">✅ Scheduled</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-white">{formatDuration(statsSummary.sleep)}</div>
                <div className="text-xs text-gray-500">💤 Sleep</div>
              </div>
              <div>
                <div className="text-lg font-semibold text-white">{formatDuration(statsSummary.free)}</div>
                <div className="text-xs text-gray-500">🕐 Free Time</div>
              </div>
              <div>
                <div className={`text-lg font-semibold ${statsSummary.conflicts > 0 ? "text-amber-400" : "text-white"}`}>
                  {statsSummary.conflicts}
                </div>
                <div className="text-xs text-gray-500">⚠️ Conflicts</div>
              </div>
            </div>

            {/* Calendar Sync Button */}
            <button
              type="button"
              onClick={syncWithCalendar}
              disabled={timeline.length === 0}
              className="w-full mt-4 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              📅 Sync with Calendar
            </button>
          </div>
        </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default ScheduleIntegration;