# Decision log
Proposed decisions for user review: Phase 2 calendar/recurrence/offline, Phase 3 optional spatial mode; React/FastAPI/PostgreSQL modular architecture; shadcn primary UI; indigo neutral design palette; one studio before other worlds. Record date, context, alternatives, decision, consequences and approval for future changes. No repository has been inspected for implementation compatibility.

## Initialization · 27 November 2026

- Follow the kit's phase order where wording in the report differs. Phase 1 delivers the connected 2D workflow. Calendar, recurrence, offline capture and backups belong to Phase 2. Phase 3 starts with analytics and one optional spatial studio. The report's performance numbers are targets to measure on agreed hardware and datasets.
- Use the health check as the initial end-to-end slice. It establishes the local API boundary and generated contract without introducing a temporary persistence layer. Use PostgreSQL for the first account and project milestone.
- The report proposes JWT cookies. For the first persistence milestone, prefer opaque, revocable server-side sessions because the app is same-origin and requires immediate logout. The session design should cover Argon2id, CSRF protection, expiry and per-resource ownership before implementation.
- The first studio will use original geometry and shared 2D commands. Connect the monitor to tasks, bookshelf to links, notebook to notes, pinboard to projects and postbox to inbox. Validate keyboard and touch equivalents, reduced motion, opt-in audio and WebGL fallback before expanding to the knowledge universe, desktop mode and diorama.

## Frontend-first order

Build and validate the dashboard, navigation, keyboard search and core item workflows before implementing API persistence or authentication. Use browser-local storage and identifiable sample data for the interactive prototype. The versioned local data shape belongs to the frontend and will need a migration or import path if local records are carried into the authenticated workspace.

## Phase 4 implementation

- Open the 3D studio on the default route. Keep the 2D workspace accessible from every world and preserve the same project, task, note and inbox data across views.
- Use Three.js directly for the small world set. Add Rapier for the inbox toss and Howler for user-initiated sound. Build the scene from original procedural geometry. Use a captured render of that scene for WebGL fallback.
- Restore cookie JWTs from the report for the account implementation and retain a server-side revocation record. Store a validated owner-scoped workspace document with a revision in PostgreSQL JSONB. In the first implementation this avoids partially applying related mutations when an offline workspace is replayed. Query and search are client-side on the owner's loaded workspace.
- Keep the generative assistant opt-in and optional. Local cited retrieval works without credentials. The provider receives the prompt and matching excerpts only after explicit per-question consent.

The startup route opens directly into the studio after a short loading screen. Selecting a station summons an original red toy car which drives automatically and opens the existing workspace route on arrival. Reduced motion parks it immediately. A compact menu retains the other views and studio controls.

## Workspace component integration · 28 November 2026

- Reuse the Studio event calendar and Bento styles on Calendar and Today with the current workspace’s tasks and projects. Derive weekly completion counts from recorded completion dates.
- Put the orbital timeline in each project’s Timeline view. Show dated tasks using their recorded completion date or due date. Keep Items as the default view so all project records remain easy to reach.
- Render a static dotted wave behind the 2D workspace. Keep the animated version available in Component Studio.
- Reuse the Links bookshelf above Inbox, Tasks, Links, Notes, and Projects. Each shelf follows the visible records. Books open the existing item editor, saved website, or project. Show the shelf on a project’s Items view and give its Timeline view the full content area.

## Workspace-wide Bento layout · 28 November 2026

- Apply the shared Bento cards to 2D collections, tool screens, Component Studio previews, and the project timeline. Pair each collection’s shelf and list when there is room. Stack them on smaller screens and give the Kanban columns their own tiles.
- Use charcoal, sand, and electric blue in both workspace themes. Target a 60/30/10 visual balance by giving charcoal the canvas and navigation, sand selected Bento surfaces, and electric blue the interaction accents. Scope the new tokens to the 2D workspace so the spatial modes retain their studio palette.

## UI/UX Quality Upgrade · 29 November 2026

**Colour palette selected: Obsidian & Warm Ivory with Vermilion accents**

