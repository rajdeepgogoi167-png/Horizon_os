# Phase 1 backlog
- [x] Initialize Git and scaffold React/Vite and FastAPI with a typed health check
- [ ] Add lint tooling as the first application modules land
- [x] Authentication and owner isolation
- [x] Workspaces and projects (stored in validated owner-scoped workspace snapshots)
- [x] Universal inbox and tasks
- [x] Link manager and metadata safeguards
- [x] Notes and backlinks
- [x] Unified command search
- [x] Dashboard and daily review
- [x] JSON/Markdown export
- [ ] End-to-end tests and personal usage validation

Implemented from later roadmap phases: calendar, recurrence, offline snapshot sync, backups, spatial modes, focus analytics, grounded assistant, vaults, ledger and capture extension. Billing and collaboration remain out of scope unless explicitly planned.

## Setup and spatial backlog
- [x] Read the kit, original report and all 16 project skills. Record initialization scope.
- [ ] Verify remaining Codex and MCP connections (inventory recorded in docs/MCP_PLUGINS.md)
- [x] Record design tokens and API contracts
- [x] Implement spatial modes after explicit user approval
- [x] Create studio assets and connect workspace actions
- [x] Add camera, physics and opt-in audio
- [ ] Validate spatial fallback/accessibility and measure actual GPU performance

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

## Phase 4 — UI/UX Quality Upgrade · 29 November 2026

### Completed ✅

**Design system**
- [x] `src/styles/tokens.css` — Obsidian/Warm-Ivory/Vermilion design token system (light + dark themes via `[data-theme='dark']`). Covers canvas, surface, ink, accent, semantic, shadow, radius, and font variables.
- [x] `src/lib/motion.ts` — GSAP 3 setup with Lenis smooth scroll factory (`createSmoothScroll`), `animateBentoEntrance`, ScrollTrigger and Flip registration, reduced-motion guard.
- [x] `index.html` — Google Fonts preconnect for Space Grotesk (display), Plus Jakarta Sans (body), JetBrains Mono (data/mono).
- [x] `src/index.css` — Full workspace shell, sidebar, topbar, dashboard hero, bento grid primitives, responsive breakpoints, all form/modal/dialog styles.

**Component upgrades**
- [x] `src/components/ui/button.tsx` — Vermilion token-aligned, scale-on-active feedback
- [x] `src/components/ui/badge.tsx` — Mono font, brass/sage semantic variants
- [x] `src/components/ui/card.tsx` — Display font, token-aligned
- [x] `src/components/ui/bento-layout.tsx` — `BentoGrid` + `BentoSpotlightCard` with mouse-spotlight effect
- [x] `src/components/ui/bento-dashboard.tsx` / `bento-dashboard.css` — `BarChart`, `RadarChart`, `DonutChart`, `BentoCharts`
- [x] `src/components/ui/lens-clock.tsx` — LIGHT_VARS/DARK_VARS updated to match new tokens
- [x] `src/components/ui/newsletter-bookshelf.tsx` — PALETTE updated to Obsidian/Ivory/Vermilion/Brass/Sage
- [x] `src/components/ui/radial-orbital-timeline.tsx` / `.css` — RAF-based orbital motion (zero React re-renders per frame), Obsidian stage, vermilion core
- [x] `src/components/ui/cue-calendar.css` — Token-aligned dark/light calendar styles

**Workspace upgrades**
- [x] `src/App.tsx` — New sidebar with brand-mark, sticky topbar, Lenis/GSAP on route change, `BentoSpotlightCard` for board, all lazy loading preserved
- [x] `src/workspace/Views.tsx` — `Dashboard` with asymmetric hero bento, `ItemRow`, `ProjectRow`, `EmptyState`, `DashboardActivity`
- [x] `src/workspace/WorkspaceShelf.tsx` / `workspace-shelf.css` — Obsidian/Ivory/Vermilion/Brass/Sage palette, `ShelfBoundary` error boundary
- [x] `src/workspace/Tools.tsx` / `workspace-tools.css` — All tool cards using `BentoGrid`+`BentoSpotlightCard`
- [x] `src/workspace/Modal.tsx` — GSAP entrance animation, shared modal primitive
- [x] `src/workspace/Dialogs.tsx` — Uses new `Modal` with `editor`/`modal-foot`/`segmented`/`search-results` patterns (already updated)
- [x] `src/workspace/AccountDialog.tsx` — Uses new `Modal` with `editor`/`modal-foot` patterns (already updated)

