---
applyTo: "backend/**"
---
# Backend rules (Node.js 22, Express 5, Mongoose, CommonJS)

- CommonJS (`require`), not ES modules.
- Route layout: `/api/auth` is public; every other `/api` route sits behind `requireAuth`.
  Payment webhooks live under `/webhooks` and are mounted before `express.json()`.
- Secrets come from `process.env` only. Never hard-code keys or return them in responses.
- AI calls go through fal.ai. Long jobs are asynchronous: return a task id, never hold the
  HTTP request open until the model finishes.
- Credits: never read-check-write. Use the helpers in `utils/credits.js` (see skill
  `credits-and-payments`). Never edit `User.credits` directly from a route.
- Files: use `utils/storage.js` (Supabase, with local fallback). Do not depend on temporary
  URLs returned by AI services; download and store the file.
- Validate input at the route boundary (type, size, allowed file types). Return clear error messages.
- Rate limit auth-style endpoints (see `routes/authRoutes.js`).
- Pricing lives in `config/pricing.js`. Do not scatter numbers through routes.
- Every new route needs tests (see skill `add-api-endpoint`).
