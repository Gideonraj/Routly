import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import {
  apiFetch,
  setCsrfToken,
  type AuthUser,
  type WorkMode,
} from "@/lib/api";

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  currentYear?: string;
  branch?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  name?: string;
  educationLevel?: string | null;
  institution?: string | null;
  degree?: string | null;
  branch?: string | null;
  graduationYear?: number | null;
  currentYear?: string | null;
}

export interface UpdatePreferencesPayload {
  preferredDomains?: string[] | null;
  preferredRoles?: string[] | null;
  preferredWorkMode?: WorkMode | null;
  preferredLocations?: string[] | null;
  weeklyStudyHours?: number | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<AuthUser>;
  updatePreferences: (payload: UpdatePreferencesPayload) => Promise<AuthUser>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Safely cleans up legacy insecure localStorage auth keys created by the
 * deprecated auth.html prototype (which stored plaintext passwords).
 * Does not touch unrelated localStorage keys.
 */
function purgeLegacyPlaintextAuthStorage(): void {
  try {
    const rawCurrentUser = window.localStorage.getItem("currentUser");
    if (rawCurrentUser) {
      const parsed = JSON.parse(rawCurrentUser) as Record<string, unknown>;
      if (parsed && typeof parsed === "object" && "password" in parsed) {
        window.localStorage.removeItem("currentUser");
      }
    }

    const rawUsers = window.localStorage.getItem("users");
    if (rawUsers) {
      const parsed = JSON.parse(rawUsers) as unknown;
      if (
        Array.isArray(parsed) &&
        parsed.some(
          (entry) =>
            entry && typeof entry === "object" && "password" in (entry as Record<string, unknown>),
        )
      ) {
        window.localStorage.removeItem("users");
      }
    }
  } catch {
    // Ignore storage access or malformed JSON errors
  }
}

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: AuthUser; csrfToken?: string }>("/api/auth/me", {
        method: "GET",
      });
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    purgeLegacyPlaintextAuthStorage();
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const data = await apiFetch<{ user: AuthUser; csrfToken?: string }>("/api/auth/login", {
      method: "POST",
      body: payload,
    });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const data = await apiFetch<{ user: AuthUser; csrfToken?: string }>("/api/auth/register", {
      method: "POST",
      body: payload,
    });
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiFetch<{ message: string }>("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      setUser(null);
      setCsrfToken(null);
    }
  }, []);

  const updateProfile = useCallback(async (payload: UpdateProfilePayload): Promise<AuthUser> => {
    const data = await apiFetch<{ user: AuthUser }>("/api/auth/profile", {
      method: "PATCH",
      body: payload,
    });
    setUser(data.user);
    return data.user;
  }, []);

  const updatePreferences = useCallback(
    async (payload: UpdatePreferencesPayload): Promise<AuthUser> => {
      const data = await apiFetch<{ user: AuthUser }>("/api/auth/preferences", {
        method: "PATCH",
        body: payload,
      });
      setUser(data.user);
      return data.user;
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        updatePreferences,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return ctx;
}
