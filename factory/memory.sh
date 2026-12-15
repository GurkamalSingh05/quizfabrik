#!/bin/sh
set -eu
umask 077
mkdir -p .runtime
project=${MEMORY_PROJECT:-quizfabrik}
key=".runtime/$project.memory"
if [ ! -s "$key" ]; then
  python3 -c 'import secrets;print(secrets.token_hex(24))' > "$key"
fi
export MEMORY_PASSWORD="$(cat "$key")"
export MEMORY_AUTH="$(printf 'neo4j:%s' "$MEMORY_PASSWORD" | base64 | tr -d '\n')"
exec docker compose -p "$project" -f compose.yaml -f compose.memory.yaml "$@"
