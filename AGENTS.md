<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project Architecture Rules

- Keep TanStack Start server-function modules (`*.functions.ts`) in `src/functions/` rather than `src/server/` so client route/component imports pass import protection.
- Keep `public.survey_responses` inaccessible to `anon` and `authenticated` roles; perform validated writes via `submitSurveyResponse` and serve public aggregated results strictly via `public.get_survey_statistics()`.
- Survey storage backend is chosen by `DATA_BACKEND` (`d1` = Cloudflare D1 via `src/functions/survey-d1.server.ts`; anything else = Lovable Cloud, the default). Why: D1 is an opt-in experiment and Lovable Cloud must stay the working fallback.
- Keep Wrangler config in `cloudflare/`, never in the repo root. Why: Nitro merges a root wrangler file into the Lovable publish build.
- Statistics mapping lives in `src/lib/survey-stats.ts` and is shared by both backends; D1 queries must stay aggregate-only and never select `*_other`.
