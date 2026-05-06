# Test Strategy: Order Management System (OMS)

## 1. Test Scope

### In Scope
| Area | What We Test | Why |
|------|-------------|-----|
| **Authentication** | Login with valid/invalid credentials, session handling | Entry point — blocks all downstream flows if broken |
| **Order Creation** | Product selection, cart operations, order placement | Core business transaction |
| **Payment Processing** | Successful payment, declined cards, timeout handling | Revenue-critical; highest risk of data inconsistency |
| **Order Confirmation** | Order ID generation, status transitions, response integrity | End-user trust; data correctness |
| **Data Validation** | API response schema, DB consistency, field-level accuracy | Prevents silent data corruption |

### Out of Scope
- UI/UX visual testing (no frontend in this API-driven OMS)
- Performance/load testing (separate engagement)
- Third-party payment gateway internals

---

## 2. Risk Analysis

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Payment succeeds but order not created (data mismatch) | Medium | **Critical** | DB validation after payment; idempotency checks |
| Race condition on concurrent orders | Medium | High | Unique order ID assertions; sequential test isolation |
| Auth token expiry mid-flow | Low | High | Token refresh tests; session timeout scenarios |
| Invalid data accepted by API (no validation) | Medium | Medium | Negative input tests; boundary value analysis |
| Network timeout during payment | Low | Critical | Retry logic validation; partial state checks |

---

## 3. Automation vs Manual

| Automated | Manual |
|-----------|--------|
| Login flow (valid + invalid) | Exploratory testing on edge UX flows |
| End-to-end order creation | Usability of error messages |
| Payment success + failure scenarios | Cross-browser visual spot checks |
| API response schema validation | Security penetration testing |
| DB consistency checks | Accessibility compliance |
| Regression suite in CI/CD | |

**Automation Ratio Target:** 85% automated, 15% manual/exploratory

---

## 4. Key Edge Cases

### Authentication
- Empty username/password
- SQL injection in login fields
- Expired or malformed auth token
- Concurrent sessions from same user

### Order Creation
- Order with zero quantity
- Product ID that doesn't exist
- Duplicate order submission (double-click)
- Order with max integer quantity (boundary)
- Empty cart submission

### Payment
- Payment with insufficient funds
- Payment timeout (gateway unresponsive)
- Payment succeeds but confirmation API fails (partial state)
- Negative payment amount
- Currency mismatch

### Data Integrity
- Order total mismatch (sum of items ≠ order total)
- Order status not updated after successful payment
- Orphaned payment records (no matching order)

---

## 5. Test Pyramid Approach

```
        ╱  E2E Tests  ╲          (~10%) - Full flow: Login → Order → Pay → Confirm
       ╱───────────────╲
      ╱  Integration    ╲        (~30%) - API contract tests, DB validation
     ╱───────────────────╲
    ╱    Unit Tests        ╲      (~60%) - Utility functions, validators, helpers
   ╱─────────────────────────╲
```

| Layer | Count | Focus | Tools |
|-------|-------|-------|-------|
| **Unit** | ~15 tests | Helper functions, data transformers, validators | Playwright Test assertions |
| **Integration** | ~10 tests | API endpoint contracts, request/response validation | Playwright API testing |
| **E2E** | ~5 tests | Complete user journeys across services | Playwright full flow |

---

## 6. Test Environments

| Environment | Purpose |
|-------------|---------|
| Local | Developer testing with mocked APIs |
| CI (GitHub Actions) | Automated regression on every push |
| Staging | Pre-production validation with real-like data |

---

## 7. Exit Criteria

- All critical path tests pass (login → order → payment → confirmation)
- Zero critical/high severity bugs open
- API response times < 2 seconds
- Data consistency validated between API responses and DB state
