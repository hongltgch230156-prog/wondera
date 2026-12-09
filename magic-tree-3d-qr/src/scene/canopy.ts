import * as THREE from 'three';
import { growTree, branchMatrix, type TreeModel } from './tree';
import { type QrMatrix } from './qr';
import { leafTarget, leafCountFor } from './moduleLayout';
import { LEAVES_PER_MODULE } from './constants';
import { hashString, makeRng, clamp01, smoothstep } from './rng';
import type { Palette } from './palette';
import type { Species } from './species';

export interface Canopy {
  group: THREE.Group;
  leaves: THREE.InstancedMesh;
  branches: THREE.InstancedMesh;
  model: TreeModel;
  leafCount: number;
  /** 0 = cây đã mọc, 1 = tán cây đã ổn định thành mã QR. */
  setMorph: (t: number, time: number) => void;
  applyPalette: (p: Palette) => void;
  dispose: () => void;
}

function makeToonGradient(): THREE.Texture {
  const data = new Uint8Array([70, 160, 255]); // tối - trung - sáng, 3 bậc rõ rệt
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.needsUpdate = true;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  return tex;
}

/**
 * Dựng cây và xác định ô module đích mà từng chiếc lá sẽ bay đến.
 * Số lá được tính từ mã QR để mỗi module tối được phủ đều.
 */

