---
applyTo: "frontend/src/**"
---
# Frontend rules (vanilla JS + Three.js)

- ES modules, no UI framework. One module per feature under `src/components/`.
- `main.js` only wires things together. Put feature logic in its own module.
- Always dispose geometries, materials and textures when removing objects
  (use `disposeObject3D` from `utils/mobile3d.js`).
- Load models through `getModelUrl(fileName)` so phones and low-end devices get the lighter
  version from `/models/mobile/`. `Room.glb` is intentionally the same on every device.
- Respect `isMobileOrLowEnd()`: lower pixel ratio, antialiasing off.
- Hand tracking runs in the browser. Smooth raw coordinates (One Euro Filter in `handMath.js`)
  before using them as a cursor.
- Anything that needs a secret goes through the backend. `VITE_*` values are public in the build.
- Styles: SCSS partials in `src/styles/`, one per feature. Keep responsive rules in `_responsive.scss` / `_phone.scss`.
- Pure logic (math, config, game rules) must stay free of DOM and Three.js so Vitest can test it.
- Tests: Vitest in `frontend/tests/`. Run `npm test` inside `frontend/`.
