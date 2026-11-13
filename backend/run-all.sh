#!/usr/bin/env bash
set -Eeuo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APPS_DIR="$BACKEND_DIR/apps"

if [[ ! -f "$BACKEND_DIR/.env" ]]; then
  echo "Missing $BACKEND_DIR/.env. Copy .env.example to .env and configure it first." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source "$BACKEND_DIR/.env"
set +a

: "${JWT_SECRET:?JWT_SECRET is required in backend/.env}"
: "${MONGO_URI:?MONGO_URI is required in backend/.env}"
: "${MONGODB_URI:?MONGODB_URI is required in backend/.env}"

children=()

start_node() {
  local service="$1"
  local entrypoint="$2"
  shift 2
  echo "Starting $service..."
  (
    cd "$APPS_DIR/$service"
    exec env "$@" node "$entrypoint"
  ) &
  children+=("$!")
}

start_python() {
  local service="$1"
  local port="$2"
  echo "Starting $service..."
  (
    cd "$APPS_DIR/$service"
    exec uv run uvicorn app.main:app --host 127.0.0.1 --port "$port"
  ) &
  children+=("$!")
}

cleanup() {
  trap - TERM INT EXIT
  if ((${#children[@]})); then
    kill "${children[@]}" 2>/dev/null || true
    wait "${children[@]}" 2>/dev/null || true
  fi
}
trap cleanup TERM INT EXIT

start_node registration-service index.js PORT="${REGISTER_PORT:-5001}"
start_node login-service index.js PORT="${LOGIN_PORT:-5002}"
start_node attendance-service server.js PORT="${ATTENDANCE_PORT:-8002}"
start_node notification-service server.js PORT="${NOTIFICATION_PORT:-8005}"
start_node api-gateway server.js PORT="${GATEWAY_PORT:-4000}"

start_python request-service "${REQUEST_PORT:-8000}"
start_python event-service "${EVENT_PORT:-8001}"
start_python library-service "${LIBRARY_PORT:-8003}"
start_python member-service "${MEMBER_PORT:-8004}"

echo "All backend services started. Press Ctrl+C to stop them."
wait -n "${children[@]}"
