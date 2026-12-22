# ResumeIQ — Product & technical documentation

## Overview

ResumeIQ is a Next.js profile-management application. Users sign in and maintain structured professional information for use in future resume workflows.

The profile is organized into:

- Personal and contact information
- Work experience
- Education
- Skills
- Projects
- Certifications

## Key features

- **Authentication** — NextAuth supports Google, GitHub, and guest sign-in.
- **Structured profile** — Profile data is stored in PostgreSQL and grouped into editable profile steps.
- **Work experience** — Records include role, company, location, dates, current-role status, and bullet points.
- **Education** — Records include institution, degree, field, dates, graduation year, GPA, and location.
- **Projects** — Records include name, description, bullets, technologies, and URL.
- **Certifications** — Records include name, issuer, and year.
- **Persistence** — Prisma provides relational storage and migrations.

## Tech stack

### Frontend and framework

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- Zustand for profile state
- React Hook Form and Zod for form handling and validation

### Backend

- Next.js Route Handlers
- NextAuth v5 beta
- Prisma 6
- PostgreSQL

## Data model

- `User` — authentication identity
- `Account` and `Session` — NextAuth records
- `Profile` — user profile, with a one-to-one `User` relationship
- `WorkExperience` — work-history records
- `Education` — education records
- `Project` — project records
- `Certification` — certification records

## Profile flow

1. An authenticated user opens `/profile`.
2. The profile page requests `/api/profile`.
3. The page displays the profile as six editable steps.
4. Zod validates the form before submission.
5. `/api/profile` reads or updates the profile in PostgreSQL.
6. Prisma replaces profile child records when the profile is saved.

## Main routes

| Area    | Path       | Description                                  |
| ------- | ---------- | -------------------------------------------- |
| Auth    | `/login`   | Sign in with Google, GitHub, or guest mode   |
| Profile | `/profile` | Create or edit the user's structured profile |

## Environment variables

| Variable             | Purpose                                     |
| -------------------- | ------------------------------------------- |
| `DATABASE_URL`       | PostgreSQL connection string                |
| `DIRECT_URL`         | Direct PostgreSQL connection for migrations |
| `AUTH_SECRET`        | NextAuth session encryption                 |
| `AUTH_GOOGLE_ID`     | Google OAuth client ID                      |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret                  |
| `AUTH_GITHUB_ID`     | GitHub OAuth client ID                      |
| `AUTH_GITHUB_SECRET` | GitHub OAuth client secret                  |
| `QWEN_API_BASE_URL`  | Local Qwen/Ollama endpoint                  |
| `QWEN_MODEL`         | Local Qwen model; defaults to `qwen3:4b`    |

Do not commit real secrets. Use `.env.local` for local development.

Start the app and local Ollama model with `npm run host`.

## Development entry points

- `app/(dashboard)/profile/page.tsx`
- `app/(dashboard)/profile/_components/`
- `app/api/profile/route.ts`
- `lib/validations/profile.ts`
- `store/profileStore.ts`
- `prisma/schema.prisma`
