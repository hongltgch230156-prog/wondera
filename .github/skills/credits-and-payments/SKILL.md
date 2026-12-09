---
name: credits-and-payments
description: Use when changing or adding anything that spends, refunds, grants or buys credits, or that handles payment webhooks (VNPay, Polar) in Wondera's backend.
---
# Credits and payments

Files: `backend/utils/credits.js`, `backend/config/pricing.js`, `backend/models/{User,Order,Transaction}.js`,
`backend/routes/{paymentRoutes,paymentWebhooks}.js`, `backend/utils/{vnpay,polar,paymentHelpers}.js`.

## Invariants (never break)
1. The balance is `User.credits`. Change it only through helpers in `utils/credits.js`.
2. Spend with one atomic update: filter `credits >= amount` and `$inc` in the same
   `findOneAndUpdate`. Never read the balance, check it in JS, then write.
3. Every balance change writes one `Transaction` row with a unique `key`
   (`bonus:<userId>`, `purchase:<orderId>`, `usage:<id>`, `refund:<usageKey>`).
4. "Claim, then apply": an action runs once because a conditional update claims it first
   (order `pending` to `paid`; usage not yet `refunded` to `refunded`).
5. Refund when generation fails, and only once per usage.
6. Webhooks: verify the signature first (VNPay HMAC-SHA512 on signed query; Polar on the raw body),
   then check the order and the amount, then call `markOrderPaid`.
7. Costs and packages come from `config/pricing.js` (`COSTS`, `PACKAGES`).

## Adding a paid feature
1. Add its cost to `COSTS` in `config/pricing.js`.
2. In the route: `debit(userId, COSTS.x, { note, meta })`. If `ok` is false, return an error and do nothing else.
3. Start the job. If it fails to start or later fails, call `refundUsage(key)` or `refundByTask(userId, taskId)`.
4. Tests (required): enough credits, not enough credits (balance unchanged), failure refunds once,
   concurrent requests (for example 10 at once with a small balance), repeated refund.

## Do not
- Do not add credits by hand in routes or scripts.
- Do not trust the redirect-return page alone as proof of payment.
- Do not log secrets or full payment payloads.

## Checks
Run in `backend/`: `npx jest tests/integration/credits.test.js --runInBand --verbose` and
`npx jest tests/integration/payments.test.js --runInBand --verbose`.
