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
