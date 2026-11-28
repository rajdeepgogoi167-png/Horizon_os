# Codex-first setup (Windows)
Create or open the repository in Codex. For a new folder only:
```powershell
mkdir Horizon-OS
cd Horizon-OS
git init
```
Extract this kit into the root. If files already exist, compare and merge; do not overwrite source or global configuration. Review `git status`. Check Node, npm, Python, Git and Codex CLI availability (`node -v`, `npm -v`, `python --version`, `git --version`, `codex --version`). Use the current Codex app/IDE settings if CLI is not installed. See MCP_PLUGINS.md for commands. Install only needed tools. Keep `.env` out of Git. Commit the reviewed foundation and use feature branches or small commits. Open docs/MASTER_PROMPT.md to start.

## Reasoning effort (where available)
Extra High: complex architecture and security review; High: database, backend and difficult debugging; Medium/High: frontend; Low/Medium: simple edits; Medium: documentation. Use fresh conversations for major modules, maintaining TASKS.md as handoff. Inspect diffs and browser output yourself. Never grant unrestricted production access.
