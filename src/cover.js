// The cover: the team photo painted live with p5.brush. Watercolour washes
// block in the shapes cell by cell, then charcoal, 2B and HB strokes follow the
// photo's edges from coarse to fine, evenly spread so the picture reads.
// White areas stay bare napkin. When the painting is done the loop stops.
import p5 from "p5";
import * as brush from "p5.brush";

const PAPER = "#f2ede3";

async function sampler(src, W = 320) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const H = Math.round((W * img.naturalHeight) / img.naturalWidth);
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
  const at = (x, y) => { x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0)); return y * W + x; };
  const avg = (u0, v0, u1, v1) => { let r = 0, gg = 0, b = 0, n = 0; for (let y = v0 * H | 0; y < v1 * H; y += 2) for (let x = u0 * W | 0; x < u1 * W; x += 2) { const i = at(x, y) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } return n ? [r / n, gg / n, b / n] : [255, 255, 255]; };
  return {
    aspect: img.naturalWidth / img.naturalHeight, avg,
    color(u, v) { const i = at(u * W, v * H) * 4; return [d[i], d[i + 1], d[i + 2]]; },
    lum(u, v) { return lum[at(u * W, v * H)]; },
    grad(u, v) {
      const x = u * W, y = v * H, L = (dx, dy) => lum[at(x + dx, y + dy)];
      const gx = L(1, -1) + 2 * L(1, 0) + L(1, 1) - L(-1, -1) - 2 * L(-1, 0) - L(-1, 1);
      const gy = L(-1, 1) + 2 * L(0, 1) + L(1, 1) - L(-1, -1) - 2 * L(0, -1) - L(1, -1);
      return { a: Math.atan2(gy, gx), m: Math.hypot(gx, gy) };
    },
  };
}

const L = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
// photo colours, pulled a little towards the napkin palette
function tone(rgb, dark = 0) {
  const [r, g, b] = rgb.map((c) => Math.max(0, c - dark));
  const l = L(rgb);
  if (l < 60) return `rgb(${Math.round(r * 0.45 + 58 * 0.55)},${Math.round(g * 0.45 + 62 * 0.55)},${Math.round(b * 0.45 + 96 * 0.55)})`; // black → soft biro navy
  return `rgb(${Math.round(r * 0.9 + 242 * 0.1)},${Math.round(g * 0.9 + 232 * 0.1)},${Math.round(b * 0.9 + 214 * 0.1)})`;
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function paintCover(host, src, { onDone, onProgress } = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const phone = innerWidth < 700;
  let S, done = false;
  const sketch = (p) => {
    brush.instance(p);
    let w, h, box, cells = [], marks = [], ci = 0, mi = 0, unit = 1;
    const toXY = (u, v) => [box.x + u * box.w - w / 2, box.y + v * box.h - h / 2];
    p.setup = async () => {
      S = await sampler(src);
      w = host.clientWidth; h = host.clientHeight;
      p.createCanvas(w, h, p.WEBGL);
      p.pixelDensity(Math.min(devicePixelRatio, phone ? 1.5 : 1.75));
      const k = w / S.aspect >= h ? w : h * S.aspect;
      box = { w: k, h: k / S.aspect }; box.x = (w - box.w) / 2; box.y = (h - box.h) / 2;
      unit = Math.min(w, h) / 800;
      brush.scaleBrushes(Math.max(1.2, Math.min(w, h) / 420));
      p.background(PAPER);
      // visible part of the photo, in 0..1
      const u0 = -box.x / box.w, u1 = (w - box.x) / box.w, v0 = -box.y / box.h, v1 = (h - box.y) / box.h;
      // 1. washes, one per grid cell that is not paper-white
      const CX = phone ? 9 : 16, CY = phone ? 14 : 10;
      for (let i = 0; i < CX; i++) for (let j = 0; j < CY; j++) {
        const a = u0 + ((u1 - u0) * i) / CX, b = v0 + ((v1 - v0) * j) / CY, c = u0 + ((u1 - u0) * (i + 1)) / CX, e = v0 + ((v1 - v0) * (j + 1)) / CY;
        const col = S.avg(a, b, c, e);
        if (L(col) < 205) cells.push({ u: (a + c) / 2, v: (b + e) / 2, du: c - a, dv: e - b, col });
      }
      shuffle(cells);
      // 2. strokes on a jittered grid, in three passes from coarse to fine
      for (const [step, len, wt, name] of [[phone ? 28 : 32, 22, 1.0, "2B"], [phone ? 15 : 17, 12, 0.75, "HB"], [phone ? 10 : 11, 7, 0.5, "pen"]]) {
        const pass = [];
        for (let y = 0; y < h; y += step * unit) for (let x = 0; x < w; x += step * unit) {
          const u = (x + Math.random() * step * unit - box.x) / box.w, v = (y + Math.random() * step * unit - box.y) / box.h;
          const lum = S.lum(u, v), g = S.grad(u, v);
          if (lum > 215 && g.m < 60) continue;           // leave white as napkin
          if (name === "pen" && g.m < 50 && lum > 70) continue; // fine pencil only where there is detail or shadow
          pass.push({ u, v, len, wt, name, g });
        }
        marks.push(...shuffle(pass));
      }
    };
    p.draw = () => {
      if (!S || !box || done) return;
      const t0 = performance.now(), budget = reduce ? 1e9 : 14;
      while (ci < cells.length && performance.now() - t0 < budget) {
        const c = cells[ci++], [x, y] = toXY(c.u, c.v);
        brush.noStroke(); brush.noHatch();
        brush.fill(tone(c.col), 70); brush.fillBleed(0.25, "out");
        brush.rect(x, y, c.du * box.w * 1.25, c.dv * box.h * 1.25, "center");
        brush.noFill();
      }
      while (ci >= cells.length && mi < marks.length && performance.now() - t0 < budget) {
        const m = marks[mi++], [x, y] = toXY(m.u, m.v);
        const a = m.g.a + Math.PI / 2 + (Math.random() - 0.5) * 0.35, len = m.len * unit * (0.7 + Math.random() * 0.6);
        brush.set(m.name, tone(S.color(m.u, m.v), m.name === "pen" ? 10 : 0), m.wt);
        brush.line(x - Math.cos(a) * len, y - Math.sin(a) * len, x + Math.cos(a) * len, y + Math.sin(a) * len);
      }
      onProgress?.((ci + mi) / Math.max(1, cells.length + marks.length));
      if (ci >= cells.length && mi >= marks.length) { done = true; p.noLoop(); onDone?.(); }
    };
  };
  const inst = new p5(sketch, host);
  return { stop: () => { done = true; inst.noLoop(); }, destroy: () => inst.remove() }; // p5's own teardown: stops the loop, drops the canvas
}
