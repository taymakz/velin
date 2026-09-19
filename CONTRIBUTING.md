# Contributing

## Read first

1. `README.md` — setup and commands.
2. `apps/admin/AGENTS.md` — the app's rules: component source order, Toman
   amounts, text opacity, `export const instant = false`, the animation
   convention.
3. Root `AGENTS.md` — the Next.js version warning and the PersianLabs
   component-first rule.

## The four gates

```bash
bun install
bun run typecheck   # tsc --noEmit across every package
bun run lint        # eslint, ratcheted with --max-warnings
bun run test        # bun test
bun run format      # prettier, before committing
```

`lint` is a **ratchet**: `--max-warnings` is set to each package's current
warning count. Fix findings; never raise the number.

## Commit messages

`Area: imperative summary`, e.g.:

- `Sidebar: lockstep shell motion, static panel content, unified hover width`
- `Chore: remove dead components, files, and design-system inventory`
- `Hotkeys: match physical keys so shortcuts survive non-Latin layouts`

Update `CHANGELOG.md` in the same commit as the change.

## Where things live

- `apps/admin` — the app (routes, `_data/` mock registries, `services/`).
- `packages/ui` — the design system (`@workspace/ui/*`), shared and
  registry-derived.
- `lib/mock/*` — the browser backend the template ships with.

## Tests

`bun test`, with colocated `*.test.ts` files importing `bun:test`. Plain store
tests use the `apps/admin/test/setup.ts` harness (`installBrowserStorage`,
`emitStorageEvent`, …); DOM component tests run under the happy-dom preload
(`test/dom-setup.ts`) — see `components/theme-provider.test.tsx` for the
pattern.
