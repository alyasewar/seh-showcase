// The cover: the team photo, painted stroke by stroke.
// tools/paint.py paints the photo offline in five layers of curved brush strokes (big washes first,
// fine detail last) and saves them. Here they are laid down again on a canvas, each one with a
// bristle texture, so visitors watch the painting happen. Reduced motion shows it finished at once.

const PAPER = "#f2ede3";

async function load(src) {
  const buf = await (await fetch(src)).arrayBuffer();
  const v = new DataView(buf);
  if (String.fromCharCode(v.getUint8(0), v.getUint8(1), v.getUint8(2), v.getUint8(3)) !== "SEHP") throw new Error("not a stroke file");
  const W = v.getUint16(4, true), H = v.getUint16(6, true), L = v.getUint8(8);
  const radii = []; for (let i = 0; i < L; i++) radii.push(v.getUint8(9 + i));
  let o = 9 + L; const n = v.getUint32(o, true); o += 4;
  const strokes = new Array(n);
  for (let k = 0; k < n; k++) {
    const layer = v.getUint8(o), r = v.getUint8(o + 1), g = v.getUint8(o + 2), b = v.getUint8(o + 3), np = v.getUint8(o + 4); o += 5;
    const pts = new Float32Array(np * 2);
    let x = v.getUint16(o, true), y = v.getUint16(o + 2, true); o += 4;
    pts[0] = x; pts[1] = y;
    for (let i = 1; i < np; i++) { x += v.getInt8(o); y += v.getInt8(o + 1); o += 2; pts[i * 2] = x; pts[i * 2 + 1] = y; }
    strokes[k] = { layer, r, g, b, pts };
  }
  return { W, H, radii, strokes };
}

// a soft stroke with a few darker and lighter bristle tracks inside it
function stroke(ctx, s, R, k, seed) {
  const { pts } = s, n = pts.length / 2;
  const path = (off) => {
    ctx.beginPath();
    if (n === 1) { ctx.moveTo(pts[0] + off, pts[1] + off); ctx.lineTo(pts[0] + off + 0.01, pts[1] + off); return; }
    ctx.moveTo(pts[0] + off, pts[1] - off);
    for (let i = 1; i < n - 1; i++) {
      const mx = (pts[i * 2] + pts[i * 2 + 2]) / 2, my = (pts[i * 2 + 1] + pts[i * 2 + 3]) / 2;
      ctx.quadraticCurveTo(pts[i * 2] + off, pts[i * 2 + 1] - off, mx + off, my - off);
    }
    ctx.lineTo(pts[n * 2 - 2] + off, pts[n * 2 - 1] - off);
  };
  ctx.lineWidth = 2 * R * k;
  ctx.strokeStyle = `rgba(${s.r},${s.g},${s.b},0.92)`;
  path(0); ctx.stroke();
  if (R < 4) return;
  // bristles: thin tracks a shade off the paint colour
  for (let j = 0; j < 3; j++) {
    const t = ((seed * 9301 + j * 49297) % 233280) / 233280, off = (t - 0.5) * R * 1.3 * k, d = t < 0.5 ? -18 : 14;
    ctx.lineWidth = Math.max(1, R * 0.22 * k);
    ctx.strokeStyle = `rgba(${Math.max(0, Math.min(255, s.r + d))},${Math.max(0, Math.min(255, s.g + d))},${Math.max(0, Math.min(255, s.b + d))},0.35)`;
    path(off); ctx.stroke();
  }
}

export function paintCover(host, src, { onDone, onProgress, seconds = 7 } = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas"), ctx = cv.getContext("2d");
  host.appendChild(cv);
  let raf = 0, stopped = false;
  load(src).then(({ W, H, radii, strokes }) => {
    if (stopped) return;
    const dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.5);
    const w = host.clientWidth, h = host.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    cv.style.width = w + "px"; cv.style.height = h + "px";
    // cover-fit the painting; on a portrait phone keep the table and the people in the middle
    const k = Math.max(w / W, h / H);
    ctx.setTransform(k * dpr, 0, 0, k * dpr, (w - W * k) / 2 * dpr, (h - H * k) / 2 * dpr);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    const total = strokes.length;
    if (reduce) { strokes.forEach((s, i) => stroke(ctx, s, radii[s.layer], 1, i)); onProgress?.(1); onDone?.(); return; }
    // later layers have far more strokes; pace them so each layer takes a similar share of the time
    const per = radii.map((_, li) => strokes.filter((s) => s.layer === li).length);
    const share = [0.2, 0.18, 0.2, 0.2, 0.22];
    let i = 0; const t0 = performance.now();
    const due = (t) => {
      let acc = 0, done = 0;
      for (let li = 0; li < per.length; li++) {
        const span = share[li] * seconds * 1000;
        if (t < acc + span) return done + Math.floor(per[li] * Math.min(1, (t - acc) / span));
        acc += span; done += per[li];
      }
      return total;
    };
    const tick = () => {
      if (stopped) return;
      const want = due(performance.now() - t0), f0 = performance.now();
      while (i < want && performance.now() - f0 < 12) { const s = strokes[i]; stroke(ctx, s, radii[s.layer], 1, i); i++; }
      onProgress?.(i / total);
      if (i < total) raf = requestAnimationFrame(tick); else onDone?.();
    };
    raf = requestAnimationFrame(tick);
  }).catch(() => { cv.remove(); onDone?.(); });
  return { stop: () => { stopped = true; cancelAnimationFrame(raf); }, destroy: () => { stopped = true; cancelAnimationFrame(raf); cv.remove(); } };
}
