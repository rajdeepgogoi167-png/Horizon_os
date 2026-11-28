# Testing and acceptance
- Unit: pytest/Vitest for validation, URL normalization, backlinks, recurrence when implemented.
- Integration: PostgreSQL Testcontainers, migration tests, authorization across two users, search ranking, cascade behavior.
- E2E: Playwright for daily triage, capture, project navigation, search, export, keyboard and mobile flows. MCP browser inspection complements but does not replace automated tests.
- Security: CSRF, XSS, SSRF including redirects/DNS changes, rate limiting, owner isolation, secret handling; OWASP ZAP/Bandit as appropriate.
- Spatial: click/keyboard/touch parity, collision behavior, 2D fallback, reduced motion, audio consent, camera recovery, memory cleanup, load and frame-time measurements. Test real browser/GPU; do not claim 60fps from screenshots.
- Report targets: UI transitions 100ms, search API 150ms up to 50k records, 50ms search query target, 60fps spatial target; define device, dataset, percentile and measurement method before treating as acceptance guarantees.
- Run relevant lint/typecheck/build/test commands from actual manifests. Record results, skipped tests, environment and blockers in TASKS.md. No invented pass results.
