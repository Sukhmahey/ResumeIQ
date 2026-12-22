#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://127.0.0.1:11434}"
STARTED_OLLAMA=0
OLLAMA_PID=""
OLLAMA_LOG="${TMPDIR:-/tmp}/resumeiq-ollama.log"

read_env_var() {
  local key="$1"
  local file="$2"
  local line=""

  if [[ -f "$file" ]]; then
    line="$(grep -E "^${key}=" "$file" | tail -n 1 || true)"
    if [[ -n "$line" ]]; then
      printf '%s' "${line#*=}"
    fi
  fi
}

resolve_model() {
  local model="${QWEN_MODEL:-}"

  if [[ -z "$model" ]]; then
    model="$(read_env_var QWEN_MODEL .env.local)"
  fi
  if [[ -z "$model" ]]; then
    model="$(read_env_var QWEN_MODEL .env)"
  fi

  printf '%s' "${model:-qwen3:4b}"
}

ollama_ready() {
  curl -sf "${OLLAMA_BASE_URL}/api/tags" >/dev/null 2>&1
}

model_installed() {
  local model="$1"
  ollama list | awk 'NR > 1 { print $1 }' | grep -qx "$model"
}

cleanup() {
  if [[ "$STARTED_OLLAMA" -eq 1 && -n "$OLLAMA_PID" ]]; then
    kill "$OLLAMA_PID" >/dev/null 2>&1 || true
    wait "$OLLAMA_PID" >/dev/null 2>&1 || true
  fi
}

trap cleanup EXIT INT TERM

MODEL="$(resolve_model)"

if ! command -v ollama >/dev/null 2>&1; then
  echo "Ollama is not installed. Install it from https://ollama.com and retry."
  exit 1
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required to check the local Ollama server."
  exit 1
fi

if ollama_ready; then
  echo "Ollama is already running at ${OLLAMA_BASE_URL}"
else
  echo "Starting Ollama..."
  ollama serve >"$OLLAMA_LOG" 2>&1 &
  OLLAMA_PID=$!
  STARTED_OLLAMA=1

  for _ in $(seq 1 50); do
    if ollama_ready; then
      break
    fi
    sleep 0.2
  done

  if ! ollama_ready; then
    echo "Ollama failed to start. See ${OLLAMA_LOG}"
    exit 1
  fi

  echo "Ollama is ready at ${OLLAMA_BASE_URL}"
fi

if ! model_installed "$MODEL"; then
  echo "Pulling ${MODEL}..."
  ollama pull "$MODEL"
fi

echo "Loading ${MODEL}..."
curl -sf "${OLLAMA_BASE_URL}/api/generate" \
  -H "Content-Type: application/json" \
  -d "{\"model\":\"${MODEL}\",\"keep_alive\":\"30m\"}" >/dev/null

echo "Starting Next.js dev server..."
npx next dev "$@"
