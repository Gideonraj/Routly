import { Prisma, UserRole, WorkMode } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Router, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { getClearCookieOptions, SESSION_COOKIE_NAME } from "../config/session.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, SAFE_USER_SELECT } from "../middleware/auth.js";
import { ensureCsrfToken, rotateCsrfToken, verifyCsrfToken } from "../middleware/csrf.js";

const BCRYPT_ROUNDS = 12;

const parsedAuthRateLimit = Number(process.env.AUTH_RATE_LIMIT_MAX);
const authRateLimitMax =
  Number.isFinite(parsedAuthRateLimit) && parsedAuthRateLimit > 0
    ? Math.floor(parsedAuthRateLimit)
    : 10;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: authRateLimitMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: "Too many authentication attempts. Please try again later.",
    });
  },
});

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
    email: z.string().trim().email("Please enter a valid email address.").max(255),
    password: passwordSchema,
    confirmPassword: z.string(),
    currentYear: z.string().trim().max(40).optional(),
    branch: z.string().trim().max(120).optional(),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

const loginSchema = z
  .object({
    email: z.string().trim().email("Please enter a valid email address.").max(255),
    password: z.string().min(1, "Password is required.").max(128),
  })
  .strict();

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120).optional(),
    educationLevel: z.string().trim().max(80).nullable().optional(),
    institution: z.string().trim().max(180).nullable().optional(),
    degree: z.string().trim().max(120).nullable().optional(),
    branch: z.string().trim().max(120).nullable().optional(),
    graduationYear: z.number().int().min(1980).max(2040).nullable().optional(),
    currentYear: z.string().trim().max(40).nullable().optional(),
  })
  .strict();

const stringListSchema = z
  .array(z.string().trim().min(1).max(80))
  .max(20)
  .nullable()
  .optional();

const updatePreferencesSchema = z
  .object({
    preferredDomains: stringListSchema,
    preferredRoles: stringListSchema,
    preferredWorkMode: z.nativeEnum(WorkMode).nullable().optional(),
    preferredLocations: stringListSchema,
    weeklyStudyHours: z.number().int().min(0).max(168).nullable().optional(),
  })
  .strict();

const USER_WITH_RELATIONS_SELECT = {
  ...SAFE_USER_SELECT,
  studentProfile: {
    select: {
      id: true,
      educationLevel: true,
      institution: true,
      degree: true,
      branch: true,
      graduationYear: true,
      currentYear: true,
      updatedAt: true,
    },
  },
  careerPreference: {
    select: {
      id: true,
      preferredDomains: true,
      preferredRoles: true,
      preferredWorkMode: true,
      preferredLocations: true,
      weeklyStudyHours: true,
      updatedAt: true,
    },
  },
} as const;

function regenerateAndSaveSession(req: Request, userId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((regenErr) => {
      if (regenErr) {
        reject(regenErr);
        return;
      }
      req.session.userId = userId;
      const csrfToken = rotateCsrfToken(req);
      req.session.save((saveErr) => {
        if (saveErr) {
          reject(saveErr);
          return;
        }
        resolve(csrfToken);
      });
    });
  });
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) reject(err);
      else resolve();
    });
  });
}

function toJsonInput(value: string[] | null | undefined): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === undefined) return undefined;
  if (value === null) return Prisma.JsonNull;
  return value;
}

export const authRouter = Router();

authRouter.get("/csrf", async (req: Request, res: Response) => {
  try {
    const csrfToken = ensureCsrfToken(req);
    await saveSession(req);
    res.json({ csrfToken });
  } catch (err) {
    console.error("CSRF session error:", err instanceof Error ? err.message : "Unknown error");
    res.status(503).json({ error: "Session store is temporarily unavailable." });
  }
});

authRouter.post("/register", authLimiter, verifyCsrfToken, async (req: Request, res: Response) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    res.status(400).json({
      error: firstIssue?.message || "Invalid registration details.",
      field: firstIssue?.path[0] ? String(firstIssue.path[0]) : undefined,
    });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase();

  try {
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);

    const createdUser = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email: normalizedEmail,
        passwordHash,
        role: UserRole.STUDENT,
        studentProfile: {
          create: {
            currentYear: parsed.data.currentYear || null,
            branch: parsed.data.branch || null,
          },
        },
        careerPreference: {
          create: {
            preferredWorkMode: WorkMode.FLEXIBLE,
          },
        },
      },
      select: USER_WITH_RELATIONS_SELECT,
    });

    const csrfToken = await regenerateAndSaveSession(req, createdUser.id);
    res.status(201).json({ user: createdUser, csrfToken });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
    console.error("Registration error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to create account right now. Please try again." });
  }
});

