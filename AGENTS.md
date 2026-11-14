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

## Application architecture
- Keep the visual refresh in shared semantic styles and presentation components; route queries, availability, permissions and offline writes remain unchanged.
- Share the route calendar and availability clock between admin and driver lists; calculate availability in Europe/Madrid through the existing read-only helper so dates and controls agree.
- Keep assigned route, vehicle and timestamps in `rutas` and delivery/collection data in `paradas`; the old per-user daily model is deprecated.
- Keep return departure separate from laundry arrival; route completion records arrival, stop clocks use explicit start/end timestamps, and database triggers persist route alerts so offline synchronization cannot lose them.
- Store identity in `profiles` and permissions in `user_roles`; driver updates are restricted by database triggers in addition to RLS.
- Import routes through the transactional `crear_ruta_csv` RPC; client creation, reuse and stop insertion must succeed together.
- Use user-scoped local caches and a durable ordered write queue in `src/lib/offline.ts`; never discard failed writes or mix accounts.
- Keep private screens under the authenticated layout and enforce ownership through database RLS; offline cached sessions only grant local UI access.
- Driver navigation follows the current driver section, not the account's admin role; the driver list and detail always scope to the signed-in assignee, while admin navigation is explicitly separate.
- Generate the offline worker with vite-plugin-pwa and register solely through the preview-safe wrapper; previews must never acquire an app-shell worker.

- Keep photo/document import in the administrator home dialog using the shared route editor; extract files in an authenticated, admin-checked server function and never save before review.
- Store vehicle loading checks separately on stops and use the existing ordered offline queue, so loading never marks a delivery complete.
- Queue photo replacements and removals with delivery edits; keep original stop timestamps on corrections so durations and delivery order do not change.
- Import client photos/documents through a dedicated admin-checked extraction function and editable preview; filter normalized names against registered clients and repeated rows both before review and before saving through the existing ordered queue, without creating routes.
- Compose signed payroll PDFs on opening from the private original and stored signature using pdf-lib, placing ink at the saved receipt rectangle or detected Recibí text, with an appended fallback when neither exists; this preserves originals and shares the same signed view between driver and admin.
- Display payroll documents in the shared in-app viewer using authenticated downloads and PDF.js canvases; external blob navigation fails in mobile preview tabs.
- Deliver prepared payroll files synchronously through the shared file-delivery helper, using native sharing on touch devices and attached download links elsewhere; this preserves mobile user activation.
- Prepare route-report PDFs before enabling ReportDownload; also open an in-app PDF.js view with a persistent download anchor and a separate share action, so installed mobile apps have a visible fallback when automatic delivery is blocked.

- Store optional client contact fields on clients and snapshot them onto new stops; old stops fall back to the registered contact without overwriting historic route data.
- Keep the driver collection form's patch limited to R, CE, SE and note; outgoing SC/SS are prepared by admin and database-protected.
- Share route report mapping between admin and driver, and reorder draft stop IDs through an admin-checked transactional RPC.
