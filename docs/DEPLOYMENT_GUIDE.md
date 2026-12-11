# Routly — Production Deployment & Operations Guide

This guide covers building, configuring, starting, verifying, and rolling back Routly in any Node.js + MySQL hosting environment (VM, Docker, PaaS, or reverse-proxied server).

---

## 1. Architecture Overview

- **Frontend:** Static SPA built with Vite (React 18 + TypeScript + Tailwind CSS). Output directory: `frontend/dist/`.
- **Backend:** Express 4 + TypeScript API server compiled to `backend/dist/index.js`.
- **Database:** MySQL 8+ (or MariaDB 10.4+) via Prisma ORM (`backend/prisma/schema.prisma`) + persistent MySQL sessions (`user_sessions` via `express-mysql-session`).
- **AI Provider:** Groq Cloud API (`openai/gpt-oss-120b`), invoked strictly from the backend.

---

## 2. Production Environment Configuration

### Backend (`backend/.env` or platform environment variables)

Copy `backend/.env.example` as a reference. Never commit `.env` files.

| Variable | Required in Prod | Description |
|---|---|---|
| `NODE_ENV` | Yes | Must be `production`. Enables Secure cookies, trust proxy, strict CORS checks, and hides stack traces. |
| `PORT` | Yes | Port Express listens on (e.g. `5000`). |
| `DATABASE_URL` | Yes | MySQL connection string: `mysql://USER:PASSWORD@HOST:3306/CareerPath_ai`. URL-encode special characters in passwords. |
| `SESSION_SECRET` | Yes | Cryptographically random string, **at least 32 characters** (64 hex chars recommended). Generate with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `FRONTEND_ORIGIN` | Yes | Exact frontend origin(s), comma-separated (e.g. `https://app.routly.example.com`). Wildcard `*` is rejected on startup in production. |
| `GROQ_API_KEY` | Yes* | Groq Cloud API key. (*App remains usable with deterministic fallbacks if temporarily unavailable.) |
| `GROQ_MODEL` | Optional | Defaults to `openai/gpt-oss-120b`. |
| `TRUST_PROXY` | Optional | Automatically enabled when `NODE_ENV=production`. Required behind Nginx/Cloudflare/load balancers. |
| `COOKIE_SAMESITE` | Optional | Default `lax` (same-site). Set `none` **only** if frontend and backend are hosted on different top-level sites (requires HTTPS + `COOKIE_SECURE=true`). |
| `COOKIE_SECURE` | Optional | Automatically `true` when `NODE_ENV=production` or `COOKIE_SAMESITE=none`. |
| `AUTH_RATE_LIMIT_MAX` | Optional | Max auth attempts per 15-minute window per IP (default `10`). |
| `CHAT_RATE_LIMIT_MAX` | Optional | Max chat requests per 15-minute window per IP (default `20`). |

### Frontend (`frontend/.env.production` or build-time env)

Copy `frontend/.env.example` as a reference:

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Only for cross-origin | Leave empty if reverse proxy routes `/api/*` to backend on the same origin. Set to `https://api.routly.example.com` if hosted on a separate origin. |

---

## 3. Database Setup & Migrations

1. Create the MySQL database with `utf8mb4`:
   ```sql
   CREATE DATABASE IF NOT EXISTS CareerPath_ai
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```
2. Grant least-privilege permissions to the application MySQL user (`SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES` on `CareerPath_ai.*`).
3. Apply Prisma migrations:
   ```bash
   cd backend
   npm ci
   npx prisma generate
   npx prisma migrate deploy
   ```
4. Seed initial curated catalogues (idempotent — safe to run repeatedly):
   ```bash
   npm run prisma:seed
   ```
   This seeds the 12 curated `CareerPath` records and 24 `LearningResource` records without modifying any student records.

---

## 4. Build & Start Instructions

### Backend

```bash
cd backend
npm ci
npx prisma generate
npm run build
NODE_ENV=production npm start
```

### Frontend

```bash
cd frontend
npm ci
npm run build
```

Serve `frontend/dist/` from Nginx, Caddy, Cloudflare Pages, S3+CloudFront, or any static file host with SPA fallback (`try_files $uri /index.html;`) so client-side routes (`/dashboard`, `/assessment`, `/roadmap`, etc.) resolve cleanly.

---

## 5. Health Check Endpoints

| Endpoint | Purpose | Healthy Response | Unhealthy Response |
|---|---|---|---|
| `GET /health` | Liveness probe (process alive) | `200 { "status": "ok", "uptimeSeconds": ..., "timestamp": "..." }` | Process unreachable |
| `GET /ready` | Readiness probe (MySQL connectivity) | `200 { "status": "ready", "database": "connected" }` | `503 { "status": "not_ready", "database": "disconnected" }` |
| `GET /api/health` | Backward-compatible API health | `200 { "status": "ok", "database": "connected" }` | `503 { "status": "degraded", "database": "disconnected" }` |

None of these endpoints expose credentials, secrets, or internal configuration.

---

## 6. Pre-Launch Deployment Checklist

- [ ] HTTPS / TLS termination configured for both frontend and backend.
- [ ] `NODE_ENV=production` set on backend.
- [ ] `SESSION_SECRET` is a unique 64-character random hex string.
- [ ] `FRONTEND_ORIGIN` matches the exact production frontend URL (no `*`, no trailing slash).
- [ ] `DATABASE_URL` points to production MySQL with automated daily backups configured.
- [ ] `npx prisma migrate status` reports `Database schema is up to date!`.
- [ ] `npm run prisma:seed` completed (12 careers + 24 learning resources present).
- [ ] `GET /health` returns `200` and `GET /ready` returns `200`.
- [ ] Registration, login, session persistence across refresh, CSRF protection, and logout verified over HTTPS.
- [ ] Structured JSON request logs are being collected by your log aggregator (`X-Request-Id` header verified).
- [ ] No `.env` files or secrets exist in the Git repository or `frontend/dist/`.

