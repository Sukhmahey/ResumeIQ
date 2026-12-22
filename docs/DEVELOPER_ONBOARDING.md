# ResumeIQ Developer Onboarding

This guide is the fastest path for understanding, running, and contributing to the profile-only ResumeIQ application.

## 1) What ResumeIQ does

ResumeIQ lets users sign in and maintain a structured professional profile containing:

- Personal and contact information
- Work experience
- Education
- Skills
- Projects
- Certifications

## 2) Tech stack

- Next.js 16 App Router
- React 19
- TypeScript
- Tailwind CSS 4
- PostgreSQL via Prisma
- NextAuth v5 with Google, GitHub, and guest credentials
- Zustand
- Zod and React Hook Form

## 3) Project map

- `app/(auth)/login/page.tsx` - sign-in UI
- `app/(dashboard)/profile/page.tsx` - profile form
- `app/(dashboard)/profile/_components/` - profile step components
- `app/api/profile/route.ts` - profile read/write API
- `lib/auth.ts` and `lib/auth.config.ts` - authentication
- `lib/validations/profile.ts` - profile validation
- `store/profileStore.ts` - profile client state
- `types/profile.ts` - profile types
- `prisma/schema.prisma` - database model

## 4) Environment setup

1. Install Node.js 20+ and npm.
2. Create `.env.local`:

```bash
cp .env.example .env.local
```

3. Fill in the required environment values.
4. Install dependencies:

```bash
npm install
```

5. Generate Prisma Client and apply migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

6. Start the app and the local Ollama model:

```bash
npm run host
```

Open http://localhost:3000. `npm run host` starts Ollama, loads `qwen3:4b` unless `QWEN_MODEL` is set, and then starts the Next.js development server. Install [Ollama](https://ollama.com) first. Use `npm run dev` if you only need the Next.js server.

## 5) Environment variables

Required:

- `DATABASE_URL`
- `DIRECT_URL`
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `AUTH_GITHUB_ID`
- `AUTH_GITHUB_SECRET`

## 6) Common commands

- `npm run host` - start Ollama, load the local Qwen model, and start development mode
- `npm run dev` - start development mode only
- `npm run lint` - run ESLint
- `npm run build` - create a production build
- `npm run start` - start the production build
- `npx prisma studio` - inspect database records
- `npx prisma migrate dev --name <change_name>` - add a local migration

## 7) Profile data model

- `User`, `Account`, and `Session` support authentication.
- `Profile` stores personal information and has a one-to-one relationship with `User`.
- `WorkExperience`, `Education`, `Project`, and `Certification` belong to a profile.

## 8) Profile request flow

1. The profile page loads data from `/api/profile`.
2. React Hook Form manages the current profile values and Zod validates the form.
3. The page posts validated data to `/api/profile`.
4. Prisma updates the profile and replaces its child records.
5. The response updates the profile store and UI.

## 9) Debugging tips

If the app fails to start:

- Confirm Node.js 20+ is installed.
- Confirm `.env.local` exists and contains all required values.
- Run `npx prisma generate`.
- Run `npx prisma migrate deploy`.
- Run `npm run lint`.

If profile loading or saving fails:

- Confirm the user is authenticated.
- Check the browser response for `/api/profile`.
- Confirm the database is reachable.
- Confirm the Prisma schema and migrations match.

## 10) Conventions

- Keep API shapes stable for profile consumers.
- Validate profile writes with Zod.
- Prefer small, focused changes.
- Run lint before opening a pull request.

## 11) PR checklist

1. `npm run lint` passes.
2. Profile create and update flows work in a manual smoke test.
3. Include a Prisma migration for schema changes.
4. No secrets are committed.
5. Update documentation when behavior changes.

## Quick start

```bash
cp .env.example .env.local
npm install
npx prisma generate
npx prisma migrate deploy
npm run host
```

For an automated setup check:

```bash
bash scripts/new-developer-check.sh
```
