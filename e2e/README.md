# Frontend + API integration tests

Playwright drives the **Next.js UI** against the **live Rust API**, exercising the same workflows players use: register → quiz → submit → spin.

## Prerequisites

1. **API** (`powerupgameon_api`) on port 4000:
   ```bash
   cd ../powerupgameon_api && cargo run
   ```
2. **Frontend** on port 3000:
   ```bash
   npm run dev
   ```
3. Campaign with questions and prizes (default slug: `default`).
4. For stress runs, set `RATE_LIMIT_ENABLED=false` in the API `.env`.
5. Challenge window must be **open** for the test campaign.

## Quick start

```bash
# Integration smoke (4 tests)
npm run test:e2e:smoke

# Stress: 10 parallel browsers × 2 iterations + registration flood
npm run test:e2e:stress

# Or use the runner (saves logs under e2e-results/)
bash e2e/run-e2e.sh smoke
bash e2e/run-e2e.sh stress
bash e2e/run-e2e.sh all
```

## Environment variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `BASE_URL` | `http://localhost:3000` | Next.js app |
| `API_URL` | `http://localhost:4000/api` | Rust API |
| `CAMPAIGN_SLUG` | `default` | Campaign under test |
| `ADMIN_TOKEN` | (auto from Firebase script) | Resolve correct quiz answers |
| `E2E_PROFILE` | `smoke` | `smoke` or `stress` (worker/timeouts) |
| `E2E_CONCURRENT_PLAYERS` | `10` | Parallel full flows (stress) |
| `E2E_STRESS_ITERATIONS` | `2` | Repeat count per stress profile |
| `E2E_REGISTRATION_FLOOD` | `8` | Parallel registration attempts |
| `E2E_SKIP_HEALTH_CHECK` | — | Set `1` to skip global stack check |

## What is covered

| Suite | File | Coverage |
|-------|------|----------|
| Integration | `integration/player-workflow.spec.ts` | Full happy path, CSRF, session slug |
| Integration | `integration/api-ui-contract.spec.ts` | Health, payload shape, no `correctIndex` leak |
| Stress | `stress/concurrent-players.spec.ts` | N parallel register→spin journeys |
| Stress | `stress/registration-flood.spec.ts` | Rapid UI registrations (429/409 handling) |

Complements **k6** API stress tests in `powerupgameon_api/stress-tests/` — k6 hits endpoints directly; Playwright validates React, geolocation, CSRF cookies, and navigation.

## Correct answers

With `ADMIN_TOKEN`, tests fetch `/questions/admin/full` and select the right options for 100% score. Without it, tests pick option `A` (index 0) — only works if your campaign’s correct answers are all index 0.

```bash
export ADMIN_TOKEN=$(bash ../powerupgameon_api/stress-tests/get-admin-token.sh)
npm run test:e2e:smoke
```
