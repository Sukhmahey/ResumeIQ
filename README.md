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
npm run host
```

Open http://localhost:3000.

`npm run host` starts the local Ollama model (`qwen3:4b` by default) and the Next.js development server together. Install [Ollama](https://ollama.com) first.

## Scripts

- `npm run host` - Start Ollama, load the local Qwen model, and start the development server
- `npm run dev` - Start the development server only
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

Optional for job description analysis:

- `QWEN_API_BASE_URL` - OpenAI-compatible Qwen API base URL. For local Ollama, use `http://localhost:11434/v1`; the app uses Ollama's native API with thinking disabled on port `11434`.
- `QWEN_API_KEY` - API key for the configured endpoint, if required
- `QWEN_MODEL` - Model identifier; defaults to `qwen3:4b` on Ollama port `11434`, otherwise `Qwen/Qwen3-4B-Instruct-2507`

Optional for the paid summary rewrite (Groq). Skills are reordered locally, and experience bullets use the local Qwen endpoint above. There is no second Groq model.

- `GROQ_API_KEY` - Groq API key used only by summary generation
- `GROQ_API_BASE_URL` - Optional OpenAI-compatible base URL; defaults to `https://api.groq.com/openai/v1`
- `GROQ_MODEL` - Optional summary model; defaults to `openai/gpt-oss-120b`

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