authRouter.post("/login", authLimiter, verifyCsrfToken, async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please enter a valid email and password." });
    return;
  }

  const normalizedEmail = parsed.data.email.toLowerCase();

  try {
    const userRecord = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      select: {
        ...USER_WITH_RELATIONS_SELECT,
        passwordHash: true,
      },
    });

    if (!userRecord || !userRecord.isActive) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const isPasswordValid = await bcrypt.compare(parsed.data.password, userRecord.passwordHash);
    if (!isPasswordValid) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const { passwordHash: _omitted, ...safeUser } = userRecord;
    const csrfToken = await regenerateAndSaveSession(req, safeUser.id);
    res.json({ user: safeUser, csrfToken });
  } catch (err) {
    console.error("Login error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to sign in right now. Please try again." });
  }
});

authRouter.post("/logout", verifyCsrfToken, (req: Request, res: Response) => {
  req.session.destroy((err) => {
    if (err) {
      console.error("Logout session destroy error:", err instanceof Error ? err.message : "Unknown error");
      res.status(500).json({ error: "Unable to complete logout." });
      return;
    }

    res.clearCookie(SESSION_COOKIE_NAME, getClearCookieOptions());
    res.json({ message: "Logged out successfully." });
  });
});

authRouter.get("/me", requireAuth, async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: USER_WITH_RELATIONS_SELECT,
    });

    if (!user) {
      res.status(401).json({ error: "Session is invalid or expired." });
      return;
    }

    const csrfToken = ensureCsrfToken(req);
    await saveSession(req);
    res.json({ user, csrfToken });
  } catch (err) {
    console.error("Fetch current user error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to load account details." });
  }
});

authRouter.patch("/profile", requireAuth, verifyCsrfToken, async (req: Request, res: Response) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    res.status(400).json({ error: firstIssue?.message || "Invalid profile data." });
    return;
  }

  const { name, educationLevel, institution, degree, branch, graduationYear, currentYear } =
    parsed.data;

  try {
    const updatedUser = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        studentProfile: {
          upsert: {
            create: {
              educationLevel: educationLevel ?? null,
              institution: institution ?? null,
              degree: degree ?? null,
              branch: branch ?? null,
              graduationYear: graduationYear ?? null,
              currentYear: currentYear ?? null,
            },
            update: {
              ...(educationLevel !== undefined ? { educationLevel } : {}),
              ...(institution !== undefined ? { institution } : {}),
              ...(degree !== undefined ? { degree } : {}),
              ...(branch !== undefined ? { branch } : {}),
              ...(graduationYear !== undefined ? { graduationYear } : {}),
              ...(currentYear !== undefined ? { currentYear } : {}),
            },
          },
        },
      },
      select: USER_WITH_RELATIONS_SELECT,
    });

    res.json({ user: updatedUser });
  } catch (err) {
    console.error("Update profile error:", err instanceof Error ? err.message : "Unknown error");
    res.status(500).json({ error: "Unable to update profile." });
  }
});

authRouter.patch(
  "/preferences",
  requireAuth,
  verifyCsrfToken,
  async (req: Request, res: Response) => {
    const parsed = updatePreferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      res.status(400).json({ error: firstIssue?.message || "Invalid preferences data." });
      return;
    }

    const {
      preferredDomains,
      preferredRoles,
      preferredWorkMode,
      preferredLocations,
      weeklyStudyHours,
    } = parsed.data;

    try {
      const updatedUser = await prisma.user.update({
        where: { id: req.user!.id },
        data: {
          careerPreference: {
            upsert: {
              create: {
                preferredDomains: toJsonInput(preferredDomains),
                preferredRoles: toJsonInput(preferredRoles),
                preferredWorkMode: preferredWorkMode ?? WorkMode.FLEXIBLE,
                preferredLocations: toJsonInput(preferredLocations),
                weeklyStudyHours: weeklyStudyHours ?? null,
              },
              update: {
                ...(preferredDomains !== undefined
                  ? { preferredDomains: toJsonInput(preferredDomains) }
                  : {}),
                ...(preferredRoles !== undefined
                  ? { preferredRoles: toJsonInput(preferredRoles) }
                  : {}),
                ...(preferredWorkMode !== undefined ? { preferredWorkMode } : {}),
                ...(preferredLocations !== undefined
                  ? { preferredLocations: toJsonInput(preferredLocations) }
                  : {}),
                ...(weeklyStudyHours !== undefined ? { weeklyStudyHours } : {}),
              },
            },
          },
        },
        select: USER_WITH_RELATIONS_SELECT,
      });

      res.json({ user: updatedUser });
    } catch (err) {
      console.error(
        "Update preferences error:",
        err instanceof Error ? err.message : "Unknown error",
      );
      res.status(500).json({ error: "Unable to update career preferences." });
    }
  },
);
