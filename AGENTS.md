<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# UI components + template backend checklist

Before adding any UI component/hook, check the PersianLabs UI catalog first
(https://ui.persian-labs.ir/llms.txt) — if it exists, install and use it; only
then `packages/ui`, and hand-roll last. Full rule and the production backend
integration checklist (mock data → real backend, per page) live in
`apps/admin/AGENTS.md` — read it before working on the admin app.
