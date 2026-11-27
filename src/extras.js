// Playful extras for poster day:
//  · draw on the napkin with real pressure ink (perfect-freehand)
//  · a 3D rubber stamp you can spin and press (Zdog)
//  · paper-scrap confetti when the walk ends (canvas-confetti)
//  · the board leans as a phone tilts (DeviceOrientation, no library)
//  · visitor notes through GitHub Discussions (giscus), once the repo exists
import { getStroke } from "perfect-freehand";
import Zdog from "zdog";
import confetti from "canvas-confetti";

const $ = (s, r = document) => r.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Fill these in after the public repo exists and Discussions + the giscus app
// are enabled (https://giscus.app gives the ids). Empty = the notes button stays hidden.
export const GISCUS = { repo: "", repoId: "", category: "", categoryId: "" };

/* ── tilt: read by the board's camera ── */
export const tilt = { x: 0, y: 0, r: 0 };
export async function askTilt() {
  try { if (typeof DeviceOrientationEvent?.requestPermission === "function") await DeviceOrientationEvent.requestPermission(); } catch {}
  if (reduce) return;
  let bx = null, by = null;
  addEventListener("deviceorientation", (e) => {
    if (e.gamma == null) return;
    bx ??= e.gamma; by ??= e.beta;
    const gx = Math.max(-1, Math.min(1, (e.gamma - bx) / 25)), gy = Math.max(-1, Math.min(1, (e.beta - by) / 25));
    tilt.x += (gx * 18 - tilt.x) * 0.15; tilt.y += (gy * 14 - tilt.y) * 0.15; tilt.r += (gx * 1.2 - tilt.r) * 0.15;
  }, { passive: true });
}

