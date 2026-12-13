#!/bin/sh
set -eu
set -a
. ./.env
set +a
docker compose -p quizfabrik up -d
exec python3 -u factory/runner.py
