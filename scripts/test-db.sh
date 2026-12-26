#!/usr/bin/env bash
# Runs the integration test against a throwaway PostgreSQL container.
set -euo pipefail
cd "$(dirname "$0")/.."
name=stative-boards-test-db
port=${TEST_DB_PORT:-55432}
docker rm -f "$name" >/dev/null 2>&1 || true
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
docker run -d --name "$name" -p "127.0.0.1:$port:5432" \
  -e POSTGRES_PASSWORD=test -e POSTGRES_DB=boards postgres:17-alpine >/dev/null
until docker exec "$name" pg_isready -h 127.0.0.1 -U postgres -d boards >/dev/null 2>&1; do sleep 0.5; done
export DATABASE_URL="postgres://postgres:test@127.0.0.1:$port/boards"
export BETTER_AUTH_SECRET=test-secret-only-for-the-throwaway-database
export BETTER_AUTH_URL=http://localhost:3004
export DATABASE_POOL_LIMIT=8
npx tsx scripts/migrate.ts
npx tsx tests/integration.ts
