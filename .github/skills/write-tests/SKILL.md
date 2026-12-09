---
name: write-tests
description: Use when asked to write or extend automated tests for Wondera's backend (Jest) or frontend (Vitest). Propose cases first, then write and run them.
---
# Write tests

1. **Read** the target file and one existing test next to where the new test will go.
   Backend config: `backend/jest.config.js`. Frontend config: `frontend/vitest.config.js`.
2. **Propose** the list of test cases (success, failure, edge cases). **Stop and wait for approval.**
3. **Write** the tests in the same style and language as the neighbours.
   - Backend unit: `backend/tests/unit` (no database).
   - Backend integration: `backend/tests/integration` (Supertest + in-memory MongoDB; use `tests/helpers`).
   - Frontend: `frontend/tests` (jsdom, globals enabled).
4. **Mock** every external service: AI (fal.ai, Gemini), payment (VNPay, Polar), email, Supabase.
5. **Run**:
   - `npm run test:unit` or `npm run test:integration` in `backend/`
   - `npm test` in `frontend/`
6. **Report the real output**, including failures. If the code under test looks wrong, report it.
   Never change the test just to pass and never touch production code unless asked.

For money logic include: concurrency (many requests at once), repeated calls, and "balance never negative".
