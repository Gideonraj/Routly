import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Bot,
  Check,
  Copy,
  Loader2,
  MessageSquarePlus,
  Send,
  Trash2,
  User,
} from "lucide-react";

import MarkdownMessage from "@/components/chat/MarkdownMessage";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import {
  deleteChatSession,
  fetchChatSessionDetail,
  fetchChatSessions,
  fetchStudentChatContext,
  sendPersonalizedChat,
  type ChatSessionSummaryDto,
  type StudentContextSummaryDto,
} from "@/lib/phase5Api";

interface LocalMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const WELCOME_MSG =
  "Hello! I'm your Routly Career Consultant. I use your verified assessment results, skill gap analysis, and roadmap progress to help you plan realistic next steps, portfolio projects, and internship preparation.";

const CareerConsultation = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [contextSummary, setContextSummary] = useState<StudentContextSummaryDto | null>(null);
  const [sessions, setSessions] = useState<ChatSessionSummaryDto[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [messages, setMessages] = useState<LocalMessage[]>([
    { id: "welcome", role: "assistant", content: WELCOME_MSG, timestamp: new Date() },
  ]);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([
    "Which career should I focus on first and why?",
    "What skills should I develop this month?",
    "What portfolio projects should I build for internships?",
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  useEffect(() => {
    if (!isAuthenticated) return;
    void Promise.all([fetchStudentChatContext(), fetchChatSessions("consultation")])
      .then(([ctxRes, sessRes]) => {
        setContextSummary(ctxRes.contextSummary);
        setSessions(sessRes.sessions);
      })
      .catch(() => {});
  }, [isAuthenticated]);

  const startNewConversation = () => {
    setActiveSessionId(null);
    setErrorMessage(null);
    setMessages([
      { id: `welcome-${Date.now()}`, role: "assistant", content: WELCOME_MSG, timestamp: new Date() },
    ]);
  };

  const openSession = async (id: string) => {
    setErrorMessage(null);
    try {
      const res = await fetchChatSessionDetail(id);
      setActiveSessionId(res.session.id);
      setMessages(
        res.session.messages.map((m) => ({
          id: m.id,
          role: m.role === "USER" ? "user" : "assistant",
          content: m.content,
          timestamp: new Date(m.createdAt),
        })),
      );
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : "Unable to load conversation.");
    }
  };

  const handleDeleteSession = async (id: string) => {
    try {
      await deleteChatSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) startNewConversation();
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : "Unable to delete conversation.");
    }
  };

  const sendMessage = async (overrideText?: string) => {
    if (isSending) return;
    const text = (overrideText ?? inputMessage).trim();
    if (!text) return;

    const userMsg: LocalMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      timestamp: new Date(),
    };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setInputMessage("");
    setIsSending(true);
    setErrorMessage(null);

    try {
      const historyPayload = nextMessages
        .filter((m) => !m.id.startsWith("welcome"))
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await sendPersonalizedChat({
        mode: "consultation",
        ...(activeSessionId ? { sessionId: activeSessionId } : {}),
        messages: historyPayload,
        temperature: 0.5,
        maxTokens: 800,
      });

      if (res.sessionId) setActiveSessionId(res.sessionId);
      if (res.suggestedFollowUps?.length) setSuggestedQuestions(res.suggestedFollowUps);

      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: res.reply, timestamp: new Date() },
      ]);

      if (isAuthenticated) {
        void fetchChatSessions("consultation")
          .then((r) => setSessions(r.sessions))
          .catch(() => {});
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Unable to reach the Career Consultant right now. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <DashboardLayout pageTitle="AI Career Consultant" breadcrumbSection="AI Tools" allowGuestShell>
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Personalized Career Consultant
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Grounded career guidance informed by your real assessment, skill gaps, and roadmap
              progress — without invented salaries or placement guarantees.
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={startNewConversation}
              className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            >
              <MessageSquarePlus className="mr-1.5 h-4 w-4" />
              New Chat
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => navigate("/roadmap")}
              className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
            >
              Open Roadmap
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Student Context Summary + History */}
          <aside className="space-y-4 lg:col-span-1">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Student Context Summary
              </h2>
              {!isAuthenticated ? (
                <p className="mt-2 text-xs text-slate-500">
                  Sign in to share your assessment, skill gaps, and roadmap context with the Career
                  Consultant.
                </p>
              ) : contextSummary ? (
                <dl className="mt-3 space-y-2.5 text-xs">
                  {contextSummary.topCareer ? (
                    <>
                      <div>
                        <dt className="text-slate-500">Top Recommended Career</dt>
                        <dd className="font-semibold text-slate-900">
                          {contextSummary.topCareer.title} ({contextSummary.topCareer.matchScore}%)
                        </dd>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Interest: {contextSummary.topCareer.interestScore}%</span>
                        <span>Readiness: {contextSummary.topCareer.skillReadinessScore}%</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-slate-500">No assessment completed yet.</p>
                  )}
                  {contextSummary.skillCoveragePercent !== null && (
                    <div>
                      <dt className="text-slate-500">Skill Coverage</dt>
                      <dd className="font-semibold text-brand-primary">
                        {contextSummary.skillCoveragePercent}%
                      </dd>
                    </div>
                  )}
                  {contextSummary.activeRoadmap && (
                    <div>
                      <dt className="text-slate-500">Active Roadmap</dt>
                      <dd className="font-medium text-slate-900">
                        {contextSummary.activeRoadmap.progressPercent}% (
                        {contextSummary.activeRoadmap.completedMilestones}/
                        {contextSummary.activeRoadmap.totalMilestones} milestones)
                      </dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="mt-2 text-xs text-slate-500">Loading your context...</p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Past Consultations
              </h2>
              {sessions.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No saved consultations yet.</p>
              ) : (
                <div className="mt-2.5 space-y-1.5">
                  {sessions.slice(0, 8).map((s) => (
                    <div
                      key={s.id}
                      className={`flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs ${
                        activeSessionId === s.id
                          ? "bg-sky-50 font-semibold text-brand-primary"
                          : "text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => void openSession(s.id)}
                        className="min-w-0 flex-1 truncate text-left"
                      >
                        {s.title}
                      </button>
                      <button
                        type="button"
                        aria-label="Delete consultation"
                        onClick={() => void handleDeleteSession(s.id)}
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Chat Surface */}
          <section className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm lg:col-span-3">
            <div className="h-[520px] space-y-4 overflow-y-auto p-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  <div
                    className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full ${
                      msg.role === "assistant"
                        ? "bg-sky-100 text-brand-primary"
                        : "bg-slate-900 text-white"
                    }`}
                  >
                    {msg.role === "assistant" ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-xl px-4 py-3 ${
                      msg.role === "user"
                        ? "bg-brand-primary text-brand-text"
                        : "border border-slate-200 bg-slate-50 text-slate-800"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <MarkdownMessage content={msg.content} />
                    ) : (
                      <p className="whitespace-pre-wrap text-sm">{msg.content}</p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-3 text-[11px] opacity-70">
                      <span>{msg.timestamp.toLocaleTimeString()}</span>
                      {msg.role === "assistant" && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(msg.content);
                              setCopiedId(msg.id);
                              setTimeout(() => setCopiedId(null), 1800);
                            } catch {
                              // ignore
                            }
                          }}
                          className="inline-flex items-center gap-1 hover:opacity-100"
                        >
                          {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                          {copiedId === msg.id ? "Copied" : "Copy"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex items-start gap-3" aria-live="polite">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-100 text-brand-primary">
                    <Bot className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin text-brand-primary" />
                    <span>Career Consultant is preparing guidance...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {suggestedQuestions.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-5 py-2.5">
                {suggestedQuestions.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(q)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 hover:border-indigo-600 hover:bg-sky-50 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div className="border-t border-slate-200 p-4">
              {errorMessage && (
                <div className="mb-3 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      if (!isSending) void sendMessage();
                    }
                  }}
                  disabled={isSending}
                  placeholder="Ask about career focus, skill priorities, internships, or projects..."
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                />
                <Button
                  type="button"
                  disabled={!inputMessage.trim() || isSending}
                  onClick={() => void sendMessage()}
                  className="bg-brand-primary text-brand-text hover:bg-brand-primary-hover"
                >
                  {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </section>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CareerConsultation;
