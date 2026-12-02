# Wondera: instructions for AI assistants

## Project
- frontend/: vanilla JavaScript (ES modules), Vite, Three.js. Tests: Vitest.
- backend/: Node.js, Express 5, Mongoose, CommonJS. Tests: Jest, Supertest.
- magic-tree-3d-qr/: separate React + TypeScript app.

## Rules
- Do not change production code unless I ask.
- Never read, print or edit .env files or secrets.
- Follow the style of existing tests in backend/tests.
- Mock all external services (email, AI, payment). No real network calls.
- Cover success, failure and edge cases.
- If the code looks wrong, report it. Do not adjust a test to hide it.

## Commands (run inside backend/)
- npm run test:unit
- npm run test:integration