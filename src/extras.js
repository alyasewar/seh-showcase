// Playful extras for poster day:
//  · draw on the napkin with real pressure ink (perfect-freehand)
//  · a 3D rubber stamp you can spin and press (Zdog)
//  · paper-scrap confetti when the walk ends (canvas-confetti)
//  · the board leans as a phone tilts (DeviceOrientation, no library)
//  · visitor notes through GitHub Discussions (giscus), once the repo exists
import { buildPens, sketcher, strokePath } from "./ink.js";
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

/* ── draw on the napkin: pick a marker in the dock, draw anywhere, tap it again to stop ── */
function drawing({ board, viewport, toBoard, lenis }) {
  const layer = document.createElementNS(NS, "svg");
  layer.setAttribute("class", "ink"); layer.setAttribute("viewBox", `0 0 ${board.offsetWidth} ${board.offsetHeight}`);
  board.appendChild(layer);
  const dock = $("[data-dock]"), undo = $("[data-undo]"), hint = $("[data-drawhint]");
  let on = false, last = null;
  const strokes = [];
  const save = () => { try { localStorage.setItem("napkin-ink2", JSON.stringify(strokes.map((x) => x.s).slice(-200))); } catch {} };
  try { JSON.parse(localStorage.getItem("napkin-ink2") || "[]").forEach((s) => { const el = strokePath(s); layer.appendChild(el); strokes.push({ s, el }); }); } catch {}
  const set = (v) => {
    on = v; document.body.classList.toggle("drawing", on); dock.classList.toggle("is-drawing", on);
    undo.hidden = !on; hint.hidden = !on;
    on ? lenis?.stop() : lenis?.start();
  };
  const pens = buildPens($("[data-dockpens]"), {
    tip: "bullet",
    onTip: (t) => { if (on && t === last) set(false); else set(true); last = t; },
    onInk: () => { if (!on) { set(true); last = pens.tip(); } },
  });
  sketcher({ surface: viewport, layer, toLocal: toBoard, getTip: pens.tip, getInk: pens.ink, enabled: () => on, onStroke: (s, el) => { strokes.push({ s, el }); save(); } });
  undo.addEventListener("click", () => { strokes.pop()?.el.remove(); save(); });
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
