# Proposed architecture
React/Vite client -> typed HTTPS REST API -> FastAPI service layer -> PostgreSQL via SQLAlchemy. Alembic migrations.
Entities: users, workspaces, projects, tasks, links, notes, tags, entity_tags, note_links. Validate cross-owner relationships; consider explicit tag join tables for referential integrity.
Use PostgreSQL full-text search with owner filters; asynchronous link metadata fetch with SSRF controls; export JSON and Markdown ZIP.
Phase 2: IndexedDB offline inbox outbox with idempotent replay. Phase 3: lazy-loaded R3F/Rapier/Howler optional spatial layer.
Proposed additions: TanStack Query for server state, React Router, React Hook Form/Zod where appropriate. Confirm against existing repository.

## Initialization milestone

The initial React setup screen called `/api/v1/health` via a same-origin Vite proxy. FastAPI publishes the Pydantic contract through OpenAPI, and the frontend checks in generated TypeScript types. The endpoint checks API process availability. The current workspace frontend uses browser storage for its item and project flows. It runs without the API. The production reverse proxy and database readiness check will be designed when deployment and persistence enter scope.

## First data milestone

Use SQLAlchemy 2 migrations through Alembic against a disposable PostgreSQL 16 instance. Create users, sessions, workspaces and projects. Use UUIDs and enforce owner-scoped workspace and project relationships in database constraints and API queries. Define the inbox without a project association and validate the owner any time a project is assigned.

The first acceptance flow is register, sign in, open a workspace, create a project, reload and see it persist. A second test account must be denied access to the first account's workspace and project. Cover login, expiry, logout, cross-origin mutations and cross-owner access before adding capture flows.

## Phase 4 implementation

The compiled frontend and the API can run on the same origin through FastAPI. Guest data stays in local storage. Authenticated data is a bounded, typed JSONB workspace snapshot keyed by account. Workspace sections isolate their projects and items within the account document. Updates use compare-and-swap revisions and mutation IDs. IndexedDB keeps the last confirmed server snapshot and the newest pending local snapshot, while the service worker caches the app shell separately.

Compiled JavaScript loads the 3D scene, rich editor, report charts, ZIP export and physics library in separate chunks. The spatial views use one navigation graph and the same current workspace data. A rendered studio image and regular links provide a fallback when WebGL cannot start.
