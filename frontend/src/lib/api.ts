const API_BASE_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "";

export type UserRole = "STUDENT" | "PROFESSIONAL" | "ADMIN";
export type WorkMode = "REMOTE" | "HYBRID" | "ONSITE" | "FLEXIBLE";

export interface StudentProfileData {
  id: string;
  educationLevel: string | null;
  institution: string | null;
  degree: string | null;
  branch: string | null;
  graduationYear: number | null;
  currentYear: string | null;
  updatedAt: string;
}

export interface CareerPreferenceData {
  id: string;
  preferredDomains: string[] | null;
  preferredRoles: string[] | null;
  preferredWorkMode: WorkMode | null;
  preferredLocations: string[] | null;
  weeklyStudyHours: number | null;
  updatedAt: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
  studentProfile: StudentProfileData | null;
  careerPreference: CareerPreferenceData | null;
}

export class ApiError extends Error {
  status: number;
  field?: string;

  constructor(message: string, status: number, field?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.field = field;
  }
}

let cachedCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  cachedCsrfToken = token;
}

async function fetchCsrfToken(): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
  });

  const data = (await response.json().catch(() => ({}))) as { csrfToken?: string; error?: string };

  if (!response.ok || !data.csrfToken) {
    throw new ApiError(
      data.error || "Unable to initialize secure session.",
      response.status || 500,
    );
  }

  cachedCsrfToken = data.csrfToken;
  return data.csrfToken;
}

interface ApiFetchOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  skipCsrf?: boolean;
}

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const method = options.method || "GET";
  const isMutating = method !== "GET";

  const execute = async (csrfToken: string | null): Promise<Response> => {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    if (isMutating && !options.skipCsrf && csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }

    try {
      return await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        credentials: "include",
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      });
    } catch {
      throw new ApiError("Network error: unable to connect to the server.", 0);
    }
  };

  let token = cachedCsrfToken;
  if (isMutating && !options.skipCsrf && !token) {
    token = await fetchCsrfToken();
  }

  let response = await execute(token);

  // If CSRF token was stale (e.g., expired session), refresh once and retry
  if (response.status === 403 && isMutating && !options.skipCsrf) {
    const freshToken = await fetchCsrfToken();
    response = await execute(freshToken);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new ApiError(
      response.ok
        ? "Backend API is unreachable or misconfigured (received HTML instead of JSON). Please check VITE_API_URL."
        : `Request failed with status ${response.status}`,
      response.ok ? 502 : response.status,
    );
  }

  const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;

  if (!data || typeof data !== "object") {
    throw new ApiError("Invalid JSON response received from the server.", response.status || 502);
  }

  if (typeof data.csrfToken === "string") {
    cachedCsrfToken = data.csrfToken;
  }

  if (!response.ok) {
    const errorMsg =
      typeof data.error === "string"
        ? data.error
        : `Request failed with status ${response.status}`;
    const field = typeof data.field === "string" ? data.field : undefined;
    throw new ApiError(errorMsg, response.status, field);
  }

  return data as T;
}
