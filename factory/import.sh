#!/bin/sh
set -eu
docker compose -p quizfabrik stop n8n
docker compose -p quizfabrik run --rm n8n import:workflow --separate --input=/imports/
