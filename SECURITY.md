# Security Policy

## Reporting a vulnerability

Report vulnerabilities **privately** through GitHub's "Report a vulnerability"
advisory form on this repository (Security tab → Advisories), or contact the
operator at the address they configure here: **[contact unset — fill this in]**.

Please do not open a public issue for a security report.

## Scope

In scope:

- The application code under `apps/admin` and the design system under
  `packages/ui`.
- The build and CI configuration (`next.config.ts`, `turbo.json`,
  `.github/workflows`).

Out of scope:

- The demo mock backend (`apps/admin/lib/mock/*`) — it is localStorage in the
  browser, not a server, and holds only seeded demo data.
- Anything behind the private PersianLabs registry.
- Vulnerabilities in dependencies that this repo cannot patch — check `bun
audit` first; the two known-accepted advisories (the `xlsx` write-path pair)
  are recorded in `plans/README.md` ("considered and rejected") along with the
  unauthenticated PDF route routes (a deployment task, not a code fix).

## No bug bounty

This template has no bug bounty programme.
