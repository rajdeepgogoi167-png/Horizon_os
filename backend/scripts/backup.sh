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
  sleep 86400
done
