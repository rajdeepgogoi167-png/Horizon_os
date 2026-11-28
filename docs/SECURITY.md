# Security checklist
- Argon2id password hashing, secure HttpOnly SameSite cookies in production, CSRF protection, expiry and session revocation strategy.
- Authorize every query/mutation and linked resource; test two-user isolation.
- Production account registration is closed unless `HORIZON_ALLOW_SIGNUP=1`. Login is rate-limited per client address and endpoint and locks an email for 15 minutes after five failed attempts; both controls are process-local. Trust forwarded client addresses only from the configured reverse-proxy range. Reject unsafe URL schemes, private/reserved IPs and unsafe redirects; limit response size and timeout.
- Sanitize rendered note content, validate uploads if added, avoid secrets in logs.
- Keep credentials in environment or secret store; never commit them. Use least privilege and synthetic development data.
- Daily PostgreSQL dumps are verified and retained for 14 days by default; set `HORIZON_BACKUP_KEEP_DAYS` to change retention. Test backups and restores before production.
