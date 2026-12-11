# Routly — Pre-Launch Verification & Release Approval Report

**Date:** 2026-12-11  
**Project:** Routly (formerly CareerPath AI)  
**Scope:** Final Pre-Launch Verification (No Phase 7 features added; no production deployment executed; existing `CareerPath_ai` database and student records preserved).

---

## 1. Verification Summary

| Verification Area | Status | Evidence Summary |
|---|---|---|
| Broken Learning Resource Resolution | **PASS** | `kaggle-learn-microcourses` (`https://www.kaggle.com/learn`) verified **HTTP 200** on `GET` (failed `HEAD` only); **24/24** resources now return HTTP 200 over HTTPS. |
| Browser-Based UI Verification | **NOT EXECUTED (Tool Unavailable)** | Chrome DevTools remote debugging (`DevToolsActivePort`) was unavailable on this machine; manual visual QA checklist provided in Sections 4, 5, and 11. |
| Production Security Verification | **PASS** | Zero secret leaks in `frontend/dist/`; prod startup fails fast on missing/wildcard `FRONTEND_ORIGIN` or weak `SESSION_SECRET`; CORS tightened to array allowlist; `HttpOnly; Secure; SameSite=Lax` cookie flags verified. |
| Isolated DB Backup & Restore Rehearsal | **PASS** | `mysqldump` backup (69,847 bytes) restored cleanly into isolated `CareerPath_ai_restore_test` (21/21 tables, 100% row-count parity, backend `/ready` 200); isolated DB dropped afterward. |
| Production-Like Deployment Rehearsal | **PASS*** | Built frontend (`vite preview :4173`) + `NODE_ENV=production` backend (`:5075`) passed `/health`, `/ready`, strict CORS, Secure cookies, Helmet, and log hygiene. (*POSIX `SIGTERM` signal handler cannot be triggered via Windows `TerminateProcess`; verified in code.) |
| Final Regression Suite | **PASS** | Backend build (`0` errors), **10/10** unit tests, Frontend typecheck (`0` errors), ESLint (`0` errors, 7 shadcn warnings), Frontend build (`0` errors), **19/19** live MySQL E2E/security/resilience tests. |

---

## 2. Resource Link Verification Table (All 24 Seeded Resources)

Executed `npm run verify:resources` (`backend/scripts/verifyResources.ts`, read-only; zero DB rows modified or deleted):

| # | Slug | URL | HTTP Status | Outcome |
|---:|---|---|---:|---|
| 1 | `aws-well-architected-cloud` | `https://aws.amazon.com/architecture/` | 200 | `HTTP_CHECKED` |
| 2 | `docker-official-get-started` | `https://docs.docker.com/get-started/` | 200 | `HTTP_CHECKED` |
| 3 | `exercism-coding-practice` | `https://exercism.org/` | 200 | `HTTP_CHECKED` |
| 4 | `express-official-guide` | `https://expressjs.com/en/starter/installing.html` | 200 | `HTTP_CHECKED` |
| 5 | `figma-official-learn-design` | `https://help.figma.com/hc/en-us/categories/360002051613` | 200 | `HTTP_CHECKED` |
| 6 | `freecodecamp-curriculum` | `https://www.freecodecamp.org/learn/` | 200 | `HTTP_CHECKED` |
| 7 | `git-official-book` | `https://git-scm.com/book/en/v2` | 200 | `HTTP_CHECKED` |
| 8 | `github-actions-cicd-docs` | `https://docs.github.com/en/actions` | 200 | `HTTP_CHECKED` |
| 9 | `kaggle-learn-microcourses` | `https://www.kaggle.com/learn` | **200** | `HTTP_CHECKED` |
| 10 | `khan-academy-statistics-probability` | `https://www.khanacademy.org/math/statistics-probability` | 200 | `HTTP_CHECKED` |
| 11 | `linux-journey-fundamentals` | `https://linuxjourney.com/` | 200 | `HTTP_CHECKED` |
| 12 | `mdn-html-css-web-docs` | `https://developer.mozilla.org/en-US/docs/Learn` | 200 | `HTTP_CHECKED` |
| 13 | `nodejs-official-learn` | `https://nodejs.org/en/learn/getting-started/introduction-to-nodejs` | 200 | `HTTP_CHECKED` |
| 14 | `owasp-top-ten-security` | `https://owasp.org/www-project-top-ten/` | 200 | `HTTP_CHECKED` |
| 15 | `portswigger-web-security-academy` | `https://portswigger.net/web-security` | 200 | `HTTP_CHECKED` |
| 16 | `prisma-mysql-docs` | `https://www.prisma.io/docs` | 200 | `HTTP_CHECKED` |
| 17 | `product-school-metrics-guides` | `https://amplitude.com/blog` | 200 | `HTTP_CHECKED` |
| 18 | `python-official-tutorial` | `https://docs.python.org/3/tutorial/` | 200 | `HTTP_CHECKED` |
| 19 | `pytorch-official-tutorials` | `https://pytorch.org/tutorials/` | 200 | `HTTP_CHECKED` |
| 20 | `react-official-learn` | `https://react.dev/learn` | 200 | `HTTP_CHECKED` |
| 21 | `scikit-learn-user-guide` | `https://scikit-learn.org/stable/user_guide.html` | 200 | `HTTP_CHECKED` |
| 22 | `sqlbolt-interactive-sql` | `https://sqlbolt.com/` | 200 | `HTTP_CHECKED` |
| 23 | `typescript-handbook-official` | `https://www.typescriptlang.org/docs/handbook/intro.html` | 200 | `HTTP_CHECKED` |
| 24 | `w3c-wai-accessibility-fundamentals` | `https://www.w3.org/WAI/fundamentals/` | 200 | `HTTP_CHECKED` |

