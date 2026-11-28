# Security checklist
- Argon2id password hashing, secure HttpOnly SameSite cookies in production, CSRF protection, expiry and session revocation strategy.
- Authorize every query/mutation and linked resource; test two-user isolation.
- Rate-limit login, search and metadata fetching; reject unsafe URL schemes, private/reserved IPs and unsafe redirects; limit response size and timeout.
- Sanitize rendered note content, validate uploads if added, avoid secrets in logs.
- Keep credentials in environment or secret store; never commit them. Use least privilege and synthetic development data.
- Test backups and restores before production.
