import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Bot,
  Briefcase,
  Check,
  Code2,
  Copy,
  Loader2,
  Map as MapIcon,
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
  type TutorLearningMode,
} from "@/lib/phase5Api";

interface LocalMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

const LEARNING_MODES: Array<{
  id: TutorLearningMode;
  label: string;
  description: string;
  icon: typeof BookOpen;
}> = [
  { id: "learn", label: "Learn", description: "Simple step-by-step explanations & examples", icon: BookOpen },
  { id: "practice", label: "Practice", description: "Exercises, hints & answer feedback", icon: Code2 },
  { id: "interview", label: "Interview", description: "Role-specific questions & coaching", icon: Briefcase },
  { id: "roadmap", label: "Roadmap", description: "Teach your next pending roadmap topic", icon: MapIcon },
];

const INITIAL_WELCOME =
  "Hello! I'm your Routly AI Tutor. Choose a learning mode above (**Learn**, **Practice**, **Interview**, or **Roadmap**) and ask about any concept, exercise, or topic from your learning roadmap.";

const AITutorChat = () => {
  const { isAuthenticated } = useAuth();
  const [learningMode, setLearningMode] = useState<TutorLearningMode>("learn");
  const [contextSummary, setContextSummary] = useState<StudentContextSummaryDto | null>(null);
  const [sessions, setSessions] = useState<ChatSessionSummaryDto[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const [messages, setMessages] = useState<LocalMessage[]>([
    { id: "welcome", role: "assistant", content: INITIAL_WELCOME, timestamp: new Date() },
  ]);
  const [suggestedFollowUps, setSuggestedFollowUps] = useState<string[]>([
    "Explain my next roadmap topic in simple language",
    "Give me a small coding practice exercise",
    "Ask me a beginner interview question for my target career",
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const loadSidebarData = async () => {
    if (!isAuthenticated) return;
    try {
      const [ctxRes, sessRes] = await Promise.all([
        fetchStudentChatContext(),
        fetchChatSessions("tutor"),
      ]);
      setContextSummary(ctxRes.contextSummary);
      setSessions(sessRes.sessions);
    } catch {
      // Non-blocking sidebar metadata load
    }
  };

  useEffect(() => {
    void loadSidebarData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated]);

  const startNewConversation = () => {
    setActiveSessionId(null);
    setErrorMessage(null);
    setMessages([
      { id: `welcome-${Date.now()}`, role: "assistant", content: INITIAL_WELCOME, timestamp: new Date() },
    ]);
  };

  const openSession = async (sessionId: string) => {
    setErrorMessage(null);
    try {
      const res = await fetchChatSessionDetail(sessionId);
      setActiveSessionId(res.session.id);
      if (
        res.session.learningMode &&
        ["learn", "practice", "interview", "roadmap"].includes(res.session.learningMode)
      ) {
        setLearningMode(res.session.learningMode as TutorLearningMode);
      }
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
      if (activeSessionId === id) {
        startNewConversation();
      }
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : "Unable to delete conversation.");
    }
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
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
        mode: "tutor",
        learningMode,
        ...(activeSessionId ? { sessionId: activeSessionId } : {}),
        messages: historyPayload,
        temperature: 0.55,
        maxTokens: 800,
      });

      if (res.sessionId) {
        setActiveSessionId(res.sessionId);
      }
      if (res.suggestedFollowUps?.length) {
        setSuggestedFollowUps(res.suggestedFollowUps);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: res.reply,
          timestamp: new Date(),
        },
      ]);

      if (isAuthenticated) {
        void fetchChatSessions("tutor")
          .then((r) => setSessions(r.sessions))
          .catch(() => {});
      }
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.message
          : "Unable to reach the AI Tutor right now. Please try again.",
      );
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isSending) void sendMessage();
    }
  };

  return (
    <DashboardLayout pageTitle="AI Tutor" breadcrumbSection="Learning" allowGuestShell>
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 sm:text-3xl">
              Personalized AI Tutor
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {contextSummary?.activeRoadmap
                ? `Aware of your ${contextSummary.activeRoadmap.title} (${contextSummary.activeRoadmap.progressPercent}% complete)`
                : "Student-aware learning assistant with Learn, Practice, Interview, and Roadmap modes."}
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={startNewConversation}
            className="border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
          >
            <MessageSquarePlus className="mr-1.5 h-4 w-4" />
            New Conversation
          </Button>
        </div>

        {/* Learning Mode Switcher */}
        <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {LEARNING_MODES.map((m) => {
            const active = learningMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setLearningMode(m.id)}
                className={`rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-indigo-600 bg-sky-50/80 ring-1 ring-indigo-500"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <m.icon className={`h-4 w-4 ${active ? "text-brand-primary" : "text-slate-500"}`} />
                  <span>{m.label} Mode</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">{m.description}</p>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Sidebar: Context + Saved Conversations */}
          <aside className="space-y-4 lg:col-span-1">
            {contextSummary && (
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Your Learning Context
                </h2>
                <dl className="mt-2.5 space-y-2 text-xs">
                  {contextSummary.topCareer && (
                    <div>
                      <dt className="text-slate-500">Target Career</dt>
                      <dd className="font-semibold text-slate-900">{contextSummary.topCareer.title}</dd>
                    </div>
                  )}
                  {contextSummary.activeRoadmap?.nextPendingTopic && (
                    <div>
                      <dt className="text-slate-500">Next Roadmap Topic</dt>
                      <dd className="font-medium text-brand-primary">
                        {contextSummary.activeRoadmap.nextPendingTopic}
                      </dd>
                    </div>
                  )}
                  {contextSummary.missingSkills.length > 0 && (
                    <div>
                      <dt className="text-slate-500">Priority Skills</dt>
                      <dd className="mt-1 flex flex-wrap gap-1">
                        {contextSummary.missingSkills.slice(0, 4).map((sk) => (
                          <span
                            key={sk}
                            className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-900"
                          >
                            {sk}
                          </span>
                        ))}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Conversation History
              </h2>
              {!isAuthenticated ? (
                <p className="mt-2 text-xs text-slate-500">
                  Sign in to persist conversations and personalize tutor explanations to your
                  roadmap.
                </p>
              ) : sessions.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No saved tutor chats yet.</p>
              ) : (
                <div className="mt-2.5 space-y-1.5">
                  {sessions.slice(0, 8).map((s) => (
                    <div
                      key={s.id}
                      className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-xs transition ${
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
                        aria-label="Delete conversation"
                        onClick={() => void handleDeleteSession(s.id)}
                        className="text-slate-400 opacity-70 hover:text-red-600 hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>

          {/* Main Chat Panel */}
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
                          onClick={() => void handleCopy(msg.id, msg.content)}
                          className="inline-flex items-center gap-1 hover:opacity-100"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy
                            </>
                          )}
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
                    <span>AI Tutor is thinking...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Follow-Ups */}
            {suggestedFollowUps.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-slate-100 px-5 py-2.5">
                {suggestedFollowUps.map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(q)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs text-slate-700 transition hover:border-indigo-600 hover:bg-sky-50 disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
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
                  onKeyDown={handleKeyDown}
                  disabled={isSending}
                  placeholder={`Ask in ${learningMode} mode (Press Enter to send)...`}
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

export default AITutorChat;
