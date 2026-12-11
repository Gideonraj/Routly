# Routly — MySQL Database Backup, Recovery & Migration Guide

This guide documents safe operational procedures for backing up, verifying, restoring, and migrating Routly's MySQL database (`CareerPath_ai`).

> **Important:** Never hardcode or commit database passwords. Always supply credentials via environment variables (`DATABASE_URL`) or interactive password prompts (`-p`).

---

## 1. Backing Up the MySQL Database

### Option A — Local XAMPP on Windows (PowerShell)

```powershell
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupDir = ".\backups"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

# Prompts securely for the MySQL password without exposing it in shell history
& "C:\xampp\mysql\bin\mysqldump.exe" `
  --host=127.0.0.1 `
  --port=3306 `
  --user=YOUR_DB_USER `
  -p `
  --single-transaction `
  --routines `
  --triggers `
  --hex-blob `
  --default-character-set=utf8mb4 `
  CareerPath_ai > "$backupDir\CareerPath_ai_$timestamp.sql"
```

### Option B — Linux / Production Server (Bash)

```bash
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
mkdir -p ./backups

mysqldump \
  --host="${DB_HOST:-127.0.0.1}" \
  --port="${DB_PORT:-3306}" \
  --user="${DB_USER}" \
  -p \
  --single-transaction \
  --routines \
  --triggers \
  --hex-blob \
  --default-character-set=utf8mb4 \
  CareerPath_ai | gzip > "./backups/CareerPath_ai_${TIMESTAMP}.sql.gz"
```

> **Note:** `--single-transaction` produces a consistent InnoDB snapshot without locking tables for reads.

---

## 2. Verifying a Backup

Never assume a backup is usable without verifying it:

1. **Check non-zero size & valid footer:**
   - PowerShell:
     ```powershell
     Get-Item .\backups\CareerPath_ai_*.sql | Select-Object Name, Length, LastWriteTime
     Get-Content .\backups\CareerPath_ai_YYYYMMDD_HHMMSS.sql -Tail 5
     ```
     Confirm the file ends with `-- Dump completed on ...`.
   - Linux (gzipped):
     ```bash
     gzip -t ./backups/CareerPath_ai_YYYYMMDD_HHMMSS.sql.gz && echo "Gzip archive OK"
     zcat ./backups/CareerPath_ai_YYYYMMDD_HHMMSS.sql.gz | tail -n 5
     ```
2. **Verify table coverage:**
   Confirm all core tables (`users`, `student_profiles`, `career_preferences`, `assessment_attempts`, `assessment_responses`, `career_paths`, `career_recommendations`, `roadmaps`, `roadmap_milestones`, `study_schedules`, `study_tasks`, `study_schedule_preferences`, `study_commitments`, `skill_gap_snapshots`, `chat_sessions`, `chat_messages`, `learning_resources`, `student_notifications`, `notification_preferences`, `_prisma_migrations`) appear in the dump.
3. **Periodic restore drill (recommended):**
   Restore into a **separate temporary staging database** (never overwrite production!) and verify row counts match.

---

## 3. Restoring a Backup

> **CAUTION:** Restoring into a live database overwrites existing tables and data. Always take a fresh pre-restore snapshot first and put the backend in maintenance mode (stop application traffic).

### Restore on Windows (XAMPP)

```powershell
# 1. Stop the Routly backend service first
# 2. Restore from SQL dump (prompts for password)
cmd /c '"C:\xampp\mysql\bin\mysql.exe" --host=127.0.0.1 --port=3306 --user=YOUR_DB_USER -p CareerPath_ai < .\backups\CareerPath_ai_YYYYMMDD_HHMMSS.sql'
```

### Restore on Linux / Production

```bash
# 1. Stop the Routly backend service first
# 2. Restore from compressed dump
gunzip < ./backups/CareerPath_ai_YYYYMMDD_HHMMSS.sql.gz | \
  mysql --host="${DB_HOST:-127.0.0.1}" --port="${DB_PORT:-3306}" --user="${DB_USER}" -p CareerPath_ai
```

After restoring:
1. Run `npx prisma migrate status` inside `backend/` to verify schema and `_prisma_migrations` alignment.
2. Start the backend and confirm `GET /ready` returns `200 { "status": "ready", "database": "connected" }`.

---

## 4. Inspecting & Applying Prisma Migrations Safely

### Inspect Migration Status

```bash
cd backend
npx prisma migrate status
```

Expected healthy output:
- Lists all migrations in `backend/prisma/migrations/`
- Reports `Database schema is up to date!`

### Apply Pending Migrations in Production

1. **Back up the database first** (Section 1).
2. **Review every pending `migration.sql` file** in `backend/prisma/migrations/` to confirm there are no unintended `DROP TABLE`, `DROP COLUMN`, or `TRUNCATE` statements (note: `user_sessions` is managed by `express-mysql-session` and must never be dropped).
3. **Deploy migrations non-destructively:**
   ```bash
   cd backend
   npx prisma migrate deploy
   ```
4. **Re-verify:**
   ```bash
   npx prisma migrate status
   ```

> **FORBIDDEN in staging/production:** Never run `prisma migrate reset`, `prisma db push --force-reset`, or delete rows in `_prisma_migrations`.

---

## 5. What to Do If a Migration Fails

If `npx prisma migrate deploy` fails mid-way:

1. **Do NOT run `prisma migrate reset`.**
2. **Inspect the failure:**
   ```bash
   cd backend
   npx prisma migrate status
   ```
   Prisma marks the failed migration in `_prisma_migrations` and blocks further migrations until resolved.
3. **Check which statements executed in MySQL:**
   Inspect the database tables/columns against the failed `migration.sql`.
4. **Choose the appropriate recovery path:**
   - **Option 1 (Clean rollback to pre-migration backup):** Stop the backend, restore the pre-migration backup taken in Section 1, fix the migration SQL in a new commit, and re-run `npx prisma migrate deploy`.
   - **Option 2 (Forward fix after manual completion):** If you manually completed the remaining DDL safely in MySQL, mark the migration applied:
     ```bash
     npx prisma migrate resolve --applied "<migration_folder_name>"
     ```
   - **Option 3 (Rolled-back partial migration):** If MySQL rolled back all statements (or you manually reverted the partial change), mark the failed attempt rolled back so it can be re-applied after fixing:
     ```bash
     npx prisma migrate resolve --rolled-back "<migration_folder_name>"
     ```
5. Verify with `npx prisma migrate status` and `GET /ready`.