export function buildCanopy(qr: QrMatrix, palette: Palette, species: Species): Canopy {
  const seed = hashString(qr.text);
  const rng = makeRng(seed ^ 0x9e3779b9);

  const darkCells = qr.darkCells;
  const leafCount = leafCountFor(qr);
  const treeHeight = qr.plot * species.heightFactor;

  const model = growTree(seed, { height: treeHeight, leafCount, species });

  const group = new THREE.Group();

  // ---- cành cây --------------------------------------------------------
  const branchGeo = new THREE.CylinderGeometry(0.42, 1, 1, 8, 1);
  const branchMat = new THREE.MeshLambertMaterial();
  const branches = new THREE.InstancedMesh(branchGeo, branchMat, model.branches.length);
  branches.castShadow = true;

  const m = new THREE.Matrix4();
  model.branches.forEach((b, i) => branches.setMatrixAt(i, branchMatrix(b, m)));
  branches.instanceMatrix.needsUpdate = true;
  branches.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(branches);

  // ---- lá --------------------------------------------------------------
  const leafGeo = new THREE.IcosahedronGeometry(0.62, 0);
const leafMat = new THREE.MeshToonMaterial({ gradientMap: makeToonGradient() });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, leafCount);
  leaves.castShadow = true;
  leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(leaves);

  const treePos = new Float32Array(leafCount * 3);
  const qrPos = new Float32Array(leafCount * 3);
  const treeScale = new Float32Array(leafCount);
  const qrScale = new Float32Array(leafCount * 3);
  const phase = new Float32Array(leafCount);
  const delay = new Float32Array(leafCount);
  const spin = new Float32Array(leafCount * 3);

  // Mỗi module tối nhận LEAVES_PER_MODULE lá, xếp thành khối 2 x 2 x N.
  for (let i = 0; i < leafCount; i++) {
    const src = model.leaves[i];
    treePos[i * 3] = src.x;
    treePos[i * 3 + 1] = src.y;
    treePos[i * 3 + 2] = src.z;
    treeScale[i] = model.leafScales[i];
    phase[i] = rng() * Math.PI * 2;
    spin[i * 3] = rng() * Math.PI;
    spin[i * 3 + 1] = rng() * Math.PI;
    spin[i * 3 + 2] = rng() * Math.PI;

    const target = leafTarget(qr, i);
    qrPos[i * 3] = target.x;
    qrPos[i * 3 + 1] = target.y;
    qrPos[i * 3 + 2] = target.z;
    qrScale[i * 3] = target.sx;
    qrScale[i * 3 + 1] = target.sy;
    qrScale[i * 3 + 2] = target.sz;

    // Độ trễ ngắn giữa các lá tạo cảm giác tán cây bung ra; nếu kéo dài quá,
    // những lá cuối sẽ khiến toàn bộ hiệu ứng chuyển cảnh có vẻ chậm.
    delay[i] = clamp01(0.0001 + rng() * 0.18);
  }

  const treeColors = new Float32Array(leafCount * 3);
  const qrColors = new Float32Array(leafCount * 3);

  const applyPalette = (p: Palette) => {
    const rngC = makeRng(seed ^ 0x1234abcd);
    const leafPool = p.leaf.map((c) => new THREE.Color(c));
    const qrPool = p.qrLeaf.map((c) => new THREE.Color(c));

    // Mỗi module dùng chung một tông màu cho các lá để tạo thành một khối màu phẳng.
    const rngM = makeRng(seed ^ 0x77aa33);
    const moduleTone = Array.from(
      { length: darkCells.length },
      () => qrPool[Math.floor(rngM() * qrPool.length)],
    );

    // Tạo bóng giấu nhẹ theo khoảng cách từ tâm tán: giữa tối hơn, mép sáng hơn.
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < leafCount; i++) {
      cx += treePos[i * 3];
      cy += treePos[i * 3 + 1];
      cz += treePos[i * 3 + 2];
    }
    cx /= leafCount;
    cy /= leafCount;
    cz /= leafCount;

    let maxDist = 0.001;
    for (let i = 0; i < leafCount; i++) {
      const dx = treePos[i * 3] - cx;
      const dy = treePos[i * 3 + 1] - cy;
      const dz = treePos[i * 3 + 2] - cz;
      maxDist = Math.max(maxDist, Math.hypot(dx, dy, dz));
    }

    for (let i = 0; i < leafCount; i++) {
      const a = leafPool[Math.floor(rngC() * leafPool.length)];
      const b = moduleTone[Math.floor(i / LEAVES_PER_MODULE)];
      const dx = treePos[i * 3] - cx;
      const dy = treePos[i * 3 + 1] - cy;
      const dz = treePos[i * 3 + 2] - cz;
      const distT = Math.hypot(dx, dy, dz) / maxDist;
      const shade = 0.7 + distT * 0.55;

      treeColors[i * 3] = clamp01(a.r * shade);
      treeColors[i * 3 + 1] = clamp01(a.g * shade);
      treeColors[i * 3 + 2] = clamp01(a.b * shade);
      qrColors[i * 3] = b.r; qrColors[i * 3 + 1] = b.g; qrColors[i * 3 + 2] = b.b;
    }
    const bark = new THREE.Color(species.bark?.bark ?? p.bark);
    const barkDark = new THREE.Color(species.bark?.barkDark ?? p.barkDark);
    model.branches.forEach((b, i) =>
      branches.setColorAt(i, b.depth <= 1 ? barkDark : bark),
    );
    if (branches.instanceColor) branches.instanceColor.needsUpdate = true;
    paintedFor = -1; // buộc cập nhật lại màu ở khung hình tiếp theo
  };

  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const color = new THREE.Color();
  let paintedFor = -1;

  // Lưu sẵn phép biến đổi của cành để mỗi khung hình chỉ cần thay đổi tỉ lệ khi thu cành.
  const bMid = new Float32Array(model.branches.length * 3);
  const bQuat = new Float32Array(model.branches.length * 4);
  const bLen = new Float32Array(model.branches.length);
  const bRad = new Float32Array(model.branches.length);
  {
    const dir = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    model.branches.forEach((b, i) => {
      dir.copy(b.end).sub(b.start);
      const len = dir.length();
      bLen[i] = len;
      bRad[i] = b.radius;
      bMid[i * 3] = b.start.x + dir.x * 0.5;
      bMid[i * 3 + 1] = b.start.y + dir.y * 0.5;
      bMid[i * 3 + 2] = b.start.z + dir.z * 0.5;
      q.setFromUnitVectors(up, dir.normalize());
      bQuat[i * 4] = q.x; bQuat[i * 4 + 1] = q.y; bQuat[i * 4 + 2] = q.z; bQuat[i * 4 + 3] = q.w;
    });
  }
  let branchesAt = -1;

  /**
   * Thu phần khung cành gỗ xuống mặt đất khi mã QR hiện dần.
   * Cành cần biến mất trước khi lá vào vị trí, nếu không thân cây sẽ che mã QR hoàn chỉnh.
   */
  const setBranchRetraction = (t: number) => {
    if (branchesAt === t) return;
    branchesAt = t;

    const k = 1 - smoothstep(clamp01(t / 0.45));
    branches.visible = k > 0.02;
    if (!branches.visible) return;

    for (let i = 0; i < model.branches.length; i++) {
      // Thu nhỏ toàn bộ khung cành về gốc thân cây tại tọa độ gốc.
      pos.set(bMid[i * 3] * k, bMid[i * 3 + 1] * k, bMid[i * 3 + 2] * k);
      quat.set(bQuat[i * 4], bQuat[i * 4 + 1], bQuat[i * 4 + 2], bQuat[i * 4 + 3]);
      scl.set(bRad[i] * k, bLen[i] * k, bRad[i] * k);
      mat4.compose(pos, quat, scl);
      branches.setMatrixAt(i, mat4);
    }
    branches.instanceMatrix.needsUpdate = true;
    branches.castShadow = k > 0.4;
  };

  const setMorph = (t: number, time: number) => {
    const settled = t > 0.999;
    for (let i = 0; i < leafCount; i++) {
      // Tạo độ trễ so le: mỗi lá có khoảng chuyển động được làm mượt riêng trong hiệu ứng chung.
      const d = delay[i];
      const local = clamp01((t - d) / (1 - d));
      const e = local < 0.5 ? 4 * local ** 3 : 1 - (-2 * local + 2) ** 3 / 2;

      // Tán cây đung đưa nhẹ khi còn ở dạng cây và đứng yên khi đã thành mã QR.
      const sway = (1 - e) * 0.09 * Math.sin(time * 0.9 + phase[i]);
      // Lá cong lên trước khi hạ xuống vị trí đích.
      const lift = Math.sin(e * Math.PI) * 1.15;

      pos.set(
        treePos[i * 3] + (qrPos[i * 3] - treePos[i * 3]) * e + sway,
        treePos[i * 3 + 1] + (qrPos[i * 3 + 1] - treePos[i * 3 + 1]) * e + lift,
        treePos[i * 3 + 2] + (qrPos[i * 3 + 2] - treePos[i * 3 + 2]) * e + sway * 0.6,
      );

      const ts = treeScale[i];
      scl.set(
        ts + (qrScale[i * 3] - ts) * e,
        ts + (qrScale[i * 3 + 1] - ts) * e,
        ts + (qrScale[i * 3 + 2] - ts) * e,
      );

      // Lá xoay khi bay rồi căn vuông vắn để các module QR luôn rõ nét.
      const spinAmt = Math.sin(e * Math.PI) * 1.2;
      euler.set(
        spin[i * 3] * (1 - e) + spinAmt,
        spin[i * 3 + 1] * (1 - e) + spinAmt,
        spin[i * 3 + 2] * (1 - e),
      );
      quat.setFromEuler(euler);

      mat4.compose(pos, quat, scl);
      leaves.setMatrixAt(i, mat4);

      if (paintedFor !== t) {
        color.setRGB(
          treeColors[i * 3] + (qrColors[i * 3] - treeColors[i * 3]) * e,
          treeColors[i * 3 + 1] + (qrColors[i * 3 + 1] - treeColors[i * 3 + 1]) * e,
          treeColors[i * 3 + 2] + (qrColors[i * 3 + 2] - treeColors[i * 3 + 2]) * e,
        );
        leaves.setColorAt(i, color);
      }
    }
    leaves.instanceMatrix.needsUpdate = true;
    if (paintedFor !== t && leaves.instanceColor) {
      leaves.instanceColor.needsUpdate = true;
      paintedFor = t;
    }
    // Khi đã phẳng thành mã, tán cây không được đổ bóng lên QR.
    leaves.castShadow = !settled;
    setBranchRetraction(t);
  };

  const dispose = () => {
    branchGeo.dispose();
    branchMat.dispose();
    leafGeo.dispose();
    leafMat.dispose();
    leafMat.gradientMap?.dispose();
  };

  applyPalette(palette);

  return { group, leaves, branches, model, leafCount, setMorph, applyPalette, dispose };
}