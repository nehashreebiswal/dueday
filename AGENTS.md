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

## Project rules
- Demo sign-in: `src/routes/_authenticated/route.tsx` gates on the presenter stored in sessionStorage (`src/lib/demo-persona.ts`) and redirects to `/auth`; `/` redirects to `/today` — demo needs no login and keeps one owner of `/`.
- Roles are read from `public.user_roles` under RLS; `public.is_owner(uid)` is the only role helper for policies — avoids recursive RLS and client-trusted roles.
- New auth users get a `profiles` row via the `handle_new_user` trigger; sign-ups are disabled so only invited users exist.
- Default offline reads and decisions use a bundled snapshot and per-visitor in-memory state through `src/lib/dueday-api.ts`; only retained `?live=1` enables the `duedayApi` server function, with mode changes clearing cached queries — public demos must never depend on or write to n8n.
- The DueDay server function accepts only the exact allowlisted presenter names, derives role and actor_name from them server-side, and never reads Auth, profiles or user_roles — n8n checks the actor name, and the demo is synthetic-data only.
- Upstream configuration is read inside each request; decisions whitelist fields and derive the actor from the profile, while run requests send `{}` — this prevents browser impersonation and keeps the tunnel swappable.
- DueDay reads use five-minute freshness and thirty-minute retention with no focus, reconnect, interval or prefetch refresh; all calls share a deduplicating concurrency-one queue with bounded read-only retries — limits Google Sheets quota pressure without replaying writes.
- Refresh targets only the visible screen; decisions lock navigation and reconcile uncertain outcomes with one non-retrying draft read — avoids duplicate buyer emails.
- Status labels live only in `src/components/StatusChip.tsx` — one mapping from codes to plain labels.
- Feature screens consume the shared DueDay read cache and model, with detail routes for individual drafts and buyers — no local balances, overdue or eligibility calculations.
- Email previews render original HTML in an empty-sandbox iframe; an inert sanitized copy estimates height — previews must never execute scripts or submit forms.
- User management (`/users`) is hidden in demo sign-in and redirects to `/today`; its server function and tables are kept for a return to invited sign-in.
- Brand marks live only in `src/components/Brand.tsx` (inline SVG, unique gradient ids); Dashboards replaces Summary and `/summary` redirects to `/dashboards` — one source for logos and one money-overview screen.
