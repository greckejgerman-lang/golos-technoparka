# Cloudflare Workers + D1 experiment (not deployed, not the default)

The Lovable site at golos-technoparka.lovable.app is the default and the fallback. It keeps using Lovable Cloud.
D1 is used only when the Worker has `DATA_BACKEND=d1`, which is set in `cloudflare/wrangler.toml` `[vars]`.

**Availability from Belarus is not guaranteed.** Cloudflare (workers.dev included) has been throttled or blocked by some
Belarusian operators. Test from A1, MTS and life: (mobile and home) and the Technopark Wi-Fi, without VPN, before anyone uses it.

## One-time setup (owner, free plan, no card)
1. Create a Cloudflare account. On your own computer: `npm i -g wrangler && wrangler login` (browser login, no keys to copy).
2. `cd cloudflare && wrangler d1 create golos-db`. Paste the printed `database_id` into `wrangler.toml`. The ID is not a secret.
3. `wrangler d1 migrations apply golos-db --remote`
4. From the repo root: `npm ci && npm run build`. This must run outside Lovable so that the output goes to `.output/`.
5. `cd cloudflare && wrangler deploy`. The site is now at `https://golos-technoparka.<your-subdomain>.workers.dev`.

The Lovable publish needs no secrets and is not changed. CI deploys need GitHub secrets only:
`CLOUDFLARE_API_TOKEN` (Workers Scripts Edit + D1 Edit) and `CLOUDFLARE_ACCOUNT_ID`.

## Testing without switching participants
- Do not share the workers.dev link with participants. Open it yourself: the main page, then /results (should show 0).
- Submit one test answer. Check that /results shows 1, and that a phone number or link in "Другое" is rejected.
- Check that the data is aggregate-only: `wrangler d1 execute golos-db --remote --command "SELECT count(*) FROM survey_responses"`.
- Remove test rows afterwards (D1 only, never the Lovable Cloud data):
  `wrangler d1 execute golos-db --remote --command "DELETE FROM survey_responses"`
- Run the Belarus network checks and record the result per network.

## Moving existing responses later (read-only on Lovable Cloud)
Ask Lovable to export `survey_responses` as INSERT statements (SELECT only, nothing is changed there). Then run
`wrangler d1 execute golos-db --remote --file=export.sql` and compare the counts and the /results output on both sites.
At the time of preparation the Lovable Cloud table held 0 rows.

## Runtime notes
- Bindings are read from `request.runtime.cloudflare.env.DB`, which Nitro's cloudflare-module handler sets.
  Fallback: `import("cloudflare:workers").env`.
- `wrangler.toml` lives in `cloudflare/`, not in the repo root, because Nitro merges a root wrangler file into Lovable's own build.
- Workers Logs are disabled (`observability.enabled = false`) to avoid keeping request metadata.
