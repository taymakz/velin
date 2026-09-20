# velin — Persian admin dashboard template

A Persian-first (RTL) admin dashboard template. Next.js 16 (App Router) + React
19 + Tailwind v4, in a Bun workspaces + Turbo monorepo:


- `apps/admin` — the dashboard app.
- `packages/ui` — the component library it renders (`@workspace/ui/*`).

There is **no backend**: the app runs against a deterministic browser mock (a
localStorage demo DB behind the same transport a real HTTP client would use).
See [apps/admin/AGENTS.md](apps/admin/AGENTS.md) for the data layer, the
component conventions, and the checklist for connecting a real server.

## Setup

Requires Node.js >= 20. Bun is the package manager (`packageManager: bun@1.4.0`
in `package.json`); use it for every install and script so the lockfile stays
the only source of truth.

```bash
bun install
bun run dev        # Turbo starts the app on http://localhost:3000
```

## Commands

Run from the repo root; Turbo fans each one out to the workspace packages.

```bash
bun run dev        # dev server (port 3000)
bun run build      # production build
bun run typecheck  # tsc --noEmit across every package
bun run lint       # eslint, ratcheted with --max-warnings (see below)
bun run test       # bun test
bun run format     # prettier --write "**/*.{ts,tsx}"
bun run lint:doctor # React Doctor CLI: whole-project scan (security, config)
```

`lint` is a ratchet: `eslint` runs with `--max-warnings` set to each package's
current warning count, so new findings fail the gate instead of accumulating.
Fix findings rather than raising the number. Some rules are only visible to the
React Doctor CLI (`bun run lint:doctor`), which exits non-zero when it finds
anything — it is a report, not part of `lint`.

Env vars that change a build's output (any `NEXT_PUBLIC_*`, plus
`API_PROXY_TARGET`) must be declared in `turbo.json`'s `globalEnv`; otherwise
Turbo can reuse a cache entry from a different configuration. The full surface
is documented in `.env.example`.

## Repository layout

| Path             | What it is                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| `apps/admin`     | the dashboard app (Next.js App Router)                                                          |
| `packages/ui`    | the component library it renders (`@workspace/ui/*`)                                            |
| `plans/`         | the implementation plans behind the current shape of the repo (audit history, not runtime code) |
| `.agents/skills` | vendored agent skills, pinned by `skills-lock.json`                                             |

`.agents/skills` is tooling, not product code: nothing in `apps/` or
`packages/` imports it, and deleting `.agents/` plus `skills-lock.json` leaves
the template fully functional.

## License

The template is sold under the terms in [LICENSE](LICENSE): one purchase,
unlimited use; no resale, no sharing. Third-party dependencies keep their own
licences. See also [CONTRIBUTING.md](CONTRIBUTING.md).

## Changelog

Notable changes are recorded in [CHANGELOG.md](CHANGELOG.md), updated in the
same commit as the change.

## Security

Report vulnerabilities privately — see [SECURITY.md](SECURITY.md) (GitHub
advisory form; the mock backend and private registry content are out of
scope).

## Adding components

Components come from the PersianLabs UI registry into `packages/ui`:

```bash
cd packages/ui && npx shadcn@latest add @persianlabsui/<component>
```

Import them into an app as `@workspace/ui/...`:

```tsx
import { Button } from "@workspace/ui/components/button"
```

Read the component's doc page before using it — the registry's APIs sometimes
differ from shadcn/ui. Check `packages/ui` before hand-rolling anything;
`apps/admin/AGENTS.md` has the full order of preference and the design rules
(Toman amounts, text opacity, RTL).

## Documentation

Buyer-facing guides live in `docs/`:

- [docs/features.md](docs/features.md) — what's in the box
- [docs/stripping-the-demo.md](docs/stripping-the-demo.md) — removing demo areas
- [docs/deploying.md](docs/deploying.md) — hosting, env, the PDF routes

## Toolchain notes

Two deliberate surprises, both required:

- **TypeScript is aliased twice** in `apps/admin`: `typescript` →
  `npm:@typescript/typescript6` (the `tsc` the gates run) and
  `@typescript/native` → `npm:typescript@^7` (the native preview). Removing
  either breaks `bun run typecheck`'s current setup.
- **`bunfig.toml` pins `linker = "hoisted"`**: Next's Turbopack cannot resolve
  native packages (tailwind oxide, lightningcss) through bun's isolated
  symlink layout in workspaces. Changing it breaks `bun dev`.
