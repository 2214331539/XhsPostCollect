#!/bin/bash

set -u

APP_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$APP_DIR" || exit 1

echo "PostCollect one-click starter"
echo "Project directory: $APP_DIR"
echo

if [ ! -f "./start.sh" ]; then
  echo "Missing ./start.sh. Please keep this file in the project root."
  echo
  echo "Press Enter to close this window."
  read -r _
  exit 1
fi

if [ ! -x "./start.sh" ]; then
  chmod +x "./start.sh" 2>/dev/null || true
fi

./start.sh "$@"
STATUS=$?

echo
echo "Startup process exited with status $STATUS."
echo "Press Enter to close this window."
read -r _

exit "$STATUS"
