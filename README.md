# OMS Test Automation

Test automation for a simplified Order Management System.  
Flow under test: **Login → Create Order → Process Payment → Order Confirmation**

## Setup

```bash
git clone <repo-url>
cd oms-assessment
npm install
npx playwright install
```

## Running Tests

```bash
# Run everything (mock server starts automatically)
npm test

# Or run individual suites
npm run test:unit           # Pure logic tests, no server
npm run test:integration    # API endpoint tests
npm run test:e2e            # Full flow tests
npm run test:db             # DB consistency checks

# Debug / inspect
npm run test:headed         # Visible mode
npm run test:report         # Open HTML report
```

## Project Layout

```
mock-server/server.js        → Express mock server (in-memory DB)
src/services/                → Service classes per API domain (auth, orders, payments, etc.)
src/utils/testData.js        → All test data in one place
src/utils/assertions.js      → Reusable assertion helpers
tests/e2e/                   → End-to-end flow tests
tests/integration/           → Individual API tests (auth, orders, payments)
tests/db-validation/         → Data consistency validation
tests/unit/                  → Pure function tests
docs/                        → Strategy doc + AI testing answers
.github/workflows/test.yml   → CI pipeline config
```

## What's Covered

| Suite | # Tests | What it validates |
|-------|---------|-------------------|
| E2E | 3 | Full journey: login, create order, pay, confirm |
| Auth Integration | 11 | Valid/invalid login, tokens, logout, unauthorized access |
| Order Integration | 13 | Create, retrieve, validation errors, authorization |
| Payment Integration | 12 | Success, declined, timeout, duplicates, cross-user access |
| DB Validation | 10 | API-to-DB consistency, stock deduction, payment records |
| Unit | 21 | Calculators, validators, format checks |

## Mock Server

Starts on port 3001. You can also run it standalone:

```bash
npm run mock:server
curl http://localhost:3001/api/health
```

**Endpoints:** Standard REST — `/api/auth/login`, `/api/orders`, `/api/payments`, etc. All protected routes need a Bearer token from login.

**Payment simulation:** Card ending in `0000` → declined. Card ending in `9999` → gateway timeout. Everything else → success.

The server also exposes `/api/db/*` endpoints that simulate direct database queries — I use these in the DB validation tests to cross-check what the API returned against what's actually stored.

## Why I Built It This Way

**Playwright for API testing** — I picked Playwright because it has solid API testing support via the `request` fixture. No browser overhead, but I get the same test runner, parallel execution, and reporting. If this ever needs UI tests later, same framework scales up.

**Service classes** — Each domain (auth, orders, payments) has its own class that wraps the HTTP calls. Tests stay readable and if an endpoint changes, I fix it in one place.

**Mock server instead of hitting real APIs** — Makes tests fast, repeatable, and doesn't depend on third-party uptime. The in-memory DB resets on restart so tests are isolated.

**Separate DB validation layer** — In real projects I'd use direct SQL queries. Here I simulated it with dedicated endpoints, but the testing pattern (create via API → validate in DB) is the same regardless.

## Assumptions

- This is API-only (no UI to test)
- Bearer token auth
- Payments are synchronous (response = final state)
- Stock gets reserved at order creation, not payment
- Users can only access their own orders
- Mock server resets on restart (no persistent state)

## CI/CD

GitHub Actions (`.github/workflows/test.yml`):
- Triggers on push to main/develop and PRs
- Matrix: Node 18 + 20
- Runs suites in order: unit → integration → e2e → db
- Uploads HTML report as artifact
- Manual trigger supported via workflow_dispatch

## Docs

- `docs/TEST_STRATEGY.md` — Test scope, risks, pyramid, edge cases
- `docs/AI_TESTING_THOUGHT_PROCESS.md` — How I'd approach testing non-deterministic AI systems
- `docs/ASSESSMENT_SUMMARY.md` — Quick task-by-task overview
