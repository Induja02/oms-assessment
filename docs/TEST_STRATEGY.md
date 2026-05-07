# Test Strategy: Order Management System (OMS)

## 1. What I'm Testing (and Why)

The core flow here is straightforward: **Login → Create Order → Pay → Get Confirmation**. But the devil is in the details — especially around payment handling and data consistency.

**In scope:**

- **Authentication** — This gates everything. If login is broken, nothing else works. I'm covering valid logins, invalid credentials, token lifecycle, and session handling.
- **Order creation** — The main business transaction. Validating item selection, quantity checks, stock availability, price calculations, and the order record itself.
- **Payment processing** — This is where the money is (literally). Highest risk area. I'm testing successful payments, declined cards, gateway timeouts, and making sure the order state stays consistent no matter what happens.
- **Order confirmation & data integrity** — Making sure what the user sees matches what's actually in the database. No silent corruption.

**Out of scope for this engagement:**

- UI/visual testing (this is API-only, no frontend)
- Load/performance testing
- Internal workings of the payment gateway itself

---

## 2. Risks I'm Watching For

The scariest scenario in any OMS is a payment going through but the order not getting updated — the customer gets charged and sees nothing. That's the #1 thing I'm validating against.

Other key risks:
- **Data mismatch after payment** — Payment succeeds but order stays in "pending". I validate DB state after every payment action.
- **Race conditions** — Two orders hitting the same stock simultaneously. I'm asserting unique order IDs and checking stock deduction accuracy.
- **Token expiry mid-flow** — User logs in, takes time filling cart, token expires when they try to pay. Covered with auth edge cases.
- **API accepting garbage data** — No validation on the backend means bad data gets persisted. I'm throwing every kind of invalid input I can think of at each endpoint.
- **Network issues during payment** — Gateway times out, what happens to the order? Does it stay in limbo forever? Testing this with the timeout simulation.

---

## 3. What Gets Automated vs Manual

**Automated (this repo):**
- All login scenarios (valid + invalid + edge cases)
- Full end-to-end order flow
- Payment success and every failure mode
- API response structure validation
- DB consistency checks after each operation
- Regression suite that runs in CI on every push

**Would keep manual:**
- Exploratory testing around edge UX patterns
- Checking if error messages actually make sense to a user
- Security pen testing (automated tools have limits here)
- Accessibility — needs human judgment

I'd target roughly 85% automated coverage on this system. The 15% manual is for things that need human judgment or are too expensive to automate for the value they provide.

---

## 4. Edge Cases 

**Authentication:**
- Empty email or password fields
- SQL injection attempts in login (should be handled gracefully, not crash)
- Using an expired or garbage token
- Logging out and trying to reuse the old token

**Orders:**
- Zero or negative quantity
- Product IDs that don't exist
- Ordering more than what's in stock
- Empty cart submission
- Checking that order totals actually add up (floating point math is tricky)

**Payments:**
- Card declined (insufficient funds)
- Gateway timeout — what state does the order end up in?
- Trying to pay for the same order twice (idempotency)
- Paying for someone else's order (should be blocked)
- Missing required fields

**Data integrity:**
- Sum of line items ≠ order total (calculation bugs)
- Order status not flipping to "confirmed" after successful payment
- Payment record exists but no matching order (orphan)

---

## 5. Test Pyramid

I'm following a standard pyramid here. Most of the heavy lifting is at the unit and integration level — fast, stable, and cheap to run. E2E tests are expensive to maintain so I keep those focused on the critical happy path and a couple of failure scenarios.

```
         /  E2E (3 tests)  \           Full flows across all services
        /────────────────────\
       / Integration (35 tests) \      Individual API contracts
      /──────────────────────────\
     /    Unit (21 tests)          \    Pure logic, no I/O
    /────────────────────────────────\
```

- **Unit** — Validators, calculators, format checks. These run in milliseconds, no server needed.
- **Integration** — Each API endpoint tested in isolation. Auth, orders, payments separately. This is where most of my coverage lives.
- **E2E** — The full journey. Login, create order, pay, confirm. I keep these minimal because they're the slowest and most brittle layer.

---

## 6. Environments

- **Local** — Mock server with in-memory DB. Fast iteration, no external dependencies.
- **CI (GitHub Actions)** — Runs on every push. Matrix testing against Node 18 and 20. Catches regressions before merge.
- **Staging** (if available) — Would run a subset of integration + E2E against real-like data before production deploy.

---

## 7. When Are We Done?

- Full critical path passes: login → order → payment → confirmation
- No open critical or high-severity bugs
- API response times under 2 seconds (not load tested, but basic sanity)
- Database state is consistent with API responses across all tested scenarios
