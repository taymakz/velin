# Stripping the demo — making the template yours

## Removing a feature area

An area is not one directory: it has touchpoints. To remove one cleanly
(worked example: **blogs**):

1. **Route directory** — delete `apps/admin/app/(app)/blogs/` (pages,
   `_components/`, `_data/post-store.ts`).
2. **Service entry** — blogs has none; areas like users would also remove
   their `services/*.service.ts` (only if nothing else imports it).
3. **Nav entry** — remove the `blogs` item from `NAV_SECTIONS` in
   `apps/admin/components/layout/nav.config.tsx`.
4. **Mock routes** — remove the blog route blocks from
   `apps/admin/lib/mock/server.ts` (or leave them; they become dead code, but
   the contract tests in `lib/mock/server.test.ts` only check URLs services
   actually call).
5. **Dashboard aggregates** — if the area fed `app/(app)/_data/dashboard.ts`
   or the dashboard's quick actions/attention list, remove those references
   (`app/(app)/page.tsx` and `_components/`).
6. **Cross-area consumers** — check for imports of the removed `_data`
   modules from other areas before deleting them (e.g. `post-store.ts`
   imports `users/_data/users`; `blogs/_components` uses `posts-table`).

After **each step** run the gates:

```bash
bun run typecheck && bun run lint && bun run test
```

The nav model types come from `packages/ui/src/lib/fake-data.ts`
(`NavItem`, `NavSection`) — shared, do not delete it; placeholder hrefs
(`#`) inside it are inert.

## Removing all of it — "start from the shell"

Keep: `app/(app)/layout.tsx` (AuthGate + shell), `components/layout/`,
`packages/ui`, `lib/mock/*` (or swap it), and a single index page. Delete
every other area directory, their `_data` stores, and their nav entries; the
drill-down sidebar renders whatever `NAV_SECTIONS` still contains. The gates
are the verification.

## The checklist that already exists

The per-domain **backend** checklist (what to connect when you keep a domain)
lives in `apps/admin/AGENTS.md` — that file is the source of truth for
replacing the mock; this guide only covers removal.

## Verification rule

Every removal path ends with the same gate run. If `bun run test` fails after
a removal, a cross-area import survived — grep for the deleted module's name
across `apps/admin` before re-adding anything.
