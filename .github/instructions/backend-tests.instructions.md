---
applyTo: "backend/tests/**"
---
# Backend test rules

- Unit tests: `backend/tests/unit` (no database). Integration tests: `backend/tests/integration`
  (Supertest + MongoDB Memory Server, run with `--runInBand`).
- Reuse helpers in `backend/tests/helpers` (database, VNPay and Polar signing).
- Name tests by behaviour, in the same language as the existing tests in that file.
- Money and credit logic: always include a concurrency case and a repeated-call case.
- Never call real AI, payment or email services. Mock them.
- Do not weaken or delete an existing assertion to make a test pass.
- After writing tests, run the matching npm script and report the real output.
