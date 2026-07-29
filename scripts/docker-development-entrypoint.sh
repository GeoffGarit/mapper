#!/bin/sh

set -eu

LOCK_MARKER="node_modules/.mapperjs-package-lock.json"

if ! cmp -s package-lock.json "$LOCK_MARKER"; then
  echo "package-lock.json changed; synchronizing container dependencies..."
  npm ci
  cp package-lock.json "$LOCK_MARKER"
fi

npm run db:generate

exec npm run dev
