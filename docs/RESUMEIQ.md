# ResumeIQ — Product & technical documentation

## Overview

**ResumeIQ** is a full‑stack web application that helps job seekers **tailor their resume to a specific job description** and understand how well they match ATS (Applicant Tracking System) expectations. Users maintain a structured **profile** (experience, education, skills, projects, certifications). They paste a **job posting** (or open one from **Job Search**), run **analysis**, and get a **proposed resume**, **scores**, **keyword coverage**, **gap analysis**, **suggestions**, and **PDF exports**—including optional **cover letters** and **application history** for re‑downloading the exact package later.

The product targets a clear loop: **profile → analyze against JD → edit → export → track applications**.

---

## Key features

- **Structured profile** — Contact info, summary, skills, work experience (bullets), education, projects, and certifications stored in the database and used as the single source of truth for tailoring (education is always fully reflected on the proposed resume).
- **Resume Analyzer** — Paste a job description (or bring one from Job Search with title/company/apply link). **Tech vs non‑tech** job mode (persisted in the browser) changes prompts and resume sections (e.g. projects/GitHub for tech; broader experience rules for non‑tech).
- **Multi‑step AI pipeline** — Job‑description parsing, multi‑sector tailoring plan, resume construction, scoring, and optional summary expansion; models run with **Groq** first, **Google Gemini** as fallback if Groq errors.
- **ATS‑style scoring** — Overall score plus breakdown (keyword match, experience relevance, skills alignment, education fit), matched/missing keywords, knockout criteria, ATS red flags, and actionable suggestions.
- **Transparency** — Tailoring / reframing notes where applicable (e.g. title changes, suppressed bullets) so users see what changed versus the raw profile.
- **PDF export** — Client‑side resume PDF (jsPDF) with sensible filenames; optional **cover letter** PDF and **merged resume + cover letter** PDF.
- **Job Search** — Aggregated job listings (external APIs such as **JSearch** and **Adzuna**), filters, caching in Postgres, saved jobs, and **open in Analyzer** with pre‑filled JD/metadata.
- **Application history** — After downloading a resume (or merged PDF), entries are saved in **localStorage** with JD snapshot, proposed resume, and options; **search, date range, and sort** filters; re‑download and PDF preview for interviews.
- **Authentication** — **NextAuth** with **Google**, **GitHub**, **email/password (credentials)**, and a **Guest** mode with a demo profile for trying the product without signing up.
- **Persistence** — **PostgreSQL** via **Prisma** for users, profiles, analyses, saved jobs, and job‑search cache; client preferences (e.g. tech/non‑tech) and history use **localStorage** where noted.

---

## Tech stack

### Web app (frontend & full‑stack framework)

- **Next.js** (App Router) — `16.x`
- **React** — `19.x`
- **TypeScript**
- **Tailwind CSS** — `4.x` (PostCSS)
- **Zustand** — client state (analysis flow, profile store with persistence)
- **React Hook Form** + **Zod** — forms and validation
- **jsPDF** — resume / cover letter PDF generation in the browser

### Backend (API & server logic)

- **Next.js Route Handlers** — `app/api/*` (analyze, cover letter, profile, jobs, auth, etc.)
- **NextAuth** (`next-auth` v5 beta) — JWT sessions, Prisma adapter
- **Prisma** — ORM and migrations (`6.x`)
- **PostgreSQL** — primary database (e.g. Neon or any Postgres; `DATABASE_URL` / `DIRECT_URL`)

### AI & integrations

- **Groq** (`groq-sdk`) — primary LLM calls (e.g. `meta-llama/llama-4-scout-17b-16e-instruct`), JSON and text completions; retries on rate limits with backoff.
- **Google Generative AI** (`@google/generative-ai`) — **fallback** when Groq fails; configurable model via `GEMINI_MODEL` (default e.g. `gemini-2.0-flash`).
- **Job search** — External job APIs (e.g. **JSearch**, **Adzuna**) merged and cached server‑side (`JobSearchCache`).

### Data & auth models (high level)

- **User**, **Account**, **Session** (NextAuth)
- **Profile** + **WorkExperience**, **Education**, **Project**, **Certification**
- **Analysis** — stores JD, overall score, full result JSON, optional job metadata
- **SavedJob** — user‑saved listings with notes/status
- **JobSearchCache** — keyed cache for search results

### Tooling & quality

- **ESLint** (`eslint-config-next`)
- **TypeScript** — `5.x`
- **Prisma CLI** — generate client, migrations
- **npm** — package manager (see `package.json` scripts: `dev`, `build`, `start`, `lint`)

### Platforms

- **Web** — modern browsers; responsive layout with mobile navigation for dashboard routes.

---

## Explanation summary

ResumeIQ is a **Next.js monolith**: the UI and API live in one repo. **PostgreSQL** holds users, rich profiles, analysis runs, saved jobs, and job‑search cache. **NextAuth** handles login (OAuth providers, credentials, guest). The **analyzer** calls **Groq** for a chain of LLM steps (JD understanding → tailoring plan → resume text → scoring); if Groq errors, the same prompts run on **Gemini**. Tailored content is merged with **profile rules** (e.g. all education rows always included). **jsPDF** builds downloadable PDFs on the client. **Job Search** pulls third‑party listings, dedupes/sorts, caches results in the DB, and can deep‑link into the analyzer. **Application history** is intentionally **browser‑local** so users can re‑export past applications without extra server storage.

---

## Environment variables (reference)

Typical variables include (exact names may vary by deployment):

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Postgres connection string |
| `DIRECT_URL` | Optional direct connection for Prisma migrations |
| `AUTH_SECRET` / NextAuth secrets | Session encryption |
| OAuth client IDs/secrets | Google, GitHub |
| `GROQ_API_KEY` | Groq API |
| `GEMINI_API_KEY` | Google AI (fallback) |
| `GEMINI_MODEL` | Optional override for Gemini model id |
| Job API keys | As required by `lib/jobSearch` / job routes |

Do **not** commit real keys; use `.env.local` locally and your host’s secret store in production.

---

## Main routes (user‑facing)

| Area | Path | Description |
|------|------|-------------|
| Auth | `/login`, `/register` | Sign in / sign up |
| Profile | `/profile` | Edit profile data |
| Analyzer | `/analyzer` | Paste JD, analyze, edit proposed resume, export PDFs |
| Job Search | `/job-search` | Search jobs, save, open in analyzer |
| History | `/history` | Local application history, filters, re‑download |
| Editor / Export | `/editor`, `/export` | Additional tooling pages if enabled in build |

---

*This document reflects the codebase as of the last update. For dependency versions, always check `package.json` and `prisma/schema.prisma`.*
