import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Bell,
  Check,
  CheckCheck,
  Loader2,
  Save,
  Settings,
  Trash2,
} from "lucide-react";

import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api";
import {
  dismissNotification,
  fetchNotificationPreferences,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  saveNotificationPreferences,
  type NotificationPreferenceDto,
  type NotificationType,
  type StudentNotificationDto,
} from "@/lib/phase5Api";

const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const CATEGORY_LABELS: Record<NotificationType, string> = {
  UPCOMING_STUDY: "Upcoming study sessions",
  MISSED_STUDY: "Missed study sessions",
  MILESTONE_COMPLETED: "Roadmap milestone completions",
  NEW_MILESTONE: "Next roadmap milestone reminders",
  WEEKLY_SUMMARY: "Weekly progress summaries",
  SCHEDULE_CHANGED: "Study schedule changes",
  LEARNING_REMINDER: "General learning reminders",
};

const Notifications = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<StudentNotificationDto[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [prefs, setPrefs] = useState<NotificationPreferenceDto | null>(null);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsSavedMsg, setPrefsSavedMsg] = useState<string | null>(null);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [notifRes, prefRes] = await Promise.all([
        fetchNotifications(),
        fetchNotificationPreferences(),
      ]);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);
      setPrefs(prefRes.preferences);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  const handleDismiss = async (id: string) => {
    try {
      const target = notifications.find((n) => n.id === id);
      await dismissNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (target && !target.isRead) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
    } catch {
      // ignore
    }
  };

  const handleSavePrefs = async () => {
    if (!prefs || savingPrefs) return;
    setSavingPrefs(true);
    setPrefsSavedMsg(null);
    setError(null);
    try {
      const res = await saveNotificationPreferences({
        remindersEnabled: prefs.remindersEnabled,
        preferredReminderTime: prefs.preferredReminderTime,
        preferredStudyDays: prefs.preferredStudyDays,
        categories: prefs.categories,
      });
      setPrefs(res.preferences);
      setPrefsSavedMsg("Reminder preferences saved.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to save preferences.");
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Notifications" breadcrumbSection="Workspace">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm">
              <Bell className="h-3.5 w-3.5 text-brand-primary" />
              Notifications & Reminders
            </span>
            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900">
              Learning Notifications
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              In-app reminders generated from your actual study sessions and roadmap milestones.
            </p>
          </div>

          {unreadCount > 0 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleMarkAllRead()}
              className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <CheckCheck className="mr-1.5 h-4 w-4" />
              Mark All Read ({unreadCount})
            </Button>
          )}
        </div>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertCircle className="h-4 w-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-primary" />
            <p className="mt-3 text-sm text-slate-600">Loading notifications...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* Notification Feed */}
            <section className="space-y-3 lg:col-span-2">
              {notifications.length === 0 ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center shadow-sm">
                  <Bell className="mx-auto h-9 w-9 text-slate-300" />
                  <h2 className="mt-3 text-base font-semibold text-slate-900">
                    You&apos;re all caught up
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Notifications appear here automatically when you have upcoming or missed study
                    sessions or milestone updates.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border bg-white p-4 shadow-sm transition ${
                      n.isRead ? "border-slate-200 opacity-85" : "border-sky-200 bg-sky-50/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          {!n.isRead && (
                            <span className="h-2 w-2 rounded-full bg-brand-primary" />
                          )}
                          <h3 className="text-sm font-semibold text-slate-900">{n.title}</h3>
                        </div>
                        <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                          <span>{new Date(n.createdAt).toLocaleString()}</span>
                          {n.actionPath && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!n.isRead) void handleMarkRead(n.id);
                                navigate(n.actionPath!);
                              }}
                              className="font-medium text-brand-primary hover:underline"
                            >
                              Open →
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {!n.isRead && (
                          <button
                            type="button"
                            title="Mark as read"
                            onClick={() => void handleMarkRead(n.id)}
                            className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-emerald-600"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          title="Dismiss"
                          onClick={() => void handleDismiss(n.id)}
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Reminder Preferences */}
            {prefs && (
              <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm h-fit">
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Settings className="h-4 w-4 text-brand-primary" />
                  Reminder Preferences
                </h2>

                <div className="mt-4 space-y-4 text-xs">
                  <label className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">Enable in-app reminders</span>
                    <input
                      type="checkbox"
                      checked={prefs.remindersEnabled}
                      onChange={(e) =>
                        setPrefs({ ...prefs, remindersEnabled: e.target.checked })
                      }
                      className="h-4 w-4 rounded"
                    />
                  </label>

                  <div>
                    <label className="block font-medium text-slate-700">Preferred Reminder Time</label>
                    <input
                      type="time"
                      value={prefs.preferredReminderTime}
                      onChange={(e) =>
                        setPrefs({ ...prefs, preferredReminderTime: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-slate-700">Reminder Days</label>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {DAY_NAMES.map((day, idx) => {
                        const active = prefs.preferredStudyDays.includes(idx);
                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? prefs.preferredStudyDays.length > 1
                                  ? prefs.preferredStudyDays.filter((d) => d !== idx)
                                  : prefs.preferredStudyDays
                                : [...prefs.preferredStudyDays, idx].sort((a, b) => a - b);
                              setPrefs({ ...prefs, preferredStudyDays: next });
                            }}
                            className={`rounded border px-2 py-1 text-[11px] font-medium ${
                              active
                                ? "border-indigo-600 bg-brand-primary text-brand-text"
                                : "border-slate-200 bg-slate-50 text-slate-600"
                            }`}
                          >
                            {day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <div className="font-medium text-slate-700">Categories</div>
                    {(Object.keys(CATEGORY_LABELS) as NotificationType[]).map((cat) => (
                      <label key={cat} className="flex items-center justify-between gap-2 text-slate-600">
                        <span>{CATEGORY_LABELS[cat]}</span>
                        <input
                          type="checkbox"
                          checked={prefs.categories[cat] !== false}
                          onChange={(e) =>
                            setPrefs({
                              ...prefs,
                              categories: { ...prefs.categories, [cat]: e.target.checked },
                            })
                          }
                          className="h-3.5 w-3.5 rounded"
                        />
                      </label>
                    ))}
                  </div>

                  {prefsSavedMsg && (
                    <p className="text-emerald-700 font-medium">{prefsSavedMsg}</p>
                  )}

                  <Button
                    type="button"
                    size="sm"
                    disabled={savingPrefs}
                    onClick={() => void handleSavePrefs()}
                    className="w-full bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                  >
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {savingPrefs ? "Saving..." : "Save Preferences"}
                  </Button>
                </div>
              </aside>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Notifications;
