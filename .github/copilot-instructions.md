# Wondera: project instructions for AI assistants

Read this file first. Deeper rules live in `.github/instructions/` (by folder) and
`.github/skills/` (by task). Do not duplicate them here.

## 1. What Wondera is

Wondera is a web app built around an interactive 3D room. The user explores the room and
clicks objects to open features:

- **3D Forge**: image to 3D (Single Object, Multiple Objects, Magic Wand), preview, export
  GLB/FBX/OBJ/STL, and 3D to 2D image. Costs credits.
- **Hand Lab**: webcam hand-tracking experiences: Meme Search, Snap & Solve, Puppet Stage
  (touch controls on phones).
- **Mascot**: five characters, chat by text or voice, English and Vietnamese.
- **Accounts and credits**: email and Google sign-in, password reset by email, credit wallet,
  VNPay and Polar payments (sandbox only).
- **Magic Tree**: separate React app shown inside the main app through an iframe.
- Also: Android wrapper (Capacitor) and deployment on AWS EC2.

Scope: we integrate existing AI models. We do not train models.

## 2. Repository map

```
frontend/            main web app: vanilla JS (ES modules), Vite 6, Three.js, GSAP, Howler, SCSS
  src/main.js        3D room, camera, renderer, render loop, wires features together
  src/components/    one module per feature (forge, handlab, snapSolve, voice, ChatbotUI, account, billing, ...)
  src/components/puppet/  Puppet Stage: hand driver, pose solver (IK), rig engine, touch driver, game logic
  src/utils/         device detection and 3D asset selection (mobile3d.js)
  public/            models (.glb, Draco), mobile model variants, magic-tree build output
  tests/             Vitest
backend/             Node.js 22, Express 5, Mongoose (CommonJS)
  server.js          app setup and AI endpoints (create-task, magic-wand, chat, meme, stt, tts, ...)
  routes/            authRoutes, accountRoutes, paymentRoutes, paymentWebhooks
  models/            User, Creation, Order, Transaction
  utils/             credits, modelTasks, storage, mascotChat, vnpay, polar, paymentHelpers, mailer
  config/pricing.js  credit costs, packages, free credits
  tests/             Jest: unit/ and integration/
magic-tree-3d-qr/    separate React 19 + TypeScript + Three.js app; built output is copied into frontend/public/magic-tree
.github/workflows/   tests.yml (every push and PR) and deploy.yml (push to main)
docker-compose.yml   backend and frontend containers; Nginx serves the built frontend
capacitor.config.json Android wrapper that loads the deployed website
```

## 3. Architecture in one paragraph

The browser renders the 3D room and runs hand tracking locally (MediaPipe). It calls the Express
API for everything else. All `/api` routes except `/api/auth` require a JWT. The backend holds the
service keys, calls fal.ai (3D, segmentation, speech, chat), stores files in Supabase Storage
(local fallback under `/files`), and keeps data in MongoDB. 3D generation is asynchronous:
submit a task, get a task id, the frontend polls `/api/task-status/:taskId`. Payment webhooks
are mounted at `/webhooks` before the JSON body parser so the raw body is available for
signature checks.

## 4. Commands

| Where | Command | Purpose |
| --- | --- | --- |
| frontend/ | `npm run dev` | Vite dev server; `/api` proxied to localhost:3000 |
| frontend/ | `npm test` | Vitest (jsdom) |
| backend/ | `npm run dev` | start API on port 3000 |
| backend/ | `npm run test:unit` | Jest unit (no database) |
| backend/ | `npm run test:integration` | Jest integration (in-memory MongoDB, run in band) |
| magic-tree-3d-qr/ | `npm run build` | build, then copy output to frontend/public/magic-tree |

## 5. Rules that apply everywhere

Safety
- Never read, print, edit or commit `.env` files or any secret. Environment variable *names* are
  fine to mention; values are not.
- Do not push to `main`. A push to `main` deploys to production. Work on a branch.
- Do not run destructive commands (drop database, force push, delete volumes) without asking.

Code
- Do not change production code unless asked. For tests, change tests only.
- Match the style of the surrounding file. Keep changes small and focused.
- Do not add a UI framework to `frontend/` (see decision log). Do not add dependencies without asking.
- Comments in this codebase are mostly Vietnamese. Keep comments in the language of the file.

Honesty
- If the code looks wrong, say so. Never edit a test only to make it pass.
- Report real command output. If you did not run something, say you did not.

## 6. Decision log (why things are the way they are)

- **Vanilla JS, not React, for the main app:** direct control of the Three.js render loop, no
  virtual DOM in between. Magic Tree uses React and stays isolated in an iframe.
- **Node.js and Express:** AI inference is delegated to fal.ai, so no Python backend is needed.
- **TRELLIS.2 for 3D generation** after TripoSR, Meshy and TRELLIS were tried.
- **MongoDB:** flexible records. **Supabase Storage:** large binary files.
- **Credits change only through atomic MongoDB updates** and every change writes a ledger row.
- **Touch controls reuse the hand-tracking data format** (`TouchDriver`) instead of a second game engine.

## 7. Known limits

- Payments are tested in sandbox only.
- Automated tests mock AI and payment services; they do not test real providers or real webcams.
- Single-image 3D quality depends on the external model; hidden surfaces can be wrong.
- Webcam tracking depends on lighting and device.