/* ── draw on the napkin ── */
function svgPath(stroke) {
  if (!stroke.length) return "";
  const d = stroke.reduce((acc, [x0, y0], i, a) => { const [x1, y1] = a[(i + 1) % a.length]; acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2); return acc; }, ["M", ...stroke[0], "Q"]);
  return d.join(" ") + " Z";
}
const INKS = { biro: "#26307a", felt: "#c0233f", crayon: "#e7b21f" };
function drawing({ board, viewport, toBoard, lenis, onChange }) {
  const layer = document.createElementNS(NS, "svg");
  layer.setAttribute("class", "ink"); layer.setAttribute("viewBox", `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
  board.appendChild(layer);
  const bar = $("[data-drawbar]"), toggle = $("[data-draw]");
  let on = false, ink = "biro", cur = null, pts = [];
  const saved = (() => { try { return JSON.parse(localStorage.getItem("napkin-ink") || "[]"); } catch { return []; } })();
  const strokes = [];
  const add = (s) => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", svgPath(getStroke(s.pts, opts(s)))); p.setAttribute("fill", INKS[s.ink]); if (s.ink === "crayon") p.setAttribute("opacity", ".7"); layer.appendChild(p); strokes.push({ s, p }); };
  const opts = (s) => ({ size: s.ink === "crayon" ? 34 : s.ink === "felt" ? 14 : 7, thinning: s.ink === "crayon" ? 0.1 : 0.6, smoothing: 0.5, streamline: 0.45, simulatePressure: !s.pen });
  const save = () => { try { localStorage.setItem("napkin-ink", JSON.stringify(strokes.map((x) => x.s).slice(-200))); } catch {} };
  saved.forEach(add);
  const set = (v) => {
    on = v; document.body.classList.toggle("drawing", on); bar.hidden = !on;
    toggle.setAttribute("aria-pressed", on); toggle.textContent = on ? "done" : "draw";
    on ? lenis?.stop() : lenis?.start();
  };
  toggle.addEventListener("click", () => set(!on));
  bar.querySelectorAll("[data-inkc]").forEach((b) => b.addEventListener("click", () => { ink = b.dataset.inkc; bar.querySelectorAll("[data-inkc]").forEach((x) => x.classList.toggle("on", x === b)); }));
  $("[data-undo]").addEventListener("click", () => { const x = strokes.pop(); x?.p.remove(); save(); });
  $("[data-wipe]").addEventListener("click", () => { strokes.splice(0).forEach((x) => x.p.remove()); save(); });
  viewport.addEventListener("pointerdown", (e) => {
    if (!on || e.target.closest("button, a, .pile .n, .cmp")) return;
    e.preventDefault(); viewport.setPointerCapture(e.pointerId);
    const b = toBoard(e.clientX, e.clientY);
    pts = [[b.x, b.y, e.pressure || 0.5]];
    cur = { s: { ink, pen: e.pointerType === "pen", pts }, p: document.createElementNS(NS, "path") };
    cur.p.setAttribute("fill", INKS[ink]); if (ink === "crayon") cur.p.setAttribute("opacity", ".7");
    layer.appendChild(cur.p); onChange?.(ink);
  });
  viewport.addEventListener("pointermove", (e) => {
    if (!cur) return;
    const b = toBoard(e.clientX, e.clientY);
    pts.push([b.x, b.y, e.pressure || 0.5]);
    cur.p.setAttribute("d", svgPath(getStroke(pts, opts(cur.s))));
  });
  const end = () => { if (!cur) return; strokes.push(cur); cur = null; save(); };
  viewport.addEventListener("pointerup", end); viewport.addEventListener("pointercancel", end);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && on) set(false); });
}

/* ── the 3D rubber stamp on the end card ── */
function stamp(card) {
  const cv = $("[data-stamp3d]"); if (!cv) return;
  const illo = new Zdog.Illustration({ element: cv, dragRotate: true, rotate: { x: -Zdog.TAU / 9, y: Zdog.TAU / 8 }, zoom: cv.width / 160, resize: false });
  const red = "#c0233f", wood = "#b9824a", dark = "#7a4f28";
  new Zdog.Cylinder({ addTo: illo, diameter: 92, length: 10, stroke: 2, color: red, backface: "#8e1c14", rotate: { x: Zdog.TAU / 4 }, translate: { y: 36 } });
  new Zdog.Cylinder({ addTo: illo, diameter: 80, length: 16, stroke: 2, color: "#2a2826", rotate: { x: Zdog.TAU / 4 }, translate: { y: 22 } });
  new Zdog.Cylinder({ addTo: illo, diameter: 26, length: 46, stroke: 2, color: wood, backface: dark, rotate: { x: Zdog.TAU / 4 }, translate: { y: -10 } });
  new Zdog.Shape({ addTo: illo, stroke: 46, color: wood, translate: { y: -44 } });
  new Zdog.Ellipse({ addTo: illo, diameter: 70, stroke: 3, color: "#f2ede3", rotate: { x: Zdog.TAU / 4 }, translate: { y: 42 } });
  let spinning = true, last = 0;
  cv.addEventListener("pointerdown", () => (spinning = false));
  const tick = (t) => { if (spinning && !reduce) illo.rotate.y += Math.min(0.05, (t - last) / 1000) * 0.9; last = t; illo.updateRenderGraph(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  // pressing the stamp leaves a print on the card
  const press = $("[data-press]");
  press?.addEventListener("click", () => {
    const mark = document.createElement("div");
    mark.className = "print"; mark.textContent = "DEMO EXCHANGE · SAMPLE";
    mark.style.setProperty("--r", `${(Math.random() * 30 - 15).toFixed(1)}deg`);
    mark.style.left = `${10 + Math.random() * 70}%`; mark.style.top = `${10 + Math.random() * 60}%`;
    card.appendChild(mark);
    illo.translate.y = 18; setTimeout(() => (illo.translate.y = 0), 140);
    paperConfetti(0.35);
  });
}

/* ── confetti made of paper scraps in the napkin colours ── */
export function paperConfetti(power = 1) {
  if (reduce) return;
  const colors = ["#f2c230", "#e0507a", "#6f9fe8", "#f08a3a", "#26307a", "#f2ede3"];
  const fire = (o) => confetti({ colors, shapes: ["square"], scalar: 1.4, ticks: 260, gravity: 0.9, drift: 0.2, zIndex: 80, ...o });
  fire({ particleCount: Math.round(90 * power), spread: 80, origin: { x: 0.2, y: 0.75 }, angle: 60 });
  fire({ particleCount: Math.round(90 * power), spread: 80, origin: { x: 0.8, y: 0.75 }, angle: 120 });
}

/* ── visitor notes via giscus ── */
function notes() {
  const btn = $("[data-notes]"), panel = $("[data-notespanel]");
  if (!btn || !GISCUS.repo) { btn?.remove(); return; }
  let loaded = false;
  btn.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    if (loaded) return; loaded = true;
    const s = document.createElement("script");
    s.src = "https://giscus.app/client.js"; s.async = true; s.crossOrigin = "anonymous";
    Object.entries({ repo: GISCUS.repo, "repo-id": GISCUS.repoId, category: GISCUS.category, "category-id": GISCUS.categoryId, mapping: "specific", term: "napkin", "reactions-enabled": "1", "emit-metadata": "0", "input-position": "top", theme: "light", lang: "en", loading: "lazy" })
      .forEach(([k, v]) => s.setAttribute(`data-${k}`, v));
    panel.querySelector("[data-giscus]").appendChild(s);
  });
  panel.querySelector("[data-notesclose]").addEventListener("click", () => (panel.hidden = true));
}

export function initExtras(api) {
  drawing(api);
  stamp($("[data-end] .card"));
  notes();
  addEventListener("board:end", () => paperConfetti(1));
}
