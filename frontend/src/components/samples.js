/**
 * src/components/samples.js
 * Model 3D MẪU có sẵn (để demo / bảo vệ đồ án): bấm là xem ngay, không cần tạo, không cần mạng tới fal/Supabase.
 *
 * File nằm trong  frontend/public/samples/  -> được build cùng web, cùng domain với trang (hoặc chạy ngay trên máy local).
 * Danh sách khai báo trong  public/samples/manifest.json  (xem public/samples/README.md).
 *
 * Mỗi mẫu trả về cùng dạng với item của "My 3D Models" ({ id, name, kind, thumbnail, url, input, pose, highlight })
 * nên viewer của Account dùng lại được nguyên si.
 */
const BASE = (import.meta.env && import.meta.env.BASE_URL) || "/";
const KINDS = new Set(["single", "scene", "magic"]);

// "single-1/model.glb" -> "https://<domain>/samples/single-1/model.glb"  (URL tuyệt đối để viewer không ghép thêm apiBase)
const abs = (rel) => (rel ? new URL(`${BASE}samples/${String(rel).replace(/^\/+/, "")}`, location.origin).href : "");

/** Đọc manifest. Không có file / sai định dạng -> [] (Account vẫn chạy bình thường). */
export async function loadSamples() {
  try {
    const res = await fetch(`${BASE}samples/manifest.json`, { cache: "no-cache" });
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.items || [];
    return list
      .filter((s) => s && s.id && s.model && KINDS.has(s.kind))
      .map((s) => ({
        id: `sample:${s.id}`,
        sample: true,
        kind: s.kind,
        name: String(s.name || "Sample model").slice(0, 60),
        url: abs(s.model),
        input: abs(s.input),
        pose: s.kind === "single" ? abs(s.pose) : "",         // chỉ Single object mới có ảnh pose
        highlight: s.kind === "magic" ? abs(s.cutout) : "",    // Magic Wand: ảnh vật thể đã tách (để tô sáng trên ảnh gốc)
        thumbnail: abs(s.thumb || s.cutout || s.input),
      }));
  } catch {
    return [];
  }
}

const loadImg = (src) =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed: " + src));
    img.src = src;
  });

/**
 * Magic Wand: ảnh gốc được làm tối, riêng vật thể đã chọn sáng lên và có viền phát sáng.
 * `cutoutUrl` = ảnh vật thể đã tách nền (PNG trong suốt) cùng tỉ lệ với ảnh gốc.
 * Trả về data URL (JPEG). Lỗi -> ném ra để nơi gọi dùng ảnh gốc.
 */
export async function composeHighlight(inputUrl, cutoutUrl, maxSide = 1100) {
  const [bg, cut] = await Promise.all([loadImg(inputUrl), loadImg(cutoutUrl)]);
  const s = Math.min(1, maxSide / Math.max(bg.naturalWidth, bg.naturalHeight));
  const w = Math.max(1, Math.round(bg.naturalWidth * s));
  const h = Math.max(1, Math.round(bg.naturalHeight * s));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bg, 0, 0, w, h);
  ctx.fillStyle = "rgba(24, 12, 44, 0.6)";            // làm tối phần còn lại
  ctx.fillRect(0, 0, w, h);
  const glow = Math.max(4, Math.round(Math.max(w, h) * 0.012));
  ctx.save();
  ctx.shadowColor = "rgba(196, 170, 255, 1)";          // viền tím sáng
  ctx.shadowBlur = glow * 2.5;
  for (let i = 0; i < 3; i++) ctx.drawImage(cut, 0, 0, w, h);
  ctx.shadowColor = "rgba(255, 255, 255, 0.95)";       // viền trắng mảnh sát vật thể
  ctx.shadowBlur = Math.max(2, glow * 0.6);
  ctx.drawImage(cut, 0, 0, w, h);
  ctx.restore();
  return c.toDataURL("image/jpeg", 0.9);
}
