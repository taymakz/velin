<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# ALWAYS: `export const instant = false` on every page under `app/(app)/`

Every page in the authenticated area MUST export `export const instant = false`:

```tsx
// AuthGate renders null on the server until the /me handshake settles, so this
// segment has no prerenderable shell — every page under (app) needs this opt-out.
export const instant = false
```

Why: `AuthGate` (mounted in `app/(app)/layout.tsx`) renders `null` during SSR —
the whole authenticated area waits for the client-side `/admin/auth/me`
handshake, showing a loading overlay instead. Next 16's instant-navigation
validation therefore flags every `(app)` segment as "dropped from rendering"
(insight: `instant-unrendered-segment`). The opt-out is per-page — the
`(app)/layout.tsx` export does NOT cover child segments.

Consequences of forgetting: the route still works, but Next logs the
`instant-unrendered-segment` insight in the dev overlay for that page.

Notes:

- The export must live in the page's own `page.tsx` (parent layout opt-outs
  don't cascade — first explicit config wins per segment).
- Pages must be server components to export route segment config: if a page
  needs `"use client"`, keep the page as a server component and put the client
  code in a child component (see `profile/general/page.tsx`).
- Redirect-only pages (e.g. `profile/page.tsx`) don't render a shell, so they
  don't need the export.

# Loading: Linear-style hold — one Suspense boundary, zero skeletons

There are NO `loading.tsx` files under `app/(app)/` and NO skeleton/loading UI
for page data. `app/(app)/layout.tsx` wraps every route in a single
`<Suspense fallback={<BootstrapLoading />}>`, and every data component fetches
through TanStack Query's suspense mode (`useSuspenseQuery`). While a
navigation's data is in flight, React keeps painting the previous page
(Linear-style hold) — or, on a cold boot, the same `BootstrapLoading` splash
the auth handshake showed — and the complete page appears at once. The rules
that keep this true:

- Page data: `useSuspenseQuery` only. Never render pending/skeleton UI for
  query data; a component either has data or is suspended. Never add
  `<Suspense>` boundaries below the layout one — a local fallback would break
  the hold and paint a partial page mid-navigation.
- Server pages awaiting runtime data (`await params`, `connection()`) are
  covered by the layout boundary; don't re-wrap them.
- Query errors on first load throw to the nearest error boundary: dashboard
  sections are isolated by `SectionErrorBoundary` +
  `DashboardSectionError` (`app/(app)/_components/`); everything else
  surfaces in `(app)/error.tsx`.
- Keep `placeholderData: keepPreviousData`-style behavior on filter/page-keyed
  queries (audit logs, application logs use a lastGood-state pattern; the
  media gallery uses `useInfiniteQuery` with 60-item server pages) so in-page
  filter/page changes render the previous data — or the gallery's skeleton
  cards — instead of re-entering the hold.
- Click feedback while the hold runs comes from the sidebar's
  `useLinkStatus` dot (`NavPendingHint` in `components/drill-down-nav.tsx` +
  `.nav-hint` in `app/globals.css`), not from page chrome.
- Deliberate remaining loading states are INTERACTIVE only: the tickets
  hover-card "load more" (`users-table.tsx`), expanded-row item loading
  (`orders-table.tsx` / `product-row-skeletons.tsx`), the MFA dialog's
  QR fetch, and mutation `isPending` button states. Navigation-level
  loading never draws.

# API traffic is same-origin — never call the API host from the browser

This template has **no backend yet**: the client is real, the transport is not.
`lib/api.ts` picks the transport with `createApiStack(...).createApiClient()` from
`@workspace/ui/lib/api-core` (which exports `ApiTransport`, `ApiError` and
`createApiStack`), so the `apiClient.*` surface every service already uses does
not change when the transport is swapped. The real HTTP transport **already
exists** — `lib/http-transport.ts`, selected by setting
`NEXT_PUBLIC_API_TRANSPORT=http` (build time). `lib/mock/server.ts` serves the
same `/admin/*` surface a real API would, with no simulated latency by
default (`NEXT_PUBLIC_MOCK_LATENCY_MS` adds a fake wait in ms for demoing
loading states — read by `lib/mock/latency.ts`), over the
localStorage DB in `lib/mock/db.ts` (key
`velin.mock.db.v1`; `resetMockDb()` reseeds it). Its `velin_session` localStorage
marker is deliberate: it is only ever read back there (`hasSession`), so a cookie
would add an HttpOnly-less client-readable credential with no benefit.

For a real backend, set `NEXT_PUBLIC_API_TRANSPORT=http` and point
`API_PROXY_TARGET` at your server: `next.config.ts` already carries the rewrite
that forwards `/admin/:path*` — the namespace every service actually requests —
to it. `/api/**` belongs to the app's own route handlers (the two PDF exports)
and is deliberately not proxied. The rewrite sits in `beforeFiles`: an
external-destination rewrite in the default position answers 307 redirects
instead of proxying.

