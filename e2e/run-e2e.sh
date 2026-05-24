#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# PowerUpGameOn — Frontend + API Integration / Stress Tests (Playwright)
#
# Usage:
#   bash e2e/run-e2e.sh [profile]
#
# Profiles:
#   smoke    – integration tests only (default)
#   stress   – parallel UI workflows + registration flood
#   all      – integration + stress
#
# Prerequisites:
#   - API running on :4000 (powerupgameon_api)
#   - Next.js on :3000 (npm run dev)
#   - RATE_LIMIT_ENABLED=false recommended for stress
#   - Campaign "default" (or CAMPAIGN_SLUG) with questions + prizes
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

PROFILE="${1:-smoke}"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

API_URL="${API_URL:-http://localhost:4000/api}"
BASE_URL="${BASE_URL:-http://localhost:3000}"
CAMPAIGN_SLUG="${CAMPAIGN_SLUG:-default}"
export API_URL BASE_URL CAMPAIGN_SLUG

RESULTS_DIR="${ROOT}/e2e-results/$(date +%Y%m%d_%H%M%S)_${PROFILE}"
mkdir -p "$RESULTS_DIR"

echo ""
echo "════════════════════════════════════════════════════"
echo "  PowerUpGameOn E2E — Profile: ${PROFILE}"
echo "  Frontend: ${BASE_URL}"
echo "  API:      ${API_URL}"
echo "  Campaign: ${CAMPAIGN_SLUG}"
echo "  Results:  ${RESULTS_DIR}"
echo "════════════════════════════════════════════════════"
echo ""

# Optional admin token for correct-answer resolution
API_ADMIN_SCRIPT="${ROOT}/../powerupgameon_api/stress-tests/get-admin-token.sh"
if [[ -z "${ADMIN_TOKEN:-}" ]] && [[ -f "$API_ADMIN_SCRIPT" ]]; then
  ADMIN_TOKEN="$(bash "$API_ADMIN_SCRIPT" 2>/dev/null || true)"
  export ADMIN_TOKEN
fi

cd "$ROOT"

case "$PROFILE" in
  smoke)
    export E2E_PROFILE=smoke
    npx playwright test --project=integration \
      --reporter=list,json \
      2>&1 | tee "${RESULTS_DIR}/console.log"
    ;;
  stress)
    export E2E_PROFILE=stress
    export E2E_CONCURRENT_PLAYERS="${E2E_CONCURRENT_PLAYERS:-10}"
    export E2E_STRESS_ITERATIONS="${E2E_STRESS_ITERATIONS:-2}"
    npx playwright test --project=stress \
      --reporter=list,json \
      2>&1 | tee "${RESULTS_DIR}/console.log"
    ;;
  all)
    export E2E_PROFILE=smoke
    npx playwright test --project=integration \
      --reporter=list,json \
      2>&1 | tee "${RESULTS_DIR}/integration.log"
    export E2E_PROFILE=stress
    export E2E_CONCURRENT_PLAYERS="${E2E_CONCURRENT_PLAYERS:-10}"
    export E2E_STRESS_ITERATIONS="${E2E_STRESS_ITERATIONS:-2}"
    npx playwright test --project=stress \
      --reporter=list,json \
      2>&1 | tee "${RESULTS_DIR}/stress.log"
    ;;
  *)
    echo "Unknown profile: ${PROFILE}"
    echo "Available: smoke | stress | all"
    exit 1
    ;;
esac

if [[ -f "${ROOT}/e2e-results/results.json" ]]; then
  cp "${ROOT}/e2e-results/results.json" "${RESULTS_DIR}/results.json"
fi

echo ""
echo "════════════════════════════════════════════════════"
echo "  E2E complete — logs: ${RESULTS_DIR}"
echo "  HTML report: e2e-results/html/index.html"
echo "════════════════════════════════════════════════════"
