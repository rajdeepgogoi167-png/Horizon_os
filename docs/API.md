# API contract

FastAPI publishes the live schema at `/openapi.json`. The frontend contract is generated from it. Workspace records currently use a bounded, validated JSON snapshot with revision compare-and-swap and mutation replay rather than separate project/task/link/note endpoints.

| Method and path | Success | Scope |
|---|---|---|
| `GET /api/v1/health` | `200` with `{"status":"ok"}` and `Cache-Control: no-store` | API process liveness |
| `GET /api/v1/ready` | `200` when `SELECT 1` succeeds; otherwise `503` | Database readiness |

The operation ID is `getHealth`. FastAPI serves the schema at `/openapi.json`. The frontend generates `src/api/schema.ts` from it.

## Account and workspace routes

| Route | Purpose |
|---|---|
| `POST /api/v1/auth/register`, `POST /api/v1/auth/login` | Account credentials and revocable cookie session |
| `GET /api/v1/auth/me`, `POST /api/v1/auth/logout` | Read the session identity or revoke it |
| `GET /api/v1/workspace`, `PUT /api/v1/workspace` | Read or atomically save the owner's versioned workspace |
| `POST /api/v1/links/title` | Optional public-page title lookup for a signed-in user |
| `GET /api/v1/assistant/availability`, `POST /api/v1/assistant/ask` | Model configuration status and explicitly consented generation |

Account registration, login, workspace write, metadata fetch, assistant request and logout are same-origin JSON operations. Registration is closed by default in production; set `HORIZON_ALLOW_SIGNUP=1` only while creating an account, then restore it to `0`. Five failed sign-ins for the same normalized email within 15 minutes trigger a 15-minute lockout, including for unknown emails. Signed-in writes bind to the current account with `X-Horizon-Account`. Workspace updates require the latest revision and a UUID mutation ID; retries of the last committed mutation return its saved result. The workspace schema and size limits are defined by Pydantic contracts.

There are no separate `/projects`, `/tasks`, `/notes`, `/search`, or `/export` server routes. These workflows operate on the authenticated workspace snapshot or in the client. Do not describe the API as normalized CRUD until those routes and migrations are implemented.
