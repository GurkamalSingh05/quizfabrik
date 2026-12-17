#!/bin/sh
# Run once from the repository root, after enabling Neo4j.
set -eu
umask 077
mkdir -p .runtime
key=.runtime/quiz-mcp.key
if [ -e "$key" ]; then echo "MCP key already exists. Keep the existing credential."; exit 1; fi
docker exec quizfabrik-n8n-1 sh -ec 'test -n "$MEMORY_AUTH" && test -r /imports/07_MCP.json'
python3 -c 'import secrets; print(secrets.token_hex(32))' > "$key"
python3 -c 'import json,sys; print(json.dumps([dict(id="QuizMemoryBearer07",name="Quiz MCP",type="httpBearerAuth",data=dict(token=sys.stdin.read().strip()))]))' < "$key" |
docker exec -i quizfabrik-n8n-1 sh -ec '
  file=$(mktemp)
  trap "rm -f $file" EXIT
  cat > "$file"
  n8n import:credentials --input="$file"
  n8n import:workflow --input=/imports/07_MCP.json
  n8n publish:workflow --id=Quiz07'
