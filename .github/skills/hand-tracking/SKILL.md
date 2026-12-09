---
name: hand-tracking
description: Use when working on Wondera's webcam hand-tracking features (Meme Search, Snap & Solve, Puppet Stage), cursor smoothing, puppet pose solving, or touch controls for phones.
---
# Hand tracking features

Files: `frontend/src/components/{handlab,memeDetector,snapSolve,handMath}.js` and
`frontend/src/components/puppet/{handDriver,poseSolver,rigEngine,rigEditor,touchDriver,puppetConfig,rallyEngine}.js`.

## How it fits together
- MediaPipe Tasks Vision runs in the browser, so webcam video stays on the device for tracking.
  (Meme Search additionally calls an AI endpoint; check exactly what it sends before making privacy claims.)
- `HandDriver` turns landmarks into a filtered "sample" per frame (palm position, finger vectors, tilt, swing).
  It also has a simulated mode (mouse/keyboard) for use without a webcam and for tests.
- `TouchDriver` extends `HandDriver` and produces simulated landmarks from touch joysticks.
  Game logic consumes the same sample format, so phones need no separate game engine.

## Rules
- Smooth cursor coordinates with the One Euro Filter in `handMath.js`
  (defaults: min cutoff 3 Hz, beta 0.05, derivative cutoff 1 Hz, max prediction 0.02 s).
  Do not use raw landmark coordinates as a cursor.
- Two-bone IK (`ik2` in `poseSolver.js`): clamp the target distance to the reachable range and prefer
  the previous frame's solution so elbows and knees do not flip near full extension.
- Uploaded character images: background removal samples the image border (`rigEngine.js`);
  the user can correct joints in the Rig Editor.
- Keep pure math and config free of DOM so they stay unit-testable (`frontend/tests/handMath.test.js`,
  `poseSolver.test.js`, `rigEngine.test.js`, `rallyEngine.test.js`).
- Webcam behaviour (lighting, camera quality, permissions) cannot be verified by unit tests.
  State clearly what you could not test.

## Adding a gesture feature
1. Put recognition math in a pure function with tests.
2. Read samples from `HandDriver`; support `TouchDriver` or a fallback for phones.
3. Handle permission denied and no camera gracefully.
4. Run `npm test` in `frontend/`.
