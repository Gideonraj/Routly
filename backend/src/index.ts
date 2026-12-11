import "dotenv/config";
import { Prisma } from "@prisma/client";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { closeSessionStore, createSessionMiddleware } from "./config/session.js";
import { checkDatabaseHealth, disconnectDatabase } from "./lib/prisma.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { assessmentRouter } from "./routes/assessment.js";
import { authRouter } from "./routes/auth.js";
import { careersRouter } from "./routes/careers.js";
import { chatRouter } from "./routes/chat.js";
import { dashboardRouter } from "./routes/dashboard.js";
import { notificationsRouter } from "./routes/notifications.js";
import { progressRouter } from "./routes/progress.js";
import { resourcesRouter } from "./routes/resources.js";
import { roadmapsRouter } from "./routes/roadmaps.js";
import { skillGapRouter } from "./routes/skillGap.js";
import { studyPlannerRouter } from "./routes/studyPlanner.js";

const app = express();
const isProd = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT) || 5000;

const configuredOrigins = (process.env.FRONTEND_ORIGIN || (isProd ? "" : "http://localhost:8080"))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

if (isProd) {
  if (configuredOrigins.length === 0) {
    throw new Error("FRONTEND_ORIGIN must be explicitly configured in production.");
  }
  if (configuredOrigins.includes("*")) {
    throw new Error("Wildcard '*' is not allowed in FRONTEND_ORIGIN when credentials are enabled.");
  }
}

app.disable("x-powered-by");

if (process.env.TRUST_PROXY === "true" || isProd) {
  app.set("trust proxy", 1);
}

app.use(requestLogger);
app.use(helmet());
app.use(
  cors({
    origin: configuredOrigins,
    credentials: true,
    allowedHeaders: ["Content-Type", "X-CSRF-Token", "X-Request-Id"],
  }),
);
app.use(express.json({ limit: "32kb" }));
app.use(createSessionMiddleware());

/**
 * IP-based rate limiting on /api/chat to prevent abuse and protect AI quota.
 */
const parsedRateLimitMax = Number(process.env.CHAT_RATE_LIMIT_MAX);
const chatRateLimitMax =
  Number.isFinite(parsedRateLimitMax) && parsedRateLimitMax > 0
    ? Math.floor(parsedRateLimitMax)
    : 20;

const chatRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: chatRateLimitMax,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: "Too many chat requests from this IP. Please try again later.",
    });
  },
});

// Standard liveness probe (no external dependency check)
app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Standard readiness probe (checks MySQL connectivity; returns 503 when unavailable)
app.get("/ready", async (_req, res) => {
  const dbConnected = await checkDatabaseHealth();
  if (!dbConnected) {
    res.status(503).json({
      status: "not_ready",
      database: "disconnected",
    });
    return;
  }
  res.status(200).json({
    status: "ready",
    database: "connected",
  });
});

// Backward-compatible API health endpoint
app.get("/api/health", async (_req, res) => {
  const dbConnected = await checkDatabaseHealth();
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? "ok" : "degraded",
    database: dbConnected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/assessment", assessmentRouter);
app.use("/api/careers", careersRouter);
app.use("/api/skill-gap", skillGapRouter);
app.use("/api/roadmaps", roadmapsRouter);
app.use("/api/study-planner", studyPlannerRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/resources", resourcesRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/progress", progressRouter);
app.use("/api/chat", chatRateLimiter, chatRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Route not found." });
});

app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const errorObj = err as { status?: number; type?: string };

  if (err instanceof SyntaxError && errorObj.status === 400 && "body" in err) {
    res.status(400).json({ error: "Invalid JSON payload." });
    return;
  }

  if (errorObj?.type === "entity.too.large" || errorObj?.status === 413) {
    res.status(413).json({ error: "Request payload exceeds the maximum allowed size." });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({ error: "A record with this unique value already exists." });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({ error: "The requested record was not found." });
      return;
    }
  }

  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "error",
      requestId: req.requestId ?? null,
      method: req.method,
      route: req.path,
      error: err instanceof Error ? err.message : "Unknown server error",
    }),
  );
  res.status(500).json({ error: "Internal server error." });
});

const server = app.listen(port, () => {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "info",
      event: "server_started",
      port,
      environment: process.env.NODE_ENV || "development",
    }),
  );
});

let isShuttingDown = false;
async function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "info",
      event: "shutdown_initiated",
      signal,
    }),
  );

  const forceExitTimer = setTimeout(() => {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "error",
        event: "shutdown_forced_timeout",
      }),
    );
    process.exit(1);
  }, 10_000);
  forceExitTimer.unref();

  server.close(async () => {
    await closeSessionStore();
    await disconnectDatabase();
    clearTimeout(forceExitTimer);
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