**Never call the API host from the browser** — the transport sends relative
`/admin/...` URLs only, and the proxy keeps them same-origin.

# UI components: ALWAYS visit the PersianLabs UI catalog first, then `packages/ui`

Before writing or hand-rolling **any** UI piece (component, hook, utility),
check these sources **in this order** — install and use if it exists:

1. **PersianLabs UI catalog — https://ui.persian-labs.ir/llms.txt** (or the docs
   at ui.persian-labs.ir; every doc page has a markdown twin by appending `.md`).
   If the component exists there, install it into `packages/ui` and use it:

   ```bash
   cd packages/ui && npx shadcn@latest add @persianlabsui/<component-name>
   ```

   Answer "No" to overwrite prompts for files that already exist locally.
   Always read the component's doc page (`.md` URL) before using it — APIs may
   differ from shadcn/ui.

   Installed from this registry so far: `qr-code`, `table`,
   `empty`, `date-picker` (+ `calendar`, `persian-date`), `use-time-ago`,
   `hover-card`.

2. `packages/ui/src/components/` and `packages/ui/src/hooks/` — our own design
   system built on the registry; always import from `@workspace/ui/*`.
3. Only hand-roll a component if neither source has it. Keep everything
   RTL-friendly and themed via CSS variables (`var(--foreground)` etc.), never
   hardcoded colors.

# Currency: always use TomanIcon, never the text "تومان"

Any Toman amount shown in the UI uses the `TomanIcon` component
(`@workspace/ui/components/toman-icon`) next to the number instead of the
literal text `تومان`:

```tsx
import { TomanIcon } from "@workspace/ui/components/toman-icon"

<span className="inline-flex items-center gap-1 tabular-nums">
  {numberFormatter.format(amount)}
  <TomanIcon className="size-3.5 text-muted-foreground" />
</span>
```

# Text opacity: separate `opacity-*`, never the `/opacity` color suffix

For text colors, always write the color first and opacity as its own utility —
never the slash suffix on a text color (same for `placeholder:`):

```tsx
// ✅ correct
<span className="text-muted-foreground opacity-70">…</span>
<input className="placeholder:text-muted-foreground placeholder:opacity-60" />

// ❌ never
<span className="text-muted-foreground/70">…</span>
<input className="placeholder:text-muted-foreground/60" />
```

(The slash form stays fine for non-text paint like `bg-*`, `border-*`.)

# Animations: CSS transitions / Motion for everything

Route changes render instantly — no view-transition system (removed: it needs
a newer Next.js to work reliably). Micro-interactions and pointer-driven
motion (sidebar collapse/peek/resize, charts, anything the user can change
their mind about mid-flight) → CSS transitions / `motion`.

All of it is disabled under `prefers-reduced-motion: reduce` (zero durations in
`app/globals.css`; `motion-reduce:`/`motion-safe:` variants in components).

# Errors: which half catches what

- **React boundaries** (`app/error.tsx`, `app/(app)/error.tsx`,
  `app/global-error.tsx`) catch render throws inside the tree and offer a
  retry; they log with the `digest` a buyer can quote back.
- **Instrumentation** (`instrumentation.ts` + `instrumentation-client.ts`)
  catches everything a boundary can't see: server errors (`onRequestError`
  → `lib/report-error.ts`) and client errors/rejections thrown outside React.
  The seam is console-only by default (one `[velin:error]` JSON line, route
  metadata only — never payloads); swap in a vendor by editing
  `report-error.ts` alone. Production refuses to boot with a malformed env
  (`lib/env.ts` via `register()`); development warns.

# Deploy checklist (hardening baseline)

What every deploy of this template already carries, and what a buyer adds:

- **Headers** (`next.config.ts`): `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`,
  `Permissions-Policy: camera=(), microphone=(), geolocation=()`, and
  `poweredByHeader: false`. A strict CSP needs a nonce on the two inline boot
  scripts in `app/layout.tsx` (request-time middleware) — a buyer task; keep
  `frame-ancestors 'none'` in it and drop `X-Frame-Options` then.
- **Noindex**: `app/robots.ts` disallows everything and the root metadata sets
  `robots: { index: false, follow: false }`. Publishing public pages means
  editing both.
- **Env**: `.env.example` is the surface (`NEXT_PUBLIC_STOREFRONT_URL`,
  mock latency, `NEXT_PUBLIC_API_TRANSPORT` + `API_PROXY_TARGET` for a
  real backend). `NEXT_PUBLIC_*` values are build-time — rebuild to change.
- **Toolchain note**: `apps/admin` ships preview TypeScript channels
  (`typescript` → `@typescript/typescript6`, `@typescript/native` →
  `typescript@^7`). The gates pass on them; swapping to stable TS is a
  maintainer decision.

# Accessibility baseline for the shell

