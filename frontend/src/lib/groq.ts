import { apiFetch } from "@/lib/api";

export type ChatMode = "tutor" | "consultation";
export type TutorFocus = "concept" | "motivation" | "resource" | "general";

export type GroqChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatApiResponse = {
  reply?: string;
  error?: string;
};

type GroqRequestOptions = {
  mode: ChatMode;
  tutorFocus?: TutorFocus;
  messages: GroqChatMessage[];
  temperature?: number;
  maxTokens?: number;
};

export async function generateGroqReply({
  mode,
  tutorFocus,
  messages,
  temperature,
  maxTokens,
}: GroqRequestOptions): Promise<string> {
  const data = await apiFetch<ChatApiResponse>("/api/chat", {
    method: "POST",
    body: {
      mode,
      ...(tutorFocus ? { tutorFocus } : {}),
      messages,
      ...(temperature !== undefined ? { temperature } : {}),
      ...(maxTokens !== undefined ? { maxTokens } : {}),
    },
  });

  const content = data.reply?.trim();

  if (!content) {
    throw new Error("Backend returned an empty response.");
  }

  return content;
}
