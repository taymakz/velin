# Changelog

All notable changes to this template are recorded here. Entries are grouped by
the area prefix used in the commit subject (`Sidebar:`, `Products:`, …). The
changelog is updated in the same commit as the change.

## Unreleased

### Added

- CI: run typecheck, lint and tests on every push (c295a6d)
- Stores: one localStorage core with cross-tab sync — core + tests (5a5ec63)
- Tests: pin the service ↔ mock-backend contract (164cac2)
- Exports: neutralise formula leaders in CSV and sanitize PDF filenames (3bedb9f)
- Settings: reset the local demo data from the service-status page (b724ac9)
- Mock: correct the documented latency and make it configurable (44db87e)
- API: ship the HTTP transport and an env-driven transport switch (ae047dd)
- PWA: gate the service worker behind an env flag (cb73b0f)
- Errors: Persian error boundaries for the shell and the root layout (2d1c6a5)
- Next: add the hardening baseline (headers, robots, theme-color, engines) (75d77a9)
- Shell: add route-level loading skeletons so navigations show progress (7c7c620)
- Tests: add a DOM preload so components can be tested with bun test (b53bf05)
- Turbo: declare the env surface so cached builds cannot go stale (587f6f5)
- Observability: add a server error seam and boot-time env checks (457c9c8)
- Navigation: directional view transitions for tagged route changes (5845981)
- Loading: animate the boot handoff and the auth page reveal (fb12d83)
- Docs: record the animation convention in the admin agent guide (6aa3998)
- Repo: license terms, changelog, security policy and dependency updates

### Changed

- Repo: switch the template licence to MIT (free use, modification and redistribution)
- React: upgrade to 19.3.0 in both workspaces (types matched, next/motion untouched) (c057b98)
- Stores: migrate the six settings modules onto the local-store core (be00241)
- Stores: cross-tab sync for the domain registries and the mock DB (daf3a3c)
- Editor: replace the fullscreen document guard with use(browser()) (480557c)
- Shell: skip the boot reveal transition when the document is hidden (c38712c)
- Docs: stop claiming static shells the app opts out of (e8c0e42)

### Fixed

- Media: position the grid thumbnail stage for next/image fill (a576ee2)

### Removed

- PWA: drop the service worker — it advertised offline support it never provided; the install prompt survives without it
- UI: prune unreferenced components, hooks and libs (c2a880b)
- Deps: drop the dead editor transform and declare stray imports (79b0105)

## Earlier history

Commits before this changelog existed follow the `Area: imperative summary`
convention — read `git log` for details.
