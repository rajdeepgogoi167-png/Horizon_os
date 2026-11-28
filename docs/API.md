# API planning (proposed, not implemented)
Use versioned REST routes and generated OpenAPI contracts. Define request/response schemas and error format before implementing. Proposed `/api/v1` resources: auth/register, auth/login, auth/logout, auth/me; workspaces; projects; tasks; links; notes; inbox; search; export. Use appropriate HTTP methods, pagination/filtering, UUIDs, timezone-aware timestamps, ownership checks and consistent error responses. Test unauthorized and cross-owner access. Phase 2 capture replay uses client UUID and idempotency keys; define retry/error semantics before implementation. Do not expose raw internal exceptions. Document actual endpoint contracts as code evolves.

## Implemented

| Method and path | Success | Scope |
|---|---|---|
| `GET /api/v1/health` | `200` with `{"status":"ok"}` and `Cache-Control: no-store` | API process availability |

The operation ID is `getHealth`. FastAPI serves the schema at `/openapi.json`. The frontend generates `src/api/schema.ts` from it.

## Phase 4 routes

| Route | Purpose |
|---|---|
| `POST /api/v1/auth/register`, `POST /api/v1/auth/login` | Account credentials and revocable cookie session |
| `GET /api/v1/auth/me`, `POST /api/v1/auth/logout` | Read the session identity or revoke it |
| `GET /api/v1/workspace`, `PUT /api/v1/workspace` | Read or atomically save the owner's versioned workspace |
| `POST /api/v1/links/title` | Optional public-page title lookup for a signed-in user |
| `GET /api/v1/assistant/availability`, `POST /api/v1/assistant/ask` | Model configuration status and explicitly consented generation |

Authenticated mutations require a same-origin JSON request and the `X-Horizon-Account` header to bind the request to its intended signed-in account. Fetch the complete typed schema from `/openapi.json`.
