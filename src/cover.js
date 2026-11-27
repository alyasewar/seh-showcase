// The cover: the team's table, drawn live in pen on paper with p5.brush, the way the
// inspiration (the p5.brush author's own studio site) draws itself on a white page.
// tools/sketch.py traces the photo once into pen lines, dark masses to hatch and a few
// coloured areas; here watercolour goes down first, then the pen, then the hatching.
import p5 from "p5";
import * as brush from "p5.brush";

const PAPER = "#f3efe6", PEN = "#2b2824", HATCH = "#7a7366";
// the washes keep the photo's colours, pulled toward the napkin palette
const tint = (hex, k = 0.25) => {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const mix = (c, p) => Math.round(c * (1 - k) + p * k);
  return `rgb(${mix(r, 243)},${mix(g, 239)},${mix(b, 230)})`;
};

export function paintCover(host, src, { onDone, onProgress, box } = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let inst, done = false;
  const sketch = (p) => {
    brush.instance(p);
    let S, w, h, k, ox, oy, phase = 0, i = 0, total = 1, drawn = 0;
    const at = ([x, y]) => [ox + x * k - w / 2, oy + y * k - h / 2];
    p.setup = async () => {
      S = await (await fetch(src)).json();
      w = host.clientWidth; h = host.clientHeight;
      p.createCanvas(w, h, p.WEBGL);
      p.angleMode(p.DEGREES);
      p.pixelDensity(Math.min(devicePixelRatio || 1, 2));
      // where the drawing sits: the box the page gives (in px), else the whole canvas
      const b = box?.(w, h) ?? { x: 0, y: 0, w, h };
      k = Math.min(b.w / S.w, b.h / S.h);
      ox = b.x + (b.w - S.w * k) / 2; oy = b.y + (b.h - S.h * k) / 2;
      brush.scaleBrushes(Math.max(0.9, k * 1.6));
      p.background(PAPER);
      total = S.washes.length + S.lines.length + S.hatch.length;
      if (reduce) { while (!step()) {} brush.set("pen", PAPER, 0.1); brush.line(-w / 2, -h / 2, -w / 2 + 1, -h / 2); phase = 3; }
    };
    // one mark per call; returns true when everything is down
    const step = () => {
      if (phase === 0) {
        if (i >= S.washes.length) { phase = 1; i = 0; return false; }
        const wsh = S.washes[i++];
        brush.noStroke(); brush.noHatch();
        brush.fill(tint(wsh.color), 150); brush.fillBleed(0.22, "out"); brush.fillTexture(0.55, 0.45);
        brush.polygon(wsh.poly.map(at));
        brush.noFill(); drawn++; return false;
      }
      if (phase === 1) {
        if (i >= S.lines.length) { phase = 2; i = 0; return false; }
        const ln = S.lines[i], long = i < 40; i++;
        brush.noFill(); brush.noHatch();
        brush.set(long ? "rotring" : "HB", PEN, long ? 1.1 : 0.9);
        const pts = ln.map(at);
        brush.spline(pts.length === 2 ? [pts[0], [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], pts[1]] : pts, 0.35);
        drawn++; return false;
      }
      if (i >= S.hatch.length) return true;
      const [x1, y1, x2, y2] = S.hatch[i++], a = at([x1, y1]), b = at([x2, y2]);
      brush.noFill(); brush.noHatch();
      brush.set("HB", HATCH, 0.9);
      brush.spline([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], 0);
      drawn++; return false;
    };
    const finish = () => { done = true; p.noLoop(); onProgress?.(1); onDone?.(); };
    p.draw = () => {
      if (!S || done) return;
      // pen lines a few at a time so the drawing takes about five seconds
      const per = phase === 1 ? Math.max(1, Math.ceil(S.lines.length / 160)) : phase === 2 ? Math.max(1, Math.ceil(S.hatch.length / 90)) : 1;
      const t0 = performance.now();
      if (phase === 3) return finish();
      for (let n = 0; n < per && performance.now() - t0 < 24; n++) if (step()) {
        // p5.brush commits a batch of marks when the brush changes: switch once more, then stop next frame
        brush.set("pen", PAPER, 0.1); brush.line(-w / 2, -h / 2, -w / 2 + 1, -h / 2);
        phase = 3; return;
      }
      onProgress?.(drawn / total);
    };
  };
  inst = new p5(sketch, host);
  return { stop: () => { done = true; inst.noLoop(); }, destroy: () => inst.remove() };
}