The app shell carries a skip link (`#main`, "پرش به محتوای اصلی") and the
sidebar's `SidebarContent` is the `aria-label="ناوبری اصلی"` navigation
landmark (`role="navigation"`). Keep both when editing the shell: new chrome
belongs _after_ the skip link in DOM order, and a second navigation region
needs its own distinct `aria-label`. Everything else leans on the primitives —
Base UI dialogs and toasts own their focus and live-region behaviour, and
motion-heavy components already honour `prefers-reduced-motion`.

# TEMPLATE NOTE: this is a mock-data template — production backend checklist

This repo ships as a **pure Next.js template with no real backend**. Pages run
on deterministic mock data so buyers can see a working UI, then connect their
own server. Keep every call same-origin (relative `/api/...` only — see the rule
above); never call an external host from the browser.

**Shared integration points (read these first):**

- `lib/api.ts` — the client instance, with `mockTransport` wired in.
- `packages/ui/src/lib/api-core.ts` — the transport seam; an HTTP transport
  plugs in here.
- `lib/mock/db.ts` + `lib/mock/server.ts` — the browser backend you replace.
- `services/*.service.ts` — the five domains already on the client: `auth`,
  `me`, `rbac`, `audit`, `application-logs`.
- `lib/stores/auth.store.ts` — zustand auth state; `lib/auth-channel.ts` — the
  BroadcastChannel behind cross-tab logout.
- `components/auth/auth-gate.tsx`, mounted at `app/(app)/layout.tsx:39` — the
  client-side `/admin/auth/me` handshake gating every page (not in the layout
  file itself).
- `.env.example` — the environment surface (`NEXT_PUBLIC_STOREFRONT_URL`).

**Per-part checklist — where the mock lives and what to replace:**

- [ ] **Auth** — mock handshake in `AuthGate` (`app/(app)/layout.tsx`).
      Connect: your `/admin/auth/me` + login flow in `app/auth/`.
- [ ] **Users list** (`app/(app)/users/page.tsx`, `_components/users-table.tsx`)
      — mock data in `_data/users.ts` (`generateUsers`, 1,000 seeded rows).
      All list state already lives in the URL via `nuqs`
      (`q`, `status`, `from`, `to`, `min`, `max`, `page`, `limit`, `cols`) —
      map those to your API query params. For large datasets switch from
      client-side pre-filtering to server pagination in `useTable`.
- [ ] **User detail** (`app/(app)/users/[id]/page.tsx`) — `findUserById`.
      Connect: `GET /api/admin/users/:id`.
- [ ] **Tickets** — open-ticket counts and hover-card pages come from
      `fetchUserTickets` / `findTicketById` in `_data/users.ts` (simulated
      latency included). Connect: ticket list + detail endpoints; the ticket id
      format `tkt-<user>-<seq>` is mock-only.
- [ ] **User mutations** — row actions (block, copy id) are UI-only. Connect:
      `POST /api/admin/users/:id/block` etc., then refetch.
- [ ] **Exports** (`_components/export-users-dialog.tsx`) — Excel/JSON/CSV are
      generated client-side from mock data (`xlsx` for Excel). Fine for small
      data; for production move export to a server endpoint that streams the
      file.
- [ ] **Backups / settings exports**
      (`app/(app)/settings/backups/`) — PDF export is intentionally hidden in
      `_components/export-dialog.tsx` (pdfcn wiring kept in
      `lib/export-data.ts` + `app/api/backups/export-pdf/`); re-enable by
      adding the `pdf` entry back to `FORMATS` once a real data source exists.
- [ ] **Settings / profile** (`app/(app)/settings/`, `app/(app)/profile/`) —
      local-state stores; connect to settings/preferences endpoints.
- [ ] **PWA** — there is **no service worker** (`plans/026`, Path A): the old
      `public/sw.js` advertised offline support it never provided.
      `components/pwa-register.tsx` still captures `beforeinstallprompt` (the
      install affordance) and unregisters any leftover worker from an older
      build. No offline support is offered; adding a worker again is a
      deliberate decision (a build-keyed cache or a toolkit like Serwist).
- [ ] **Still mock-only** — twelve `_data/` directories: `blogs`, `comments`,
      `feedbacks`, `finance`, `media`, `orders`, `products` (+`products/analytics`),
      `analytics`, `tickets`, `users`, and the app-level `_data/`. Convert them
      the way the five service-backed domains above already were.
- [ ] **`/storage` mount** — `lib/storage-url.ts` rewrites avatar URLs containing
      `/avatars/` to a same-origin `/storage/...` path this template does **not**
      serve; a real deployment must mount it (see that file's comment; used by
      `profile-general-form.tsx:159`, `user-dropdown.tsx:74`).
- [ ] **Cleanup** — search for `_data/` mock modules and `// mock` comments
      before shipping; `export const instant = false` stays (it is not
      mock-related).
