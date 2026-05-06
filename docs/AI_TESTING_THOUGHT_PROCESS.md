# Task 5: AI Testing Thought Process

## 1. How would you test a system where outputs are non-deterministic (AI-based)?

### Approach

**a) Define Acceptable Output Boundaries (Not Exact Matches)**
- Instead of asserting `output === "expected"`, define **ranges, constraints, and schemas** that valid outputs must satisfy.
- Example: If an AI recommends products, validate that:
  - Response contains 3–10 items
  - All items exist in the product catalog
  - Items belong to the correct category
  - No duplicates returned

**b) Statistical/Probabilistic Testing**
- Run the same input N times (e.g., 100 runs) and validate:
  - Output stays within expected distribution
  - Confidence scores are within threshold (e.g., > 0.7)
  - No catastrophic failures (offensive content, null responses)

**c) Behavioral Contracts**
- Define invariants that must ALWAYS hold regardless of randomness:
  - Sentiment analysis: positive input → positive score (even if exact value varies)
  - Recommendation: user who bought X should never get X recommended again
  - Summarization: output length < input length

**d) Golden Dataset Testing (Regression Anchors)**
- Maintain a curated set of input/output pairs where the AI model's behavior is well-understood
- Flag deviations beyond a tolerance threshold (e.g., cosine similarity < 0.85)

**e) A/B Testing & Shadow Mode**
- Run new model version alongside current in production
- Compare output distributions — alert on significant drift

**f) Metamorphic Testing**
- Apply known transformations to input and validate output relationship:
  - "Add item to cart" → recommendation should NOT include that item
  - Rephrase the same question → answer meaning should be equivalent

---

## 2. What challenges do you foresee vs traditional testing?

| Challenge | Traditional Testing | AI-Based Testing |
|-----------|-------------------|------------------|
| **Determinism** | Same input → same output (always) | Same input → different outputs each time |
| **Oracle Problem** | Expected output is known | No single "correct" answer — must define acceptability ranges |
| **Test Maintenance** | Tests break when code changes | Tests break when model is retrained (even without code changes) |
| **Debugging Failures** | Stack trace → root cause | Model is a black box — hard to explain WHY output changed |
| **Coverage Metrics** | Line/branch coverage meaningful | Model coverage is undefined — need behavioral coverage |
| **Data Dependency** | Tests independent of training data | Test validity depends on what data the model was trained on |
| **Flakiness** | Usually a bug to fix | Inherent non-determinism — need tolerance thresholds |
| **Performance** | Response time is predictable | Inference time varies with input complexity |
| **Regression** | Binary pass/fail | Gradual quality drift — need continuous monitoring, not just CI gates |

### Key Mitigation Strategies
1. **Snapshot testing with tolerance** — compare outputs using similarity scores, not exact match
2. **Continuous evaluation pipelines** — run eval suites on every model update, not just code changes
3. **Human-in-the-loop validation** — for high-stakes outputs, maintain a review queue
4. **Canary deployments** — gradually roll out model changes and monitor quality metrics
5. **Prompt regression tests** — if using LLMs, version-control prompts and test them like code
