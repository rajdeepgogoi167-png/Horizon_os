---
name: database
description: Design PostgreSQL schema, migrations, indexes and relational queries.
---
# Database

Use SQLAlchemy and Alembic; inspect schema first. Preserve user isolation in foreign relationships, enforce normalized URL uniqueness per user, validate note links and tags, plan indexes and transactions. Review migration SQL and test against disposable PostgreSQL; never run destructive migrations on production.
