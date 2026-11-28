# Horizon OS

A personal workspace for tasks, notes, saved links, projects, and daily focus. The app opens in the interactive **Horizon Studio**. Select a room object to send the orange car to that destination. Open the room menu and choose **Open 2D workspace** for the keyboard-first interface.

## Start the bundled build

Install Python 3.12 or newer, then run the commands from the project folder. The Phase 4 ZIP includes the built frontend. Use the development instructions below if `frontend/dist/index.html` is missing.

```bash
cd backend
python -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m uvicorn horizon_os.main:app --host 127.0.0.1 --port 8000
```

On Windows, use `.venv\Scripts\python.exe` in place of `.venv/bin/python`. Open **http://127.0.0.1:8000/** in your browser. Guest mode saves to the current browser. The local accounts option uses the API and requires a JWT secret. For loopback-only HTTP development, generate the secret and set `HORIZON_SECURE_COOKIE=0` in the shell that starts Uvicorn.

PowerShell:

```powershell
$env:HORIZON_JWT_SECRET = python -c "import secrets; print(secrets.token_urlsafe(48))"
$env:HORIZON_SECURE_COOKIE = "0"
```

Bash:

```bash
export HORIZON_JWT_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
export HORIZON_SECURE_COOKIE=0
```

Use a stable secret when you want browser sessions to survive server restarts. Keep the secret outside source control. Secure cookies should remain enabled over HTTPS.

## Run or build the frontend

```bash
cd frontend
npm ci
npm run dev
```

Use **Ctrl+K** or **Cmd+K** to search. Use Quick capture for tasks, links and notes, or create a workspace from the sidebar selector. Run `npm run build` for the offline-capable build. Vite dev mode omits the service worker.

The studio supports mouse orbit, zoom, touch, and point-and-click navigation. The five shortcuts also work with the keyboard. The alternative views are the Knowledge Universe, draggable Retro Desktop and scroll-driven Project Diorama. Browsers without WebGL show a rendered room with shortcuts.

## PostgreSQL and backups

For a containerized deployment, set `HORIZON_DB_PASSWORD`, `HORIZON_DATABASE_URL` (use host `database` and URL-encode the password), `HORIZON_JWT_SECRET` (at least 32 random characters), and `HORIZON_ALLOWED_ORIGINS` (the exact public HTTPS origin), then run `docker compose up --build -d`. The app image builds the frontend, applies Alembic migrations, and starts the API as an unprivileged user. Port 8000 binds to loopback; put a TLS reverse proxy in front of it. The backup container creates a private custom-format dump in `backend/backups` daily, with a catalog check before completing each file. Test restore into a disposable database before relying on backups.

SQLite is available for local development when the PostgreSQL URL is absent. Account writes use revision checks, and offline edits queue in IndexedDB until the connection returns. Use **Data & export** to download JSON and Markdown in a ZIP.

## Phase 4 tools

- **Assistant** searches only notes and links from the sources you select. Local retrieval returns cited excerpts. Optional OpenAI-generated answers use the account’s saved data. Set `HORIZON_OPENAI_KEY` and `HORIZON_OPENAI_MODEL`, then choose the explicit consent checkbox for each model request. The question and matching excerpts are sent to the provider in that mode.
- **Idea vault, opportunity tracker and finance ledger** support recording and editing entries. The ledger tracks income and expenses in INR.
- **Browser extension** is in `extension/`. Load it as an unpacked extension in Chromium, Chrome or Edge, open an HTTP(S) page, and select the extension. Point it to your Horizon OS URL and confirm the entry in the capture dialog.

## Source and verification

- `AGENTS.md`, `SKILLS.md`, and `docs/MASTER_PROMPT.md` describe the project workflow.
- `docs/ROADMAP.md`, `docs/SPATIAL_UI.md`, and the original report in `docs/reference/` describe the design and scope.
- `docs/TASKS.md` records implemented flows and validation limits.
- Run `npm run build` from `frontend` and `.venv/bin/python -m unittest discover -s tests -v` from `backend`.