**Studio upgrades**
- [x] `src/studio/Studio.tsx` — GSAP-animated camera intro, hover station tracking, room-hud pill
- [x] `src/studio/studio.css` — Token-aligned, glassmorphic room-hud
- [x] `src/studio/room.ts` — Colors updated (navy→`#181b22`, coral→`#c42b1c`)
- [x] `src/studio/worlds.ts` — Colors updated (palette→vermilion/sage/brass/obsidian)

**Build verification**
- [x] `npm run typecheck` passed — zero TypeScript errors
- [x] `npm run build` passed — Vite production bundle in ~1.3s
- [x] Before-screenshots captured: today, tasks, calendar, studio, today-mobile
- [x] After-screenshots captured: today, tasks, calendar, projects, notes, studio, today-mobile

### Blockers
- None. Build is clean.

### Next steps
- Polish responsive layouts for tablet (768px–1024px) if needed
- Consider lazy-loading `rapier` (4.3 MB) behind a user gesture to improve initial load
- Accessibility audit: verify skip-link, `aria-hidden` on canvas, reduced-motion
- Dark mode: verify `next-themes` attribute selector matches `[data-theme='dark']` token scope
- Chromium verified registration and import, offline reload, offline note capture, preservation across a second reload, replay upon reconnect, local source citations, workspace switching, calendar navigation, timer controls, ledger entry, ZIP download, and mobile navigation.
- The extension manifest and script were checked. The model-provider call, browser extension installation, Docker backup restore, GPU benchmarks and multi-week usage validation remain unverified.
- The build emits large-chunk warnings for the lazy-loaded Three.js and Rapier assets. The physics chunk loads on demand rather than in the offline shell.

- Integrated the white and red studio entry, locally bundled Nunito and Amatic SC, a room-only opening and five car destinations. TypeScript and the production frontend build passed. Chromium with software WebGL followed all five room labels. A 390px viewport reached Saved links by keyboard and the reduced-motion WebGL fallback opened Projects. Physical-device frame rates were not measured.
- Applied the studio palette to light and dark workspaces, project indicators, analytics, spatial views, app icons and the capture extension. TypeScript and the production frontend build passed.
- Integrated Componentry’s dithered logo, newsletter bookshelf, eye tracking and lens clock; implemented the repelling Today title with Anime.js. The bookshelf uses the active saved-link filter and preserves the regular list. TypeScript and production build passed.
- Component studio includes the supplied Bento dashboard and orbital timeline examples and a theme-aware dotted surface. TypeScript and the production build passed.

- Added the supplied cell-to-card event calendar to Component studio with scoped themes, keyboard access, and reduced-motion support. TypeScript and production build passed.

## Workspace component integration

- Reused the Studio event calendar on the live Calendar. Date cards list workspace deadlines and open the existing task editor.
- Applied the Studio Bento layout to Today, including charts for recorded weekly completions, project progress, and task status.
- Added a Timeline view to each project. The shared orbital component displays dated tasks and opens the task editor. The Items view remains the default.
- Added the shared dotted surface behind the 2D workspace with static rendering and a CSS fallback when WebGL is unavailable.
- TypeScript, the production Vite build, and Chromium checks passed. Browser checks covered desktop and dark reduced-motion mobile layouts, Calendar and timeline editing, the Studio previews, the dotted fallback, and offline navigation after the production service worker took control.
- The build still reports large Three.js and Rapier chunks. Backend tests could not start because this shell could not access the Python interpreter used by the existing virtual environment.

## Workspace bookshelves

- Extended the Links bookshelf to Inbox, Tasks, Notes, Projects, and each project’s Items view. The shelves use the current workspace’s records and respect the Links filters and task stage routes.
- Added keyboard and touch controls for previewing and opening books, pagination for larger collections, and a flat bookshelf when WebGL is unavailable.
- TypeScript and the production build passed. Chromium checks covered the five views, real editor actions, saved URL and project navigation, the Tasks Board, keyboard and touch operation, and workspace isolation and pagination with WebGL disabled.

## Workspace-wide Bento layout

