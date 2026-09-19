# What's in the box

A Persian (RTL) admin dashboard template: Next.js App Router + Tailwind CSS 4 +
TanStack Query, with every screen demo-backed so it runs with no server.

## Feature areas

Each area is a route directory under `apps/admin/app/(app)/`. Most read mock
data from a sibling `_data/` module; the five service-backed domains run
through the API client instead.

| Area                     | What it does                                                                                                | Data source                                                     |
| ------------------------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Dashboard (`/`)          | KPIs, revenue chart, attention list, recent orders/users                                                    | `app/(app)/_data/` + `services/dashboard.service.ts`            |
| Orders (`/orders`)       | order table, detail page with stages/items/cancellation                                                     | `_data/orders.ts` via `order-store.ts`                          |
| Products (`/products`)   | table, create, detail, analytics, brands, categories, classes, variants, inventory                          | `_data/product-store.ts` and siblings                           |
| Users (`/users`)         | 1,000-row table, detail tabs (overview/orders/security/sessions/tickets)                                    | `_data/users.ts` via `user-store.ts`                            |
| Finance (`/finance/*`)   | transactions, withdrawals, cards, payment requests, tax report, reconciliation, settlements, fees, balances | `_data/finance/*`                                               |
| Blogs (`/blogs`)         | posts table + fullscreen editor (`/blogs/[slug]`)                                                           | `_data/post-store.ts`                                           |
| Media (`/media`)         | masonry gallery with lightbox                                                                               | `_data/media.ts`                                                |
| Tickets (`/tickets`)     | list + chat-style detail                                                                                    | `_data/tickets.ts`                                              |
| Comments / Feedbacks     | moderation tables                                                                                           | `_data/comments.ts` / `_data/feedbacks.ts`                      |
| Analytics (`/analytics`) | visit and behaviour dashboards                                                                              | `_data/analytics.ts`                                            |
| Settings (`/settings/*`) | general, delivery, permissions, audit/app logs, health, backups                                             | `lib/platform-settings.ts` etc. + `services/audit.service.ts`   |
| Profile (`/profile/*`)   | general, notifications, bank, security, API keys                                                            | `lib/billing.ts` / `lib/api-keys.ts` + `services/me.service.ts` |

The five domains already wired through the API client (so you see the real
pattern): `auth`, `me`, `rbac`, `audit`, `application-logs` — see
`apps/admin/services/*.service.ts`.

## The shell

`apps/admin/components/layout/` holds the persistent chrome: a drill-down
sidebar (collapse, hover-peek, mobile sheet), notification stream, command
palette (`⌘K` / `Ctrl+K`), theme toggle (`D`), account hotkeys (`G` then `S`
for settings, `Alt+Shift+Q`), help footer, and the boot splash that covers
the `/me` handshake. Navigations hold Linear-style: one Suspense boundary in
`app/(app)/layout.tsx` keeps the previous page (or the splash, on a cold
boot) on screen until the destination's suspense queries resolve, then the
complete page appears — no route `loading.tsx`, no skeletons (see the
loading convention in `apps/admin/AGENTS.md`).

## The design system

`packages/ui` ships as `@workspace/ui/*`: components, hooks and Persian
utilities (national ID, bank card, mobile validation, Jalali dates via
`date-fns-jalali`, province/city data, Persian slug, digit normalization) —
all unit-tested under `packages/ui/src/lib`. Many components originate from
the PersianLabs UI registry; new ones should be sourced there first (rule in
`apps/admin/AGENTS.md`).

## The demo backend

`lib/mock/db.ts` (the seeded database, key `velin.mock.db.v1`) and
`lib/mock/server.ts` (a `/admin/*` route switch with simulated latency, now
configurable via `NEXT_PUBLIC_MOCK_LATENCY_MS`). Everything a visitor edits
persists in their browser; `/settings/health` has a reset action.
`resetMockDb()` reseeds the pristine demo. To replace it with a real server,
follow the per-domain checklist in `apps/admin/AGENTS.md` — the HTTP transport
already exists (`lib/http-transport.ts`).
