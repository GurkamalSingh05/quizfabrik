#!/bin/sh
set -eu
set -a
. ./.env
set +a
if [ -s .runtime/quizfabrik.memory ]; then
  sh factory/memory.sh up -d
else
  docker compose -p quizfabrik up -d
fi
exec python3 -u factory/runner.py
