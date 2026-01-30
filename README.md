## Resume AI (Next.js + Tailwind + i18n + AI Search)

Personal resume website built with:
- Next.js (App Router) + TypeScript
- Tailwind CSS v4 (CSS-first)
- `next-intl` for English/Arabic (RTL support)
- Light/Dark theme toggle (`next-themes`)
- “Ask my resume” AI widget: grounded answers from resume JSON + pinned GitHub READMEs
- OpenAI primary with Mistral fallback
- GitHub data cached in Vercel KV (Upstash-backed)

## Local development

Install and run:

```bash
cd resume-ai
npm install
npm run dev
```

Open:
- `http://localhost:3000/en`
- `http://localhost:3000/ar`

Resume content lives in:
- `src/data/resume.en.json`
- `src/data/resume.ar.json`

## Environment variables

Create `resume-ai/.env.local` (it is ignored by git) with:

```bash
OPENAI_API_KEY=...
MISTRAL_API_KEY=...
GITHUB_TOKEN=...
```

For Vercel KV / Upstash Redis (set in Vercel env vars):

```bash
KV_REST_API_URL=...
KV_REST_API_TOKEN=...
```

## AI search (high level)

The `/api/ask` endpoint:
- Builds searchable snippets from resume JSON + GitHub pinned repo READMEs
- Retrieves top matching snippets (with resume weighted higher than GitHub)
- Sends only those snippets to the model with strict “use sources only” instructions
- Returns `answer` + `sources` (the UI displays both)

## Deployment (Vercel)

1) Push this repo to GitHub (secrets are not committed; `.env.local` is ignored by `.gitignore`).
2) Import the repo in Vercel.
3) Add environment variables in Vercel project settings:
   - `OPENAI_API_KEY`, `MISTRAL_API_KEY`, `GITHUB_TOKEN`
4) Add a Redis/KV integration (Upstash) so Vercel provides:
   - `KV_REST_API_URL`, `KV_REST_API_TOKEN`
5) Deploy.

## Notes
- The floating AI widget is in `src/components/AskMyResume.tsx`
- API endpoint is `src/app/api/ask/route.ts`
- GitHub fetching + caching is `src/lib/github.ts`

