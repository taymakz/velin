# apps/admin

The dashboard app: Next.js 16 (App Router) + React 19 + Tailwind v4. It renders
components from `packages/ui` and runs against a browser mock backend — there is
no real API.

```bash
bun install        # from the repo root
bun run dev        # http://localhost:3000
```

Checks (from the repo root):

```bash
bun run typecheck  # tsc --noEmit across every package
bun run lint       # eslint --max-warnings (a ratchet, see the root README)
bun run test       # bun test
bun run build      # production build
```

Components are imported from the shared library, not from a local `ui` folder:

```tsx
import { Button } from "@workspace/ui/components/button"
```

Conventions, the mock data layer, and what to replace when you connect a real
backend live in [AGENTS.md](AGENTS.md); `CLAUDE.md` just references it.
