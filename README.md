# Unfold

A career discovery platform. It weighs interests, strengths, money, time and limits against 74 careers, for the country a person wants to work in, and shows its working.

Built with Next.js 16, React 19, TypeScript, Tailwind CSS 4, Motion, React Three Fiber, PostgreSQL and Prisma 7.

## Run it

You need Node 22 or later and PostgreSQL 14 or later.

```bash
npm install
cp .env.example .env        # then set DATABASE_URL
npm run db:deploy           # creates the tables
npm run db:seed             # loads careers and questions; safe to repeat
npm run dev                 # http://localhost:3000
```

For a quick local database: `docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=unfold postgres:16`

`npm run db:deploy` downloads Prisma's migration engine the first time. If your network blocks that, run the SQL file directly: `psql "$DATABASE_URL" -f prisma/migrations/20261222000000_init/migration.sql`

## Environment

| Name | Needed | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection |
| `APP_URL` | yes | Public address. Cross-site requests are refused, and cookies are secure when it starts with https |
| `AI_PROVIDER` | no | `anthropic` or `openai` (any OpenAI-compatible service). Empty means demo mode |
| `AI_API_KEY`, `AI_MODEL` | with a provider | Read on the server only, never sent to the browser |
| `AI_BASE_URL`, `AI_TIMEOUT_MS` | no | Gateway address and time limit |

**Demo mode.** With no key, the consultant and the conversation use built-in rules on top of the real scores. The interface says so. If a connected provider fails, times out or sends something unreadable, that one reply falls back to the rules and carries a notice.

## Put it online for free

**Browser-only version, no server.** Push this folder to a public GitHub repository, then open Settings, Pages and choose GitHub Actions as the source. `.github/workflows/pages.yml` tests, builds and publishes it. Visitors' answers stay in their own browser. There are no accounts and no connected AI model.

**Full version.** Follow the next section with a free Postgres database and a free Node host. Check each host's rules on commercial use.

## Licence

The code is MIT licensed. Pay figures and studies belong to their publishers and are credited in `src/data/wages.ts` and `src/data/ai-outlook.ts`.

## Deploy

Any host that runs Node works.

1. Create a PostgreSQL database and set the environment variables.
2. Build with `npm run build`. Release with `npm run db:deploy && npm run db:seed`. Start with `npm start`.
3. Put it behind HTTPS, with a proxy that sets `x-forwarded-for`, because sign-in limits use it.

On serverless hosts, use a pooled connection string.

## How it is put together

```
src/core      the engine: pure functions, no framework, no network
src/data      careers, skills, questions, country rules, pay
src/server    database, sessions, rate limits, AI providers
src/app       routes and API
src/screens   one component per page
src/components  shared interface, the rose, the 3D compass
preview       browser-only build of the same app (npm run build:preview)
```

**Assessment.** 36 questions, of which a person sees 12 to 18. After the core ones, each remaining question is scored by how unsure we are about what it measures times how much that would separate the careers still in the running. Contradictions are raised straight away.

**Matching.** Eleven parts with published weights (`BASE_WEIGHTS` in `src/core/match.ts`) that a person's priorities bend. Every score keeps the answers behind it. The range around a score widens when we know less. A language model never sets a score.

**AI.** Models return JSON that is validated before use. A signal is dropped unless its quote appears in what the person wrote. The consultant can only propose profile changes; the person confirms them.

**Accounts.** Guests get a real, private profile. Signing up keeps it. Passwords use bcrypt, sessions are stored as hashes, and every query is limited to its owner.

## AI outlook

Each career is rated twice, for a first job and for experienced work, in `src/data/ai-outlook.ts`. The rating combines low exposure to AI (22%), skilled hands (24%), judgement (23%), human trust (17%) and accountability (14%). Half of the exposure part comes from two published studies of US occupations: Microsoft Research's *Working with AI* (Tomlinson, Jaffe, Wang, Counts and Suri, CC BY 4.0) and *GPTs are GPTs* (Eloundou and others, MIT licence). `src/data/ai-exposure.json` holds percentile ranks calculated from their files. Everything else is editorial. Review it at least twice a year, because AI changes quickly.

## Country data

| Country | Pay | Source |
|---|---|---|
| United States | 70 careers | Bureau of Labor Statistics, 2025 medians and 2025 to 2035 outlook |
| United Kingdom | 62 careers | GOV.UK going rates (July 2025) and NHS pay scales (April 2024) |
| India | none | India publishes no official pay by occupation, so the site shows an estimated level |
| Australia | 4 careers | Jobs and Skills Australia, May 2025 |
| Canada | none yet | Job Bank was offline when this was built. The importer is ready, see below |

To fill Canada, download the latest Wages CSV from the Government of Canada open data portal (search "Wages, Job Bank"), then:

```bash
npx tsx scripts/import-wages.ts CA wages.csv
npm run db:seed
```

Where there is no figure, the site says so and shows a relative level marked as an estimate. Job security, balance, time to be ready and similar ratings are editorial judgements, labelled as such. Licence notes and entry rules were written from general knowledge and should be checked by someone local before launch.

## Tests

```bash
npm run typecheck
npm test                    # engine, text reading, AI fallbacks, importer
npm run test:e2e            # needs the app running, and a Chromium (npx playwright install chromium)
```

## Before a public launch

- Password reset and email confirmation need an email service, which is not connected.
- Have the licence notes, pay sources and privacy wording reviewed for each country.
- Test with your chosen AI provider. The connection was tested against a stand-in server, not a live account.
- Voice input uses the browser's own speech service, so it is missing in browsers without one.
- `npm audit` reports four high-severity items. All sit inside Prisma's command-line tools (a MySQL driver and a helper library), which this app does not use at run time. Update Prisma when a fixed release is out.
