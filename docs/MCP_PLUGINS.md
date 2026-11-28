# MCP, plugins and editor extensions
MCP servers expose tools to Codex; npm libraries ship in the app; IDE extensions are optional editing aids. Avoid installing duplicate plugin/MCP integrations. The commands below are setup candidates from our discussion, not locally tested; verify current upstream instructions before running.

| Tool | Role | Timing |
|---|---|---|
| [Context7](https://context7.com/docs/resources/all-clients) | version-specific docs | Start |
| [shadcn MCP](https://ui.shadcn.com/docs/mcp) | component discovery | Start |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | browser inspection and interaction | Start |
| [Blender MCP](https://github.com/ahujasid/mcp-for-blender) | local 3D modeling | Spatial prototype |
| [GitHub MCP](https://github.com/github/github-mcp-server) | issues, PRs, repository workflows | Optional |
| [Figma MCP](https://developers.figma.com/) | design handoff | Optional |
| [Sentry](https://docs.sentry.io/) | production debugging | Later |
| PostgreSQL MCP | read-only database inspection | Later; choose vetted implementation |

## Codex CLI examples
```powershell
codex mcp add context7 -- npx -y @upstash/context7-mcp
codex mcp add shadcn -- npx -y shadcn@latest mcp
codex mcp add playwright -- npx -y @playwright/mcp@latest --isolated
codex mcp list
```
Use app settings or merge reviewed entries into Codex config if preferred. Do not replace the global config. Check each connection independently. Pin versions after verification; `@latest` is convenient for discovery but not reproducible. Review packages before execution.

## Blender MCP
Install Blender from https://www.blender.org/download/ and optionally uv with `winget install --id=astral-sh.uv -e`. This is a community integration, not an official Blender plugin. Follow the repository's current instructions to install its Blender add-on, enable it, start the local connection and register the server. A commonly documented server command is `uvx blender-mcp`; verify the exact package and add-on procedure against the linked repository (do not assume `mcp-for-blender install-addon` is valid).
```powershell
codex mcp add blender -- uvx blender-mcp
codex mcp list
```
Keep the connection local, use disposable scenes, save backups and review actions. No remote exposure or arbitrary third-party scripts. Blender is optional for procedural prototypes.

## Optional editor extensions
ESLint, Prettier, Tailwind CSS IntelliSense, Python, Ruff, Error Lens, GitLens, Docker/Container Tools, SQLTools + PostgreSQL driver, Thunder Client, Playwright Test, YAML. Install only if using an editor that supports them. Codex does not require these to run builds/tests.

## Workspace inventory · 27 November 2026

| Integration | Observed status |
|---|---|
| Context7 | Connected through the app. Vite documentation lookup returned results. |
| shadcn | MCP absent from the CLI inventory. The official Card registry item was fetched and added locally. |
| Playwright | MCP absent from the CLI inventory. The Playwright package is available in the runtime. |
| Blender | Blender 4.3.2 is present. Blender MCP is unconfigured and belongs to the spatial milestone. |
| Figma / GitHub | Figma tools are available. GitHub is optional and this repository has no remote. |
| PostgreSQL MCP / Sentry | Deferred to the milestones that require them. |

No servers were registered. The managed workspace `.codex` directory rejected new files. A copy of the archived example is at `docs/reference/codex/config.toml.example`. The portable project archive includes it at the original `.codex/config.toml.example` path.
