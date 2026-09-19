# Deploying

## Hosting

The app is a standard Next.js 16 App Router project at `apps/admin`. On
Vercel: connect the repo and let Turbo own the build (`bun run build` at the
root), or set the root directory to `apps/admin`. The package manager is Bun
(`packageManager: bun@1.4.0`), so the platform must support it. Node is
`>=20.9.0` (`engines`). No `vercel.json` is needed today.

## Environment

`.env.example` is the surface:

| Variable                      | Read at                              | Purpose                                                            |
| ----------------------------- | ------------------------------------ | ------------------------------------------------------------------ |
| `NEXT_PUBLIC_STOREFRONT_URL`  | build time                           | storefront links on product pages (fallback: `https://velin.shop`) |
| `NEXT_PUBLIC_MOCK_LATENCY_MS` | build time                           | mock latency; `0` removes the fake wait                            |
| `NEXT_PUBLIC_API_TRANSPORT`   | build time                           | `http` talks to your real backend; default keeps the mock          |
| `API_PROXY_TARGET`            | **server config** (`next.config.ts`) | where `/admin/*` is proxied when the transport is `http`           |

There is **no service worker**: the template offers no offline support, and
`components/pwa-register.tsx` unregisters any worker left over from an older
build (plans/026). The install affordance (`beforeinstallprompt`) is captured
independently of a worker.

`NEXT_PUBLIC_*` values are inlined at build time — rebuild (not just restart)
to change them. Any variable that changes build output must be declared in
`turbo.json`'s `globalEnv` (already done for this surface), or Turbo can
serve a cached build from a different configuration.

Security headers (`X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options`,
`Permissions-Policy`) and the `noindex` stance ship by default — see the
deploy checklist in `apps/admin/AGENTS.md` before relaxing either.

## The two PDF routes

`app/api/backups/export-pdf` and `app/api/orders/invoice-pdf` render PDFs
server-side with Takumi. On cold start they fetch the Vazirmatn font from a
CDN (cached process-wide afterwards). On a platform without outbound network
access, documents render with fallback fonts — that is the failure mode, and
it is visible rather than silent. These routes are **unauthenticated by
design** (the template has no auth server); add authorization when you wire a
real one.

## Storage mount

`lib/storage-url.ts` rewrites avatar URLs containing `/avatars/` to a
same-origin `/storage/...` path the template does **not** serve. A real
deployment must mount that path (or change the rewrite in that file). Call
sites: `apps/admin/app/(app)/profile/_components/profile-general-form.tsx`
and `apps/admin/components/layout/user-dropdown.tsx`.

## CI

The three gates (`typecheck`, `lint`, `test`) run on every push via
`.github/workflows/ci.yml` (plan 005). A production build is not in CI yet —
run `bun x next build` locally before tagging a release.