**Summary:** `total: 24`, `httpChecked: 24`, `inconclusive: 0`, `unavailable: 0`, `formatInvalid: 0`.

---

## 3. Broken Resource Resolution (`kaggle-learn-microcourses`)

- **Root Cause:** Direct probing showed `https://www.kaggle.com/learn` returns `HTTP 404` to `HEAD` requests (Kaggle's SPA edge router does not register a `HEAD` handler for `/learn`), but returns **`HTTP 200 OK`** to standard `GET` requests.
- **Resolution:** Preserved the exact official Kaggle Learn URL (`https://www.kaggle.com/learn`) and existing database record intact; updated `backend/scripts/verifyResources.ts` so `HEAD 404` falls back once to a ranged `GET` confirmation before flagging a link unavailable. Re-running `npm run verify:resources` confirmed **24/24 HTTP 200**.

---

## 4. Browser Testing Results

- **Attempted:** Started local backend (`:5000`) and Vite frontend (`:8081`) and invoked the Chrome DevTools browser verification agent.
- **Result:** **Blocked / Not Executed** — Chrome DevTools connection failed with:
  `ENOENT: no such file or directory, open 'C:\Users\Gideon\AppData\Local\Google\Chrome\User Data\DevToolsActivePort'` (Chrome remote debugging is not enabled on this workstation).
- **Honest Disclosure:** No live visual browser rendering, screenshot inspection, or interactive DOM/keyboard testing was executed. All visual and browser-interaction checks remain required manually (see Section 11).

---

## 5. Desktop / Tablet / Mobile Results

| Viewport | Automated Browser Check | Status |
|---|---|---|
| Desktop (`1440x900`) | Not executed (Chrome remote debugging unavailable) | **Manual QA Required** |
| Tablet (`820x1180`) | Not executed (Chrome remote debugging unavailable) | **Manual QA Required** |
| Mobile (`390x844`) | Not executed (Chrome remote debugging unavailable) | **Manual QA Required** |

*(Static code verification confirmed responsive Tailwind breakpoints `lg:` / `sm:` / `md:`, mobile `Sheet` drawer with Notification Bell, and `ResponsiveContainer` wrapping charts on `/progress`.)*

---

## 6. Security Verification Table

| Security Control | Verification Method | Result | Notes |
|---|---|---|---|
| Production Env Guards | Spawned `NODE_ENV=production` with missing `FRONTEND_ORIGIN`, `*` origin, and short `SESSION_SECRET` | **PASS** | All 3 failed fast with exit code `1` and clear error messages. |
| Production CORS Enforcement | Sent `Origin: http://localhost:4173` and `Origin: https://untrusted.example.com` under `NODE_ENV=production` | **PASS** | Tightened `backend/src/index.ts` to always pass `origin: configuredOrigins` array so untrusted origins receive no `Access-Control-Allow-Origin` header. |
| Session Cookies (`HttpOnly`, `Secure`, `SameSite`) | `GET /api/auth/csrf` under `NODE_ENV=production` with `TRUST_PROXY=true` and `X-Forwarded-Proto: https` | **PASS** | `Set-Cookie: routly.sid=...; HttpOnly; Secure; SameSite=Lax`. |
| Session Expiration & Invalidation | `POST /api/auth/logout` followed by `GET /api/auth/me` | **PASS** | Session destroyed in MySQL; `/api/auth/me` returns `401`. |
| CSRF Protection | Authenticated `PATCH /api/auth/profile` and `POST /api/chat` without `X-CSRF-Token` | **PASS** | Both rejected with `403 Invalid or missing CSRF token.` |
| Auth & Cross-User Isolation | Student B attempting `GET /api/roadmaps/:id`, `GET /api/chat/sessions/:id`, `DELETE /api/study-planner/commitments/:id` | **PASS** | All 3 rejected with `403`. |
| Zod Validation & Rate Limiting | Malformed registration (`400`) + verified `authLimiter` (`10/15m`) and `chatRateLimiter` (`20/15m`) | **PASS** | Strict schemas & IP rate limits active. |
| Security Headers | Inspected response headers in prod rehearsal | **PASS** | `x-powered-by` removed; Helmet `x-content-type-options: nosniff` and `X-Request-Id` present. |
| Frontend Secret Leakage Scan | Scanned all `.js`, `.html`, `.css` files in `frontend/dist/` for `GROQ_API_KEY`, `SESSION_SECRET`, `DATABASE_URL`, `gsk_`, `passwordHash`, `mysql://` | **PASS** | `0` matches found (`[]`). |
| Log Hygiene | Inspected production rehearsal stdout/stderr logs | **PASS** | Structured JSON logs contain zero passwords, API keys, or DB URLs. |

---

## 7. Database Backup and Restore Rehearsal Results

Executed against live MySQL (`127.0.0.1:3306`) using an **isolated temporary database** (`CareerPath_ai_restore_test`) without touching `CareerPath_ai`:

1. **Backup Created:** `mysqldump --single-transaction --routines --triggers --hex-blob --default-character-set=utf8mb4 CareerPath_ai` succeeded (**69,847 bytes**, valid `-- Dump completed` footer; password passed via `MYSQL_PWD` and never logged).
2. **Isolated Restore:** Created `CareerPath_ai_restore_test` and restored dump cleanly (`exit code 0`).
3. **Schema & Data Verification:**
   - Total tables: **21** in `CareerPath_ai` == **21** in `CareerPath_ai_restore_test`.
   - `_prisma_migrations`: `7 == 7`
   - `career_paths`: `12 == 12`
   - `learning_resources`: `24 == 24`
   - `users`: `1 == 1`
4. **Application Connectivity:** Started compiled Routly backend (`:5074`) connected to `CareerPath_ai_restore_test` -> `GET /ready` returned `200 { status: "ready", database: "connected" }`, `GET /api/careers` returned `12` careers, `GET /api/resources` returned `24` resources.
5. **Cleanup:** Dropped ONLY `CareerPath_ai_restore_test`; `CareerPath_ai` untouched.

---

## 8. Production-Like Deployment Rehearsal Results

Ran built `backend/dist/index.js` under `NODE_ENV=production` (`:5075`) alongside built `frontend/dist/` via `vite preview` (`:4173`):

- Frontend production bundle served cleanly (`<div id="root">`, hashed `/assets/index-*.js`, no dev scripts): **PASS**
- `GET /health` (`200`) and `GET /ready` (`200`, `database: "connected"`): **PASS**
- Strict production CORS allowlist (`allowedOrigin=true`, `blockedUntrusted=true`): **PASS**
- Production session cookies (`HttpOnly=true`, `Secure=true`, `SameSite=Lax=true`): **PASS**
- Security headers (`x-powered-by` absent, Helmet active, `X-Request-Id` present): **PASS**
- Restart persistence & Groq fallback (verified in E2E suite): **PASS**
- Graceful shutdown (`SIGTERM`): **Platform Caveat** — On Windows, `child.kill("SIGTERM")` uses `TerminateProcess` which bypasses POSIX signal handlers; `SIGINT`/`SIGTERM` handler with 10s timeout is verified in `backend/src/index.ts#L168-L198` and should be confirmed once on Linux/container staging.

---

## 9. Regression Test Results (Exact Pass / Fail Counts)

| Check / Suite | Passed | Failed | Exit Code |
|---|---:|---:|---:|
| Backend TypeScript Build (`cd backend && npm run build`) | **1** | **0** | `0` |
| Backend Unit Tests (`node --test dist/**/*.test.js`) | **10** | **0** | `0` |
| Frontend TypeScript Check (`cd frontend && npm run typecheck`) | **1** | **0** | `0` |
| Frontend ESLint (`cd frontend && npm run lint`) | **1** | **0** | `0` *(7 shadcn `react-refresh` warnings)* |
| Frontend Production Build (`cd frontend && npm run build`) | **1** | **0** | `0` *(0 chunk warnings)* |
| Resource Link Verification (`npm run verify:resources`) | **24** | **0** | `0` |
| Live MySQL E2E, Auth, CSRF, Isolation, Restart & Resilience Suite | **19** | **0** | `0` *(2 temp test accounts deleted)* |
| Isolated DB Backup & Restore Rehearsal | **5** | **0** | `0` |
| Production Env Security Guards + Dist Secret Scan | **4** | **0** | `0` |
| Production-Like Rehearsal (`NODE_ENV=production`) | **5** | **1*** | `0` *(*Windows `SIGTERM` limitation)* |

---

## 10. Remaining Risks

1. **Unverified Visual Browser Rendering (Medium):** Because Chrome DevTools remote debugging was unavailable, visual regressions (spacing, overflow, contrast on `Profile.tsx`, mobile Recharts rendering, dialog viewport clipping) have not yet been visually confirmed in a real browser.
2. **Production TLS & Reverse-Proxy Cookie Behavior (Low–Medium):** `Secure` cookie delivery was verified via `X-Forwarded-Proto: https` locally, not over real production TLS certificates/domains.
3. **Linux Graceful Shutdown Signal Delivery (Low):** Needs one quick `kill -TERM <pid>` confirmation on the target Linux/container host.
4. **Legacy Unlinked Files (Low):** Unused `frontend/src/lib/groq.ts`, `frontend/src/App.css`, `frontend/public/schedule-optimizer.html`, and root `public/` remain harmlessly in the repository.

---

## 11. Manual Checks Required Before Production Cutover

1. **Desktop (`1440px`), Tablet (`820px`), and Mobile (`390px`) Visual QA in Chrome/Edge:**
   - Inspect all 16 pages (`/`, `/register`, `/login`, `/dashboard`, `/assessment`, `/assessment/results`, `/careers`, `/skill-gap`, `/roadmap`, `/study-planner`, `/ai-tutor`, `/career-consultation`, `/resources`, `/notifications`, `/progress`, `/profile`).
   - Confirm zero horizontal overflow, clean mobile `Sheet` drawer & Notification Bell, readable contrast (especially on `/profile`), and responsive Recharts BarChart on `/progress`.
   - Confirm keyboard Tab navigation, focus rings, form validation messages, and dialog/dropdown Escape-to-close behavior.
2. **Staging Host Confirmation:**
   - Verify HTTPS cookie persistence across browser refresh on the real staging domain.
   - Verify `SIGTERM` logs `shutdown_initiated` and exits `0` on the Linux/container host.

---

## 12. Production Deployment Prerequisites

- Provision production MySQL 8+ (`utf8mb4`) with automated daily backups and least-privilege DB user.
- Configure HTTPS / TLS termination and reverse proxy forwarding `X-Forwarded-Proto: https`.
- Set all required backend env vars (`NODE_ENV=production`, `PORT`, `DATABASE_URL`, 64-char `SESSION_SECRET`, exact `FRONTEND_ORIGIN`, `GROQ_API_KEY`, `GROQ_MODEL=openai/gpt-oss-120b`).
- Run `npx prisma migrate deploy` and `npm run prisma:seed` on production MySQL.
- Serve `frontend/dist/` with SPA fallback (`try_files $uri /index.html;`).
- Configure uptime/readiness monitors against `GET /health` and `GET /ready`.

---

## Final Release Approval Decision

### **CONDITIONAL GO**

**Evidence & Rationale:**
- **Zero critical or high-severity defects remain:** All **24/24** learning resources return HTTP 200 over HTTPS, **10/10** backend unit tests pass, **19/19** live MySQL E2E/auth/CSRF/cross-user/restart/Groq-outage/DB-outage tests pass, **0** TypeScript/ESLint/build errors exist, **0** secrets leak into `frontend/dist/`, production CORS and env guards are verified, and the isolated MySQL backup & restore rehearsal passed with 100% schema and row-count parity.
- **Conditions required before production cutover:** Complete the short manual browser visual/responsive QA pass (Section 11.1 — unavailable via automation due to disabled Chrome remote debugging) and confirm real HTTPS cookies + Linux `SIGTERM` shutdown on the staging environment (Section 11.2).

No production deployment has been executed. Awaiting your approval before deployment.
