---
applyTo: "magic-tree-3d-qr/**"
---
# Magic Tree rules (React 19 + TypeScript + Three.js)

- This is a separate app with its own `package.json`. Do not import it from `frontend/src`.
- It is built to static files and copied into `frontend/public/magic-tree/`; the main app shows it in an iframe.
- Keep scene code in `src/scene/` free of React so it can be unit-tested.
- Lint with `npm run lint` (oxlint) and build with `npm run build` before committing.
