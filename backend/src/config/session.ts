import crypto from "node:crypto";
import type { CookieOptions as ExpressCookieOptions } from "express";
import session, { type CookieOptions, type Store } from "express-session";
import MySQLStoreFactory from "express-mysql-session";
import mysql from "mysql2/promise";

export const SESSION_COOKIE_NAME = "routly.sid";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

let mysqlPool: mysql.Pool | null = null;
let sessionStoreInstance: { close?: () => Promise<void> } | null = null;

function resolveCookieOptions(): CookieOptions {
  const isProd = process.env.NODE_ENV === "production";
  const rawSameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
  const sameSite: CookieOptions["sameSite"] =
    rawSameSite === "none" ? "none" : rawSameSite === "strict" ? "strict" : "lax";

  // Browsers reject SameSite=None cookies unless Secure=true
  const secure =
    isProd || process.env.COOKIE_SECURE === "true" || sameSite === "none";

  return {
    httpOnly: true,
    secure,
    sameSite,
    maxAge: SEVEN_DAYS_MS,
    path: "/",
  };
}

export function getClearCookieOptions(): ExpressCookieOptions {
  const { httpOnly, secure, sameSite, path } = resolveCookieOptions();
  return {
    httpOnly,
    secure: secure === true,
    sameSite,
    path,
  };
}

function resolveSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  const isProd = process.env.NODE_ENV === "production";

  if (envSecret && envSecret.length >= 32) {
    return envSecret;
  }

  if (isProd) {
    throw new Error(
      "SESSION_SECRET must be set to a strong secret (at least 32 characters) in production.",
    );
  }

  console.warn(
    "WARNING: SESSION_SECRET is not set or is shorter than 32 characters in backend/.env. Using an ephemeral development secret.",
  );
  return crypto.randomBytes(32).toString("hex");
}

function createMySQLSessionStore(): Store | undefined {
  const databaseUrl = process.env.DATABASE_URL?.trim();
  const isProd = process.env.NODE_ENV === "production";

  if (!databaseUrl) {
    if (isProd) {
      throw new Error("DATABASE_URL is required for persistent MySQL sessions in production.");
    }
    console.warn(
      "WARNING: DATABASE_URL is not configured in backend/.env. Persistent MySQL session store is inactive until DATABASE_URL is set.",
    );
    return undefined;
  }

  const parsed = new URL(databaseUrl);
  const database = parsed.pathname.replace(/^\//, "");
  const sslMode = (parsed.searchParams.get("ssl-mode") || parsed.searchParams.get("sslmode") || "").toLowerCase();
  const sslParam = (parsed.searchParams.get("ssl") || "").toLowerCase();
  const useSsl =
    process.env.MYSQL_SSL === "true" ||
    sslParam === "true" ||
    sslParam === "1" ||
    sslMode === "required" ||
    sslMode === "verify_ca" ||
    sslMode === "verify_identity";

  mysqlPool = mysql.createPool({
    host: parsed.hostname || "localhost",
    port: parsed.port ? Number(parsed.port) : 3306,
    user: decodeURIComponent(parsed.username),
    password: decodeURIComponent(parsed.password),
    database,
    waitForConnections: true,
    connectionLimit: 10,
    connectTimeout: 10_000,
    ...(useSsl ? { ssl: { rejectUnauthorized: sslMode === "verify_ca" || sslMode === "verify_identity" } } : {}),
  });

  const MySQLStore = MySQLStoreFactory(session);
  const store = new MySQLStore(
    {
      clearExpired: true,
      checkExpirationInterval: 15 * 60 * 1000,
      expiration: SEVEN_DAYS_MS,
      createDatabaseTable: true,
      schema: {
        tableName: "user_sessions",
        columnNames: {
          session_id: "session_id",
          expires: "expires",
          data: "data",
        },
      },
    },
    mysqlPool,
  );

  sessionStoreInstance = store as unknown as { close?: () => Promise<void> };
  return store as unknown as Store;
}

export function createSessionMiddleware() {
  const secret = resolveSessionSecret();
  const store = createMySQLSessionStore();
  const cookie = resolveCookieOptions();

  return session({
    name: SESSION_COOKIE_NAME,
    secret,
    store,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    proxy: process.env.TRUST_PROXY === "true" || process.env.NODE_ENV === "production",
    cookie,
  });
}

export async function closeSessionStore(): Promise<void> {
  if (sessionStoreInstance?.close) {
    await sessionStoreInstance.close().catch(() => {});
  }
  if (mysqlPool) {
    await mysqlPool.end().catch(() => {});
  }
}