---

## 7. Rollback Instructions

If a production release exhibits a critical regression:

1. **Rollback Application Code:**
   - Redeploy the previous known-good release tag/artifact for `backend/` and `frontend/dist/`.
   - Restart the backend process and confirm `GET /ready` returns `200`.
2. **Database Rollback (only if a schema migration caused the issue):**
   - Stop backend traffic.
   - Follow Section 3 of `docs/DATABASE_BACKUP_AND_RECOVERY.md` to restore the pre-deployment MySQL backup.
   - Start the previous backend release and verify `npx prisma migrate status` and `GET /ready`.
3. **Post-Incident Check:**
   - Review structured JSON logs filtered by `level: "error"` and `requestId` to identify root cause before re-attempting deployment.

---

## 8. Hostinger Deployment Guide (`routly.gideonraj.com` + `api.routly.gideonraj.com`)

> Your existing portfolio on `gideonraj.com` remains completely untouched. Routly runs on its own subdomains and its own production MySQL database.

### Step 1: Verify Your Hostinger Plan Capability
- **Frontend (`routly.gideonraj.com`):** Static Vite bundle (`frontend/dist/`) works on **any** Hostinger plan (Shared, Business, Cloud, or VPS).
- **Backend (`api.routly.gideonraj.com`):** Requires **Hostinger Node.js Web App** (Business/Cloud plans with Node.js 20+ support) or a **Hostinger VPS**.
  - *If your current Hostinger plan is PHP-only Shared Hosting without persistent Node.js support:* host the **Frontend** + **MySQL** (or external MySQL) on Hostinger, and host the **Backend (`backend/`)** on **Railway**, **Render**, or **Fly.io**, then point a `CNAME` DNS record for `api.routly.gideonraj.com` to that backend provider.

### Step 2: Production MySQL Database (Hostinger hPanel)
1. Go to **hPanel → Databases → Management**.
2. Create a **new separate database** (e.g. `u123456_routly_prod`) and a dedicated MySQL user with a strong password. *(Do not reuse your portfolio database.)*
3. Build your `DATABASE_URL` (URL-encode special characters like `@` → `%40`):
   ```env
   DATABASE_URL="mysql://DB_USER:URL_ENCODED_PASS@DB_HOST:3306/DB_NAME"
   ```
   *(If connecting from an external backend host like Railway/Render, enable **Remote MySQL** in hPanel → Databases → Remote MySQL and add the backend's IP or `%`.)*

### Step 3: Deploy Backend (`api.routly.gideonraj.com`)
1. Create subdomain `api.routly.gideonraj.com` in **hPanel → Domains → Subdomains** (or point `CNAME` to your Node host).
2. Enable **SSL/HTTPS** in **hPanel → Security → SSL**.
3. Configure the Node.js App:
   - **Node.js version:** `20.x` or `22.x`
   - **Application root:** `backend`
   - **Install command:** `npm ci` (runs `prisma generate` automatically via `postinstall`)
   - **Build command:** `npm run build` (`prisma generate && tsc`)
   - **Startup file / command:** `dist/index.js` / `npm start`
4. Set **Environment Variables** in the hosting panel (never upload `.env` to Git):
   ```env
   NODE_ENV=production
   PORT=5000
   FRONTEND_ORIGIN=https://routly.gideonraj.com
   DATABASE_URL="mysql://PROD_DB_USER:PROD_DB_PASSWORD@PROD_DB_HOST:3306/routly_prod"
   SESSION_SECRET=<64-char-hex-secret>
   GROQ_API_KEY=<your-groq-api-key>
   GROQ_MODEL=openai/gpt-oss-120b
   COOKIE_SAMESITE=lax
   COOKIE_SECURE=true
   TRUST_PROXY=true
   ```
5. Run safe production migrations & seed **once** via SSH / deploy shell (NEVER run `prisma migrate reset`):
   ```bash
   cd backend
   npx prisma migrate deploy
   npm run prisma:seed
   ```
6. Verify:
   - `https://api.routly.gideonraj.com/health` → `200 OK`
   - `https://api.routly.gideonraj.com/ready` → `200 { "status": "ready", "database": "connected" }`

### Step 4: Deploy Frontend (`routly.gideonraj.com`)
1. Create subdomain `routly.gideonraj.com` in **hPanel → Domains → Subdomains** and enable **SSL/HTTPS**.
2. Set build-time environment variable:
   ```env
   VITE_API_URL=https://api.routly.gideonraj.com
   ```
3. Build locally or via Git deployment:
   ```bash
   cd frontend
   npm ci
   npm run build
   ```
4. Upload the contents of `frontend/dist/` (including `.htaccess` copied from `frontend/public/.htaccess`) into the `routly.gideonraj.com` document root (`public_html/routly/`).
   - `.htaccess` ensures React Router paths (`/dashboard`, `/assessment`, `/roadmap`, etc.) resolve to `index.html` instead of returning `404`.
5. Verify:
   - Visit `https://routly.gideonraj.com`
   - Test registration, login, page refresh (session persistence), assessment, roadmap, AI tutor chat, and logout.
