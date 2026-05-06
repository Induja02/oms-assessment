# Order Management System (OMS) - Test Automation Assessment

End-to-end test automation framework for a simplified Order Management System covering the flow:
**Login → Create Order → Process Payment → Order Confirmation**

## Project Structure

```
oms-assessment/
├── mock-server/
│   └── server.js                    # Express.js mock OMS server (auth, orders, payments, DB)
├── src/
│   ├── services/
│   │   ├── AuthService.js           # Authentication API abstraction
│   │   ├── OrderService.js          # Order API abstraction
│   │   ├── PaymentService.js        # Payment API abstraction
│   │   ├── ProductService.js        # Product API abstraction
│   │   └── DatabaseService.js       # DB validation service (simulates direct DB access)
│   └── utils/
│       ├── testData.js              # Centralized test data (users, products, cards)
│       └── assertions.js            # Custom reusable assertion helpers
├── tests/
│   ├── e2e/
│   │   └── order-flow.spec.js       # Full end-to-end flow tests
│   ├── integration/
│   │   ├── auth.spec.js             # Authentication API tests
│   │   ├── orders.spec.js           # Order API tests
│   │   └── payments.spec.js         # Payment API tests
│   ├── db-validation/
│   │   └── data-consistency.spec.js # Database consistency validation
│   └── unit/
│       └── validators.spec.js       # Pure function unit tests
├── docs/
│   ├── TEST_STRATEGY.md             # Task 1: Test strategy document
│   └── AI_TESTING_THOUGHT_PROCESS.md # Task 5: AI testing answers
├── .github/workflows/
│   └── test.yml                     # Task 4: GitHub Actions CI/CD config
├── playwright.config.js             # Playwright configuration
├── package.json                     # Dependencies and scripts
└── README.md                        # This file
```

## Quick Start

### Prerequisites
- Node.js >= 18
- npm >= 8

### Setup

```bash
# Clone the repository
git clone <repo-url>
cd oms-assessment

# Install dependencies
npm install

# Install Playwright
npx playwright install
```

### Run Tests

```bash
# Run ALL tests (starts mock server automatically)
npm test

# Run specific test suites
npm run test:unit           # Unit tests (no server needed)
npm run test:integration    # API integration tests
npm run test:e2e            # End-to-end flow tests
npm run test:db             # Database validation tests

# Run in headed mode (visible browser)
npm run test:headed

# View HTML report after test run
npm run test:report
```

### Run Mock Server Standalone

```bash
# Start the OMS mock server on port 3001
npm run mock:server

# Health check
curl http://localhost:3001/api/health
```

## Test Coverage Summary

| Suite | Tests | Focus |
|-------|-------|-------|
| **E2E** | 3 | Complete login → order → payment → confirmation flow |
| **Integration: Auth** | 11 | Login success/failure, token management, session handling |
| **Integration: Orders** | 13 | Order creation, validation, retrieval, authorization |
| **Integration: Payments** | 9 | Payment success, declined cards, timeouts, duplicate payments |
| **DB Validation** | 10 | Data consistency between API and database |
| **Unit** | 20+ | Business logic validators, calculators, format checks |

## Mock Server API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | No | Login with email/password |
| POST | `/api/auth/logout` | Yes | Logout and invalidate token |
| GET | `/api/products` | Yes | List all products |
| GET | `/api/products/:id` | Yes | Get product by ID |
| POST | `/api/orders` | Yes | Create a new order |
| GET | `/api/orders` | Yes | List user's orders |
| GET | `/api/orders/:orderId` | Yes | Get specific order |
| POST | `/api/payments` | Yes | Process payment |
| GET | `/api/db/orders/:orderId` | No | Direct DB record (for validation) |
| GET | `/api/db/payments/:orderId` | No | Direct DB payment records |
| GET | `/api/db/products/:id` | No | Direct DB product record |
| GET | `/api/health` | No | Server health check |

### Payment Simulation Logic

| Card Ending | Result |
|-------------|--------|
| Any (default) | Success (200) |
| `0000` | Declined (402) |
| `9999` | Gateway Timeout (504) |

## Design Decisions

### Architecture
- **Service Layer Pattern** — Each API domain (auth, orders, payments) has a dedicated service class that encapsulates HTTP calls, making tests clean and reusable.
- **Centralized Test Data** — All test data lives in `src/utils/testData.js`, making it easy to update values in one place.
- **Custom Assertions** — Reusable assertion helpers in `src/utils/assertions.js` reduce duplication and improve readability.
- **Mock Server with In-Memory DB** — Simulates a real OMS without external dependencies, enabling fast and reliable tests.

### Test Pyramid
- **Unit (bottom)** — Pure function tests that run instantly, no I/O
- **Integration (middle)** — Individual API endpoint validation
- **E2E (top)** — Full user journey across multiple services
- **DB Validation** — Cross-layer consistency checks

### Why Playwright?
- Native API testing support (`request` fixture) without needing a browser
- Built-in test runner with parallel execution, retries, and reporters
- Same framework for both API and UI testing (extensible)
- Excellent CI/CD integration

## Assumptions

1. The OMS is API-based (no UI frontend to test)
2. Authentication uses Bearer token pattern
3. Payment processing is synchronous (response indicates immediate success/failure)
4. Stock is reserved at order creation time (not at payment time)
5. Each user can only see/manage their own orders
6. The mock server uses in-memory storage (resets on restart)
7. Database validation is demonstrated through dedicated `/api/db/*` endpoints that simulate direct DB queries

## CI/CD Integration

The `.github/workflows/test.yml` file configures GitHub Actions to:
1. Run on every push to `main`/`develop` and on PRs
2. Test against Node.js 18 and 20
3. Execute all test suites in order: unit → integration → e2e → db
4. Upload HTML reports and JSON results as artifacts
5. Supports manual trigger via `workflow_dispatch`