- Extended Bento cards to 2D collections, the task board, project timelines, Component Studio, and the tool screens. Collections pair the bookshelf and list on wider screens and stack them on mobile.
- Scoped the charcoal, sand, and electric blue palette to the 2D workspace. Updated the shell, charts, books, dotted surface, clock, and project timeline to use the new colors.
- TypeScript, the production build, and Chromium checks passed. Browser verification covered desktop and mobile layouts, both workspace themes, task and calendar editing, tool actions, and spatial palette isolation.
- Rebalanced the 2D workspace around charcoal, sand, and electric blue at roughly 60/30/10. TypeScript and the production build passed. Desktop and mobile Chromium checks verified key color contrasts and task and calendar interactions in both themes.

## Whole-app Bento rollout

- Applied the shared Bento heading, cards, and spacing to the workspace shell, Today, Inbox, Tasks, Links, Notes, Projects, project timelines, and all workspace tools. Grouped desktop navigation and kept workspace and account controls visible when the navigation tiles scroll.
- Applied the same layout to workspace dialogs, Component Studio, and the capture popup. Framed the spatial scenes and added a dock with direct access to all five Studio destinations.
- Frontend TypeScript and the Vite production build passed. Extension JavaScript syntax and Git whitespace checks passed. The build continues to warn about the size of the lazy-loaded Three.js and Rapier chunks.
- Playwright checks covered light and dark layouts, narrow mobile widths, keyboard search and focus restoration, capture and editing, board movement, filters, calendar and timeline navigation, focus controls, data export, and Studio navigation with software WebGL and with WebGL disabled. The extension popup was checked with stubbed browser APIs.
- Backend tests could not start because access to the Python interpreter referenced by the virtual environment was denied. Physical-device 3D performance and installation of the extension were outside these checks.

## Black, white, and orange palette

- Applied the 60/30/10 palette to the workspace, Studio, app icons, and capture popup. New users start in dark mode and existing theme preferences still apply.
- Updated chart colors, calendar states, clock and orbital timeline details, and project covers. Regenerated the Studio fallback from the recolored 3D scene and aligned all five destination markers.
- TypeScript, the production build, and Git whitespace checks passed. Chromium checked desktop and mobile theme contrast and interactions, Studio with software WebGL and its mobile fallback without WebGL, and capture with stubbed extension APIs. The build still warns about the size of the Three.js and Rapier chunks.

## Backend deployment hardening

- Production startup now requires PostgreSQL, a 32-character JWT secret, secure cookies, and an explicit allowed-origin list. SQLite auto-initialization remains limited to development/test. Added baseline browser security headers.
- Added a multi-stage frontend/API Docker image that applies Alembic migrations before startup as an unprivileged user, and a Compose app service bound to loopback for TLS reverse-proxy deployment. Updated container deployment instructions.
- Added `/api/v1/ready` for database readiness and configured the container health check to use it. Updated `docs/API.md` to describe the real snapshot API and its current route surface.
- Not yet verified with Docker or PostgreSQL. The app still persists the workspace as a versioned JSON snapshot; separate CRUD APIs, distributed rate limiting, operational monitoring, restore drills, and deployment-specific proxy/TLS configuration remain open before a production launch.

## Backend request and operations hardening

- Rate limits are now tracked per client address and authentication endpoint, with periodic cleanup once the in-memory table grows. Uvicorn accepts forwarded headers only from the configured proxy range; Compose defaults to `172.16.0.0/12`, which deployments should narrow or replace to match the actual proxy network.
- The daily backup container removes dump files older than the configured retention (14 days by default). Added backend production guard, rate-limit, and request-size coverage, plus GitHub Actions jobs for PostgreSQL-backed backend tests and frontend typecheck/build.
- The CI workflow and tests have not been run in this environment. Docker/PostgreSQL deployment and backup restore verification remain outstanding.

## Account access safeguards

- Production registration is disabled by default. Operators can temporarily set `HORIZON_ALLOW_SIGNUP=1` to create an account and then return it to `0`; local development remains open unless explicitly disabled.
- Login now applies a 15-minute email lockout after five failed attempts in a 15-minute window. The lockout applies to unknown emails too and clears after a successful login. The in-memory state is bounded; a shared limiter remains deferred until multi-process deployment.
- Tests and builds were not run for this change.
