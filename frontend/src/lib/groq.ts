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

const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "";

export async function generateGroqReply({
  mode,
  tutorFocus,
  messages,
  temperature,
  maxTokens,
}: GroqRequestOptions): Promise<string> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/chat`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mode,
        ...(tutorFocus ? { tutorFocus } : {}),
        messages,
        ...(temperature !== undefined ? { temperature } : {}),
        ...(maxTokens !== undefined ? { maxTokens } : {}),
      }),
    });
  } catch {
    throw new Error("Network error: unable to connect to the backend server.");
  }

  const data = (await response.json().catch(() => ({}))) as ChatApiResponse;

  if (!response.ok) {
    throw new Error(data.error || `Chat request failed with status ${response.status}`);
  }

  const content = data.reply?.trim();

  if (!content) {
    throw new Error("Backend returned an empty response.");
  }

  return content;
}
