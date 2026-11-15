#!/usr/bin/env bash
set -Eeuo pipefail

BACKEND_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APPS_DIR="$BACKEND_DIR/apps"

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required to install Node.js service dependencies." >&2
  exit 1
fi

if ! command -v uv >/dev/null 2>&1; then
  echo "uv is required to install FastAPI service dependencies." >&2
  exit 1
fi

shopt -s nullglob
node_apps=()
python_apps=()

for app_dir in "$APPS_DIR"/*/; do
  [[ -d "$app_dir" ]] || continue

  if [[ -f "$app_dir/package.json" && -f "$app_dir/package-lock.json" ]]; then
    node_apps+=("$app_dir")
  fi

  if [[ -f "$app_dir/pyproject.toml" && -f "$app_dir/uv.lock" ]]; then
    python_apps+=("$app_dir")
  fi
done

if ((${#node_apps[@]} == 0 && ${#python_apps[@]} == 0)); then
  echo "No apps with supported dependency lockfiles found in $APPS_DIR." >&2
  exit 1
fi

for app_dir in "${node_apps[@]}"; do
  app_name="$(basename "$app_dir")"
  echo "=== Installing Node.js dependencies: $app_name ==="
  (cd "$app_dir" && npm ci --omit=dev)
done

for app_dir in "${python_apps[@]}"; do
  app_name="$(basename "$app_dir")"
  echo "=== Installing Python dependencies: $app_name ==="
  (cd "$app_dir" && uv sync --locked --no-dev)
done

echo "Deployment dependencies installed successfully."
