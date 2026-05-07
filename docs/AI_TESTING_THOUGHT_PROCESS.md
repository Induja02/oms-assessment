# Task 5: AI Testing Thought Process

## 1. How would you test a system where outputs are non-deterministic (AI-based)?

The biggest shift in mindset here is that you can't do traditional `assertEquals` style assertions. I've worked on a couple of projects where we had ML-based recommendation engines, and the hardest part was convincing the team that "flaky" doesn't mean the same thing when AI is involved.

Here's how I'd approach it:

**Boundary-based validation instead of exact matching**

Rather than checking if the output is exactly what I expect, I'd define what's *acceptable*. For example, if we have an AI that recommends products — I'd check things like: does the response have between 3-10 items? Are all returned product IDs actually valid in our catalog? Are there no duplicates? This way the test is stable even when the model gives slightly different results each run.

**Run it multiple times and look at the distribution**

For critical flows, I'd run the same request maybe 50-100 times and look at the spread. If a sentiment analysis endpoint gives positive scores for clearly positive text in 95 out of 100 runs, that's fine. If it drops to 60, something is off. I've used this approach before when testing search relevance — we set a threshold of "top result must be correct 80%+ of the time" and tracked that over builds.

**Behavioral invariants — things that must ALWAYS hold**

Regardless of the randomness, some rules should never break:
- A summarizer should never output text longer than the input
- A recommendation engine shouldn't recommend something the user already bought
- If you feed it gibberish, it shouldn't crash — it should gracefully handle it

These become your non-negotiable test cases.

**Golden datasets for regression**

I'd maintain a small set (maybe 50-100) of curated input/output pairs where we know what "good enough" looks like. After every model retrain, run these and flag anything that drifts too far. We used cosine similarity scoring for this in a previous project — if the output drifted more than 15% from our baseline, it would fail the pipeline.

**Shadow testing in production**

When deploying a new model version, I'd run it in shadow mode alongside the current one. Both get the same live traffic, but only the old one serves responses to users. We compare distributions and only promote the new one if metrics hold.

---

## 2. What challenges do you foresee vs traditional testing?

Honestly, the biggest challenge is the **oracle problem** — in traditional testing, I always know what the right answer is. With AI systems, there often isn't a single right answer.

Here's what I've seen cause the most pain:

**No determinism** — Same input, different output. This breaks every traditional testing pattern we're used to. You can't just snapshot a response and compare next time.

**Tests break on retrain, not on code change** — In a traditional system, my tests break because someone changed the code. With AI, the code can be identical but a new training run shifts behavior. This means CI/CD alone isn't enough — you need continuous evaluation even when nobody pushed code.

**Debugging is harder** — When a traditional test fails, I look at the stack trace and find the bug. When an AI test fails, it's often a black box. You can't easily explain *why* the model gave a different answer today. This makes root cause analysis much slower.

**Flakiness has a different meaning** — In traditional testing, a flaky test is a bug you need to fix. In AI testing, some level of flakiness is inherent. You need to set tolerance thresholds and accept that a 2% variation is normal. This is a cultural shift for most QA teams.

**Coverage metrics don't translate** — Line coverage and branch coverage are meaningless for a neural network. You need to think about *behavioral coverage* instead — have I tested enough diverse inputs to be confident in the model's behavior across the input space?

**How I'd mitigate these in practice:**

- Use similarity-based assertions (cosine similarity, BLEU scores) instead of exact match
- Set up evaluation pipelines that run independently of code deployments — triggered on data changes or model updates too
- Keep humans in the loop for high-stakes outputs, at least during initial rollout
- Do canary deployments — push model changes to 5% traffic first and monitor before full rollout
- If using LLMs with prompts, version-control the prompts and test them like any other code artifact
