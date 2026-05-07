# Assessment Summary

Quick overview of what I've built and where everything lives.

## Task 1: Test Strategy

See `docs/TEST_STRATEGY.md`. Covers what I'm testing, the risks I identified, which tests I automated vs what I'd keep manual, edge cases per area, and my test pyramid breakdown.

## Task 2: Automation (75 tests, all passing)

I went with Playwright's API testing capabilities — no browser needed for this since it's all API-based, but I get Playwright's solid test runner, parallel execution, and reporting for free.

**Test breakdown:**

- `tests/e2e/order-flow.spec.js` — 3 tests covering the full login → order → pay → confirm journey
- `tests/integration/auth.spec.js` — 11 tests for login success/failure, token handling, logout
- `tests/integration/orders.spec.js` — 13 tests for order CRUD, validation, authorization
- `tests/integration/payments.spec.js` — 12 tests for success, declined cards, timeouts, edge cases
- `tests/db-validation/data-consistency.spec.js` — 10 tests for DB consistency
- `tests/unit/validators.spec.js` — 21 pure function tests (no server needed)

**How it's organized:**

Each API domain gets its own service class (`src/services/`) — keeps test code clean and avoids repeating HTTP boilerplate everywhere. Test data is centralized in one file so I can update credentials or product info in one place. Custom assertion helpers handle the repetitive checks (order structure, payment structure, etc).

The mock server (`mock-server/server.js`) is a small Express app with in-memory state. It simulates auth, orders, payments, and even exposes "DB inspection" endpoints so I can validate data consistency without needing an actual database.

## Task 3: Database Validation

I built a `DatabaseService` that hits dedicated `/api/db/*` endpoints on the mock server — these simulate what you'd normally do with direct SQL queries against the database. The tests verify:

- Orders actually land in the DB after the API responds
- Status changes from "pending_payment" to "confirmed" after payment
- Payment amounts match what the order total was
- Stock quantities get decremented by the right amount
- The paymentId on the order record actually points to a real payment

In a real system, I'd swap the HTTP calls in `DatabaseService` for actual pg/mysql2 queries — the test logic stays the same.

## Task 4: CI/CD

`.github/workflows/test.yml` — GitHub Actions workflow that runs on push/PR. Tests against Node 18 and 20 (matrix), runs suites in order (unit → integration → e2e → db), uploads the Playwright HTML report as an artifact so you can download and inspect failures.

## Task 5: AI Testing

See `docs/AI_TESTING_THOUGHT_PROCESS.md` for my full answer on testing non-deterministic systems and the challenges vs traditional testing.
