#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

start_backend() {
  cd "$ROOT/backend"
  [ -d .venv ] || python3 -m venv .venv
  source .venv/bin/activate
  pip install -q -r requirements.txt
  uvicorn app.main:app --reload --port 8000
}

start_frontend() {
  cd "$ROOT/frontend"
  npm install
  npm run dev
}

case "${1:-all}" in
  backend) start_backend ;;
  frontend) start_frontend ;;
  *)
    echo "Run in two terminals:"
    echo "  ./scripts/dev.sh backend"
    echo "  ./scripts/dev.sh frontend"
    ;;
esac