Five palettes were evaluated:
1. Obsidian + warm ivory + vermilion — selected: high contrast, editorial warmth, pairs with 3D environments, single strong accent avoids noise
2. Graphite + champagne titanium — rejected: insufficient contrast in dark mode
3. Deep charcoal + electric lime — rejected: aggressive, low long-term usability, poor bento grid compatibility
4. Warm black + burnt copper — rejected: mid-range contrast, copper oxidises poorly across surfaces
5. Monochromatic editorial + crimson — close second, but vermilion (#C42B1C) has stronger brand recognition and better accessibility (>=4.5:1 on ivory)

**Token architecture**
- Single source of truth: `src/styles/tokens.css` with `:root` (light) and `[data-theme='dark']` (dark) blocks
- Font-stack: `--font-display: 'Space Grotesk'` (headings), `--font-sans: 'Plus Jakarta Sans'` (body), `--font-mono: 'JetBrains Mono'` (data)
- Tailwind 4 `@theme inline` block maps tokens to Tailwind's colour variables — no config file needed
- `@custom-variant dark` uses `[data-theme='dark']` selector — requires `next-themes` configured with `attribute="data-theme"`

**Motion architecture**
- GSAP 3 (ScrollTrigger, Flip, Observer) as primary animation engine — chosen for precise timeline control and physics-believable easing
- Lenis 1.x for smooth scroll — synchronised with GSAP ScrollTrigger via `ScrollTrigger.scrollerProxy`
- `animateBentoEntrance()` runs on route change, targeting `.bento-card` elements with staggered `fromTo` — avoids layout shift
- Orbital timeline uses `requestAnimationFrame` with direct DOM writes (not React state) for smooth 60fps rotation
- Reduced-motion: `window.matchMedia('(prefers-reduced-motion: reduce)')` gate in `motion.ts`; orbital animation respects the same flag

**Bento architecture**
- `BentoGrid` renders a CSS grid with `auto-rows` and responsive breakpoints; `span-*` utility classes control card sizes
- `BentoSpotlightCard` adds a mouse-tracked radial gradient spotlight overlay — zero JS event throttling overhead (uses CSS custom property updates directly)
- Asymmetric layout: hero card spans 2 columns, metric cards are 1x1, charts are 1x2 — avoids identical-card monotony

**Modal system**
- `src/workspace/Modal.tsx` replaces ad-hoc `<dialog>` usage; uses GSAP `fromTo` for entrance animation
- `Dialogs.tsx` and `AccountDialog.tsx` already adopted `Modal` with `.editor`/`.modal-foot` patterns — no additional work needed

## Whole-app Bento layout

- Build on the warm ivory, obsidian, and vermilion palette already in the working tree. Use a shared title tile, 20px card radius, and 16px grid gap across the workspace.
- Keep the main list, board, calendar, or editor as the primary surface. Use secondary cards for existing capture shortcuts, shelves, summaries, and navigation. Size paired cards against the content width so the sidebar and narrow containers do not crowd them.
- Use the Bento treatment for Studio controls and the room dock. The dock links directly to all five workspace destinations, and room objects keep their existing car navigation.
- Keep record changes in the existing workspace actions and use native dialog and form controls for keyboard and mobile flows.

## Black, white, and orange palette

- Use a 60/30/10 visual balance for the default dark theme. Black and charcoal form the canvas, navigation, and most tiles. White gives page headings and featured tiles contrast, and orange marks interaction and selection.
- Keep the light theme and saved theme preferences. Use the existing project color identifiers with new orange, white, and charcoal covers so existing projects render in the new palette.
- Use a richer orange on dark surfaces and a deeper orange on white surfaces for legible labels and focus rings.

## Backend deployment hardening · 29 November 2026

- Authentication requests are limited to 12 per client address per endpoint in a 60-second in-memory sliding window. This is per process; deployments needing a shared limit across replicas still need a distributed store.
- Compose trusts `X-Forwarded-For` from `172.16.0.0/12` by default so the app can rate-limit the visitor address behind a Docker-network reverse proxy. Set `FORWARDED_ALLOW_IPS` to the actual proxy address or network for each deployment.
- Daily PostgreSQL backups retain 14 days by default. Set `HORIZON_BACKUP_KEEP_DAYS` to tune the local backup volume retention.

## Account access hardening · 29 November 2026

- Registration is enabled by default outside production and disabled by default in production. The Compose production default is `HORIZON_ALLOW_SIGNUP=0`; set it to `1` temporarily to create an account, then turn it off again.
- Five failed sign-ins for the same normalized email within 15 minutes start a 15-minute lockout. The same behavior applies to unknown email addresses to avoid exposing account existence. State is in process memory and bounded to 4,096 recent email buckets.
