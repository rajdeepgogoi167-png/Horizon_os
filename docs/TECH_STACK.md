# Technology and package plan
| Layer | Selection |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router |
| UI | Tailwind CSS, shadcn/ui, Lucide, Motion |
| State | TanStack Query for server state; Zustand only for shared client state |
| Forms | React Hook Form, Zod |
| Notes | TipTap/ProseMirror, Markdown, KaTeX |
| Tasks | dnd-kit, keyboard alternatives |
| Charts / calendar / graph | Recharts, FullCalendar or React Big Calendar, React Flow (later as needed) |
| Backend | FastAPI, Python 3.12+, Pydantic v2 |
| Database | PostgreSQL 16, SQLAlchemy 2, Alembic, GIN full-text search |
| Offline | Dexie, IndexedDB, service worker |
| 3D | Three.js, React Three Fiber, Drei, @react-three/rapier, Blender GLB |
| Creative extras | GSAP, Howler.js, @react-three/postprocessing, Theatre.js, Leva, R3F Perf, gltfjsx |
| QA / infra | pytest, Testcontainers, Vitest, Playwright, OWASP ZAP, Bandit, Docker, GitHub Actions |

Verify current versions and compatibility; report versions are targets, not confirmed installed versions. Do not install all extras at once.

## Spatial packages (from React project directory, only after approval)
```bash
npm install three @react-three/fiber @react-three/drei
npm install @react-three/rapier
npm install gsap howler zustand
npm install @react-three/postprocessing
npm install -D @types/three @types/howler
```
Use only packages needed by the selected slice; optional Theatre.js for timelines, Leva for tuning, R3F Perf for profiling, gltfjsx for GLB conversion. Do not duplicate animation ownership between GSAP and Motion. Keep lockfiles and run build/tests.
