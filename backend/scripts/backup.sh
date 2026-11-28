#!/bin/sh
set -eu
umask 077
while true; do
  name="/backups/horizon-$(date -u +'%Y%m%dT%H%M%SZ').dump"
  if pg_dump --format=custom --file="$name.partial" && pg_restore --list "$name.partial" >/dev/null; then
    mv "$name.partial" "$name"
    echo "Backup verified at $name"
  else
    rm -f "$name.partial"
    echo "Backup failed" >&2
  fi
  find /backups -maxdepth 1 -name 'horizon-*.dump' -mtime +"${HORIZON_BACKUP_KEEP_DAYS:-14}" -delete
  sleep 86400
done
