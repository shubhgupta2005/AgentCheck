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

Resume text stays in the browser (localStorage); it is sent to the server only for parsing (not stored) and when the
user clicks "Tailor my resume".

In Claude Code cloud sessions, run the crawler with `NODE_USE_ENV_PROXY=1` so Node's fetch uses the proxy.
