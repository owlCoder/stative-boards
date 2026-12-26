#!/usr/bin/env bash
# Browser tests of the main flows against a production build and a throwaway database.
set -euo pipefail
cd "$(dirname "$0")/.."
name=stative-boards-e2e-db
db_port=${TEST_DB_PORT:-55433}
app_port=${TEST_APP_PORT:-3105}
server=
cleanup() {
  [ -n "$server" ] && kill "$server" 2>/dev/null || true
  docker rm -f "$name" >/dev/null 2>&1 || true
}
trap cleanup EXIT
docker rm -f "$name" >/dev/null 2>&1 || true
docker run -d --name "$name" -p "127.0.0.1:$db_port:5432" \
  -e POSTGRES_PASSWORD=test -e POSTGRES_DB=boards postgres:17-alpine >/dev/null
until docker exec "$name" pg_isready -h 127.0.0.1 -U postgres -d boards >/dev/null 2>&1; do sleep 0.5; done
export DATABASE_URL="postgres://postgres:test@127.0.0.1:$db_port/boards"
export BETTER_AUTH_SECRET=test-secret-only-for-the-throwaway-database
export BETTER_AUTH_URL="http://localhost:$app_port"
export NEXT_TELEMETRY_DISABLED=1
# The test itself listens here and reads the password reset email.
export SMTP_HOST=127.0.0.1
export SMTP_PORT=${TEST_SMTP_PORT:-2525}
export SMTP_FROM="Stative Boards <boards@example.com>"
npx tsx scripts/migrate.ts
[ -n "${SKIP_BUILD:-}" ] || npx next build
node_modules/.bin/next start -p "$app_port" &
server=$!
until curl -sf "http://localhost:$app_port/api/health" >/dev/null; do sleep 0.5; done
npx playwright test "$@"
