# ResumeIQ

ResumeIQ is a Next.js application for creating and maintaining a structured professional profile.

## Start here

1. Read [docs/DEVELOPER_ONBOARDING.md](docs/DEVELOPER_ONBOARDING.md)
2. Read [docs/RESUMEIQ.md](docs/RESUMEIQ.md)
3. Run the onboarding check:

```bash
bash scripts/new-developer-check.sh
```

## Quick local setup

```bash
cp .env.example .env.local
npm install
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Open http://localhost:3000.

## Scripts

- `npm run dev` - Start the development server
- `npm run lint` - Run ESLint
- `npm run build` - Build the production app
- `npm run start` - Start the production server

## Environment variables

Required:

- `DATABASE_URL`
- `DIRECT_URL`
- `AUTH_SECRET`
- `AUTH_GOOGLE_ID`
- `AUTH_GOOGLE_SECRET`
- `AUTH_GITHUB_ID`
- `AUTH_GITHUB_SECRET`

## Main profile files

- Profile UI: `app/(dashboard)/profile/page.tsx`
- Profile API: `app/api/profile/route.ts`
- Profile validation: `lib/validations/profile.ts`
- Profile state: `store/profileStore.ts`
- Database schema: `prisma/schema.prisma`

## Contributing checklist

1. Keep changes focused and small.
2. Run `npm run lint` before opening a PR.
3. Add a migration when the Prisma schema changes.
4. Update documentation when behavior changes.
