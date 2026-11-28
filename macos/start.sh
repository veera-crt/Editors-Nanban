#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

# Load Homebrew into PATH for Apple Silicon / Intel Macs
if [ -x "/opt/homebrew/bin/brew" ]; then
  eval "$(/opt/homebrew/bin/brew shellenv)"
elif [ -x "/usr/local/bin/brew" ]; then
  eval "$(/usr/local/bin/brew shellenv)"
fi

# Run automatic first-time setup if venv or node_modules is missing
if [ ! -d "$SCRIPT_DIR/backend/venv" ] || [ ! -d "$SCRIPT_DIR/frontend/node_modules" ]; then
  echo "First-time run detected. Running automatic setup..."
  bash "$SCRIPT_DIR/setup.sh"
fi

# Free ports if leftover processes exist
lsof -ti:8000 | xargs kill -9 2>/dev/null || true
lsof -ti:5173 | xargs kill -9 2>/dev/null || true

cleanup() {
  echo ""
  echo "Stopping Editors Nanban..."
  kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null || true
  exit 0
}
trap cleanup INT TERM EXIT

echo "Starting Editors Nanban backend..."
cd "$SCRIPT_DIR/backend"
source venv/bin/activate
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000 >/tmp/editors-nanban-backend.log 2>&1 &
BACKEND_PID=$!

echo "Starting Editors Nanban frontend..."
cd "$SCRIPT_DIR/frontend"
npm run dev -- --port 5173 >/tmp/editors-nanban-frontend.log 2>&1 &
FRONTEND_PID=$!

# Wait until frontend is ready
echo "Waiting for app to start..."
for i in $(seq 1 30); do
  if curl -s http://localhost:5173 >/dev/null 2>&1; then
    break
  fi
  sleep 0.5
done

echo ""
echo "✅ Editors Nanban is running at: http://localhost:5173"
echo "   Keep this window open while using the app. Press Ctrl+C to stop."
open "http://localhost:5173" 2>/dev/null || true

wait "$BACKEND_PID" "$FRONTEND_PID"
