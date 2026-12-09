---
name: 3d-assets
description: Use when adding or changing 3D models in Wondera (room, mascots, objects), including Draco compression, mobile variants, and generated-model storage and export.
---
# 3D assets

## Static assets (room, mascots, objects)
- Created in Blender and exported as `.glb`. Large files are compressed with Draco (decoder in `frontend/public/draco`).
- Desktop files live in `frontend/public/models/`; lighter versions for phones and low-end devices live in
  `frontend/public/models/mobile/` with the same file name.
- Always load through `getModelUrl(fileName)` (`frontend/src/utils/mobile3d.js`). `Room.glb` is the same on every device by design.
- When adding an asset: export, compress with Draco, create the mobile variant, check both load, and compare sizes before and after.
- Dispose of removed objects with `disposeObject3D`.

## Generated models (3D Forge)
- Generation is asynchronous: `POST /api/create-task` returns a task id; the frontend polls `GET /api/task-status/:taskId`.
- URLs returned by the AI service expire. The backend downloads the GLB and saves it with `utils/storage.js`
  (Supabase Storage, local fallback). `utils/modelTasks.js` records the creation, finishes it, and retries failed uploads.
- Export formats: GLB, FBX, OBJ, STL (Three.js exporters in the frontend).
- Each generation costs credits; see skill `credits-and-payments`.

## Checks
- Test on a real phone or tablet, not only the development computer (the first mobile tests lagged and crashed).
- Only quote file sizes or FPS that were actually measured.
