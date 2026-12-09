---
name: add-api-endpoint
description: Use when adding or changing an Express API route in Wondera's backend, including auth, rate limits, input validation, and tests.
---
# Add an API endpoint

1. **Decide where it lives.** Public auth-style routes go in `routes/authRoutes.js` (`/api/auth`).
   Anything else is behind `requireAuth` automatically (`app.use('/api', requireAuth)` in `server.js`).
   Per-user data goes in `routes/accountRoutes.js`; money in `routes/paymentRoutes.js`.
2. **Validate input** at the top: required fields, types, size, file type (multer).
3. **Use the user from the token** (`req.user`), never an id from the request body.
4. **Spending credits?** Follow the skill `credits-and-payments`.
5. **Calling an AI service?** Keep keys server-side, make long jobs asynchronous (task id + status route),
   and handle failure with a clear error and a refund when credits were spent.
6. **Rate limit** sensitive endpoints with `express-rate-limit`, as in `authRoutes.js`.
7. **Return** consistent JSON: success data, or `{ error: "message" }` with the right status code.
8. **Test**: add an integration test in `backend/tests/integration` (success, auth missing, invalid
   input, failure path). Mock external services. See skill `write-tests`.
9. **Run** `npm run test:unit` and `npm run test:integration` in `backend/` and report the real result.

Do not change unrelated routes. Do not push to `main`.
