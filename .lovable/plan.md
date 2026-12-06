# Experiment: "Голос Технопарка" on Cloudflare Workers + D1 ($0)

Availability warning: Cloudflare reachability from Belarus cannot be guaranteed. Belarusian operators have throttled or blocked Cloudflare IP ranges at times. Test the `*.workers.dev` URL and any custom domain from A1, MTS and life:, on mobile and home internet and the Technopark Wi-Fi, without VPN, before sending any participant there. Note that the current lovable.app site is also served through Cloudflare, so test it in the same session as a baseline.

## Current state (verified this turn)
- TanStack Start with SSR. The build already targets Cloudflare Workers (Nitro, `vite.config.ts`), so the runtime fits Workers and Pages is not needed.
- Two server functions in `src/functions/survey.functions.ts`: `submitSurveyResponse` inserts with the service-role client, and `getSurveyStats` calls `get_survey_statistics()`.
- Table `survey_responses`: `id uuid`, `q1_reason`, `q1_other?`, `q2_memorable`, `q2_other?`, `q3_meaning`, `q3_other?`, `q4_return_intent`, `q5_return_attraction`, `q6_miss_most`, `created_at timestamptz`.
- `get_survey_statistics()` returns `{total_responses, last_submitted_at, counts:{q1_reason..q6_miss_most:{label:count}}}`. It never returns `_other` text.
- **The live table holds 0 rows right now**, so nothing needs migrating today. The export step only matters if responses arrive before the switch.
- The browser never talks to the database directly. Everything goes through the site's own domain.

## Fallback and safety rules
- The Lovable site, Lovable Cloud and their data are not touched. Everything new runs in a separate Cloudflare account and Worker.
- The Cloudflare build lives on its own git branch, `cloudflare-d1`. The `main` branch that Lovable publishes stays unchanged.
- Lovable does not deploy to Cloudflare. The owner deploys with Wrangler or with Cloudflare's Git integration on that branch.

## Incompatibilities to resolve
1. `@lovable.dev/vite-tanstack-config` targets Cloudflare, but D1 bindings have to be reached at runtime through `env`. In TanStack Start/Nitro that is `getEvent().context.cloudflare.env` (or `import { env } from "cloudflare:workers"`). Verify which one this Nitro version exposes.
2. The Supabase pieces have to stay out of the Cloudflare build: `start.ts` uses `attachSupabaseAuth`, and the `client.ts` imports would fail without the `SUPABASE_*` variables. They are lazy, so they should be harmless as long as no code path calls them. Check this at the first step.
3. Lovable dev-only plugins such as error reporting must not depend on the Lovable sandbox in the production build.
4. Free-plan limits: Workers allows 100k requests/day and 10 ms CPU per request; D1 allows 5 GB, 5M reads/day and 100k writes/day. Survey volume is far below this.

## D1 schema
```sql
CREATE TABLE survey_responses (
  id TEXT PRIMARY KEY,                 -- crypto.randomUUID()
  q1_reason TEXT NOT NULL, q1_other TEXT,
  q2_memorable TEXT NOT NULL, q2_other TEXT,
  q3_meaning TEXT NOT NULL, q3_other TEXT,
  q4_return_intent TEXT NOT NULL,
  q5_return_attraction TEXT NOT NULL,
  q6_miss_most TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
```
- CHECK constraints for the allowed options are optional. The server already validates with the same Zod schema in `src/lib/survey.ts`.

## Statistics in D1
SQLite has no `jsonb_object_agg`, so the Worker runs one query and builds the same JSON shape:
```sql
SELECT 'q1_reason' q, q1_reason v, count(*) c FROM survey_responses GROUP BY 2
UNION ALL ... (q2–q6)
```
It also runs `SELECT count(*), max(created_at) FROM survey_responses`. The existing mapping to `SurveyStatistics` (labels, zero counts, percentages) is reused unchanged.

## Privacy
- D1 is reachable only through the Worker binding. It has no public REST endpoint, and no route returns rows.
- Only the two server functions exist: insert (validated) and aggregates (no `_other` text).
- Reading `_other` answers is possible only for the owner, with `wrangler d1 execute` from their own account.
- No IP addresses or fingerprints are stored. Cloudflare's default logs keep request metadata, so turn Workers Logs off or keep them minimal.

## Export and import of existing responses
1. Export read-only from Lovable Cloud. This changes nothing there. In build mode Lovable can run `SELECT ... FROM survey_responses ORDER BY created_at` and save it as a SQL file of `INSERT` statements (values escaped, timestamps in ISO UTC) under the user's files.
2. Import: `wrangler d1 execute golos-db --remote --file=export.sql`.
3. Check: compare the row count and the statistics JSON between the two sites. They must match.
4. At cutover, freeze one side or accept that answers are split. Statistics can be merged later by re-exporting the delta by `created_at`. The data is 0 rows now, so the simplest option is to switch before collection starts.

## Cloudflare account steps (owner, $0)
1. Create a free Cloudflare account. No card is needed for Workers Free or D1 Free.
2. `npm i -g wrangler`, then `wrangler login`.
3. `wrangler d1 create golos-db` and copy `database_id` into `wrangler.toml`:
   `[[d1_databases]] binding="DB" database_name="golos-db" database_id="…"`
4. `wrangler d1 execute golos-db --remote --file=schema.sql`
5. `npm run build`, then `wrangler deploy` to get `golos-technoparka.<sub>.workers.dev`.
6. Optional: a custom domain needs the domain on Cloudflare DNS (the domain itself costs money, so it is outside $0).
- Secrets: none required. D1 is a binding, not a key. For CI only, `CLOUDFLARE_API_TOKEN` (Workers Scripts Edit + D1 Edit) and `CLOUDFLARE_ACCOUNT_ID` go in GitHub secrets, never in the repo.

## Smallest safe first step
On the `cloudflare-d1` branch, add `wrangler.toml` plus a `src/server/db.server.ts` adapter. Switch only `getSurveyStats` to D1 behind a `DATA_BACKEND=d1` variable, with Supabase as the default. Deploy to workers.dev with an empty D1. Confirm that the pages render, the results page shows 0, and the site opens from Belarusian networks. Then switch `submitSurveyResponse`, test a submission, and confirm that invalid input and personal data in "Другое" are still rejected server-side (the existing validation tests stay green).

## Order of work
1. Network test of the current lovable.app and a test workers.dev "hello" page from Belarus. This costs nothing and decides whether the rest is worth doing.
2. First step above.
3. Switch submissions to D1, add tests for the D1 stats mapping (same expected output as the current function).
4. Export/import if rows exist, then verify the counts.
5. Point participants to the URL that passed the network test. Keep lovable.app as fallback.
