#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PASS_COUNT=0
WARN_COUNT=0
FAIL_COUNT=0

pass() {
  echo "[PASS] $1"
  PASS_COUNT=$((PASS_COUNT + 1))
}

warn() {
  echo "[WARN] $1"
  WARN_COUNT=$((WARN_COUNT + 1))
}

fail() {
  echo "[FAIL] $1"
  FAIL_COUNT=$((FAIL_COUNT + 1))
}

check_command() {
  local cmd="$1"
  if command -v "$cmd" >/dev/null 2>&1; then
    pass "$cmd is installed"
  else
    fail "$cmd is not installed"
  fi
}

check_node_version() {
  if ! command -v node >/dev/null 2>&1; then
    fail "node is not installed"
    return
  fi

  local version
  version="$(node -v | sed 's/^v//')"
  local major
  major="${version%%.*}"

  if [[ "$major" -ge 20 ]]; then
    pass "Node version is compatible: v$version"
  else
    fail "Node version v$version is too old. Use Node 20+"
  fi
}

check_env_file() {
  if [[ -f .env.local ]]; then
    pass ".env.local exists"
  else
    fail ".env.local is missing (copy .env.example to .env.local)"
    return
  fi

  local required_vars=(
    DATABASE_URL
    DIRECT_URL
    AUTH_SECRET
    AUTH_GOOGLE_ID
    AUTH_GOOGLE_SECRET
    AUTH_GITHUB_ID
    AUTH_GITHUB_SECRET
  )

  local missing_required=0
  for var_name in "${required_vars[@]}"; do
    if grep -Eq "^${var_name}=.+" .env.local; then
      pass "${var_name} is set"
    else
      fail "${var_name} is missing in .env.local"
      missing_required=1
    fi
  done

  if [[ "$missing_required" -eq 1 ]]; then
    warn "Some required env vars are missing"
  fi
}

check_dependencies() {
  if [[ -d node_modules ]]; then
    pass "Dependencies appear installed (node_modules exists)"
  else
    warn "node_modules missing. Run: npm install"
  fi
}

check_prisma_schema() {
  if [[ -f prisma/schema.prisma ]]; then
    pass "Prisma schema found"
  else
    fail "Missing prisma/schema.prisma"
  fi
}

check_core_files() {
  local files=(
    "app/(dashboard)/profile/page.tsx"
    "app/api/profile/route.ts"
    "lib/validations/profile.ts"
    "store/profileStore.ts"
    "prisma/schema.prisma"
    "docs/DEVELOPER_ONBOARDING.md"
  )

  local missing=0
  for f in "${files[@]}"; do
    if [[ -f "$f" ]]; then
      pass "Found $f"
    else
      fail "Missing $f"
      missing=1
    fi
  done

  if [[ "$missing" -eq 0 ]]; then
    pass "Core files for onboarding are present"
  fi
}

print_next_steps() {
  echo
  echo "Next steps:"
  echo "1. npm install"
  echo "2. npx prisma generate"
  echo "3. npx prisma migrate deploy"
  echo "4. npm run lint"
  echo "5. npm run host"
}

main() {
  echo "ResumeIQ new developer check"
  echo "Project root: $ROOT_DIR"
  echo

  check_command node
  check_command npm
  check_node_version
  check_env_file
  check_dependencies
  check_prisma_schema
  check_core_files

  echo
  echo "Summary:"
  echo "PASS=$PASS_COUNT WARN=$WARN_COUNT FAIL=$FAIL_COUNT"

  if [[ "$FAIL_COUNT" -gt 0 ]]; then
    echo "Status: not ready"
    print_next_steps
    exit 1
  fi

  echo "Status: ready for development"
  print_next_steps
}

main
