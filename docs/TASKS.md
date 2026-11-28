# Phase 1 backlog
- [x] Initialize Git and scaffold React/Vite and FastAPI with a typed health check
- [ ] Add lint tooling as the first application modules land
- [ ] Authentication and owner isolation
- [ ] Workspaces and projects
- [ ] Universal inbox and tasks
- [ ] Link manager and metadata safeguards
- [ ] Notes and backlinks
- [ ] Unified command search
- [ ] Dashboard and daily review
- [ ] JSON/Markdown export
- [ ] End-to-end tests and personal usage validation

Deferred: calendar, recurring tasks, offline sync, 3D, AI and billing.

## Setup and spatial backlog
- [x] Read the kit, original report and all 16 project skills. Record initialization scope.
- [ ] Verify Codex and MCP connections
- [ ] Approve design tokens and API contracts
- [ ] Approve isolated spatial prototype or defer to Phase 3
- [ ] Create studio assets and connect five core actions
- [ ] Add camera/physics/audio progressively
- [ ] Test fallback, accessibility and actual GPU performance
- [ ] Validate studio before other modes

## Initialization verification

- Node 24.22.3, npm 11.19.1, Python 3.12.14, Git 2.56.1 and Codex CLI 0.172.0-alpha.2 were present.
- Backend requirements installed in a fresh virtual environment. `python -m unittest discover -s tests -v` passed the health test.
- `npm run generate:api` succeeded against the running API. `npm run build` passed TypeScript checking and produced the Vite bundle.
- Chromium via Playwright passed the keyboard skip link and connection, outage and retry smoke checks on a mobile-width viewport. The Playwright browser CDN was blocked, so the check used a temporary Chromium binary from npm.
- Context7 responded through the app. The CLI listed zero configured MCP servers. See [MCP and plugins](MCP_PLUGINS.md) for the inventory.
- PostgreSQL and Docker were absent. Database migrations, authentication and two-user isolation tests are pending the first data milestone.

## Frontend-first prototype

- [x] Today dashboard with due, overdue, completed and inbox counts
- [x] Quick capture and editing for local tasks, links and plain-text notes
- [x] Task list and board with status changes from the item editor
- [x] Project creation, project detail views and item assignment
- [x] Ctrl+K / Cmd+K search across items and projects
- [x] Responsive navigation, light and dark themes, and browser-local persistence
- [ ] Rich-text notes and backlinks, export, and the remaining Phase 1 polish
- [ ] API persistence, authentication and ownership after the frontend workflows

Verification passed: TypeScript and Vite production build, plus a Chromium smoke test covering keyboard search, note capture, reload persistence, project creation, task completion, board updates, saved links, and mobile navigation with zero API calls.

## Phase 4 build

- Phase 1 includes cookie-based accounts, PostgreSQL migrations, workspaces, projects, inbox, drag-and-drop Kanban with editable status, link favorites and read-later filters, signed-in page title fetching, rich-text notes, backlinks, unified search, and ZIP export.
- Phase 2 includes deadline calendar, completion-triggered recurrence, installable offline app shell, IndexedDB-backed account snapshots and replay, and a daily PostgreSQL backup job.
- Phase 3 includes the 3D studio, knowledge universe, draggable retro desktop, scroll-driven diorama, Rapier envelope physics, opt-in Howler sound, focus timer and weekly chart.
- Phase 4 includes cited local retrieval, optionally configured generative answers with per-question consent, idea vault, opportunity tracker, INR ledger, and an unpacked capture extension.
- Phase 5 is outside this build.

### Verified

- OpenAPI generation, TypeScript checking, and Vite production build passed.
- Alembic migration, account isolation, same-origin protection, idempotent replay and session revocation passed on PostgreSQL 16.16. SQLite API tests and metadata address-validation tests passed.
- Chromium rendered all four WebGL modes, followed the studio task shortcut, and ran the Rapier envelope toss. The chat browser fell back to the original studio render.
- Chromium verified registration and import, offline reload, offline note capture, preservation across a second reload, replay upon reconnect, local source citations, workspace switching, calendar navigation, timer controls, ledger entry, ZIP download, and mobile navigation.
- The extension manifest and script were checked. The model-provider call, browser extension installation, Docker backup restore, GPU benchmarks and multi-week usage validation remain unverified.
- The build emits large-chunk warnings for the lazy-loaded Three.js and Rapier assets. The physics chunk loads on demand rather than in the offline shell.

- Integrated the white and red studio entry, locally bundled Nunito and Amatic SC, a room-only opening and five car destinations. TypeScript and the production frontend build passed. Chromium with software WebGL followed all five room labels. A 390px viewport reached Saved links by keyboard and the reduced-motion WebGL fallback opened Projects. Physical-device frame rates were not measured.
- Applied the studio palette to light and dark workspaces, project indicators, analytics, spatial views, app icons and the capture extension. TypeScript and the production frontend build passed.
- Integrated Componentry’s dithered logo, newsletter bookshelf, eye tracking and lens clock; implemented the repelling Today title with Anime.js. The bookshelf uses the active saved-link filter and preserves the regular list. TypeScript and production build passed.
- Component studio includes the supplied Bento dashboard and orbital timeline examples and a theme-aware dotted surface. TypeScript and the production build passed.

- Added the supplied cell-to-card event calendar to Component studio with scoped themes, keyboard access, and reduced-motion support. TypeScript and production build passed.
