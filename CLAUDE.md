# AgentCheck

## Git workflow (owner's standing preference)

- Commit and push directly to `main`. Do not create feature branches or pull requests unless the owner asks for one.
- Before committing: `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` must pass.
- Never commit secrets (`.env*` is git-ignored; `.env.example` lists the variables).

## Project

Next.js 15 (App Router) + TypeScript + Tailwind v4. Ranks startup jobs for students in India by how likely the company
is to reply, flags ghost/scam listings, and matches/tailors the user's resume to each job.

- `scripts/crawl.ts`: crawls all sources and merges into the store (`npm run crawl`)
- `src/lib/sources/`: one file per source (HN, Remotive, Remote OK, Ashby/Greenhouse/Lever boards, YC, Inc42)
- `src/lib/score.ts`, `src/lib/classify.ts`: reply-likelihood, ghost, scam and effort scoring (every point has a reason)
- `src/lib/store.ts`: Supabase when `SUPABASE_URL` + `SUPABASE_SECRET_KEY` are set, else `data/store.json`
- `src/lib/skills.ts`: skill dictionary + resume↔job matching (no AI)
- `src/lib/tailor.ts`, `src/app/api/tailor`: Claude resume tailoring (needs `ANTHROPIC_API_KEY`)
- `.github/workflows/crawl.yml`: crawls into Supabase twice a day; secrets live on the `AgentCheck` environment
- `.github/workflows/ci.yml`: typecheck, lint, tests and build on every push to `main`
- UI: `src/app/(feed)` is the home feed (route group so its loading skeleton doesn't wrap job pages and break 404s);
  theme tokens live in `globals.css` (`dark:` follows `<html data-theme>`, set before paint by `src/lib/theme.ts`);
  saved/hidden jobs and "new since last visit" live in `src/lib/use-job-prefs.ts` (browser, or account when signed in)

Accounts: email + password via Supabase Auth (`@supabase/ssr`; `src/middleware.ts` refreshes the session,
`src/lib/supabase/`, `src/lib/use-user.ts`, `/login`, `/signup`). No Google sign-in (owner's choice). Optional:
hidden when `NEXT_PUBLIC_SUPABASE_*` are unset. Saved/hidden jobs sync to `job_prefs` (migration 0002).

Resume text stays in the browser (localStorage); it is sent to the server only for parsing (not stored) and when the
user clicks "Tailor my resume".

In Claude Code cloud sessions, run the crawler with `NODE_USE_ENV_PROXY=1` so Node's fetch uses the proxy.
