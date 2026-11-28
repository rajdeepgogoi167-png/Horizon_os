---
name: offline-sync
description: Implement Phase 2 PWA caching and offline inbox synchronization.
---
# Offline Sync

Confirm Phase 2 is approved. Use Dexie outbox, client UUIDs and server idempotency. Retry transient failures with backoff, retain permanent errors for review, scope local data by user and clear on logout. Test disconnect, reconnect, duplicate replay and expired sessions.
