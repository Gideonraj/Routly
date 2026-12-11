# Routly (CareerPath AI)

AI-powered career guidance, skill gap analysis, personalized learning roadmaps, and smart study planning for students.

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix UI), TanStack React Query, React Router
- **Backend:** Node.js, Express 4, TypeScript, Zod, Express Session (`express-mysql-session`), Groq AI API
- **Database:** MySQL + Prisma 6 ORM

## Project Structure

```text
.
├── backend/    # Express + TypeScript API, Prisma schema & migrations
├── frontend/   # React + Vite + TypeScript web app
├── docs/       # Deployment & database backup/recovery guides
└── public/     # Shared static assets
```

## Getting Started

### Prerequisites

- Node.js 20+
- MySQL 8+

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment variables

Copy the example env files and fill in your values:

- `backend/.env.example` → `backend/.env`
- `frontend/.env.example` → `frontend/.env`

### 3. Set up the database

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

### 4. Run in development

In two terminals from the project root:

```bash
npm run dev:backend
npm run dev:frontend
```

- Backend API: `http://localhost:5000`
- Frontend App: `http://localhost:8080`

## Production Build

```bash
npm run build:backend
npm run build:frontend
```

For production deployment and MySQL backup procedures, see:
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [Database Backup & Recovery](docs/DATABASE_BACKUP_AND_RECOVERY.md)
