// Pens shared by the board and the wall: three marker tips and six inks, drawn with perfect-freehand.
// A stroke is stored as { t: tip, c: "#rrggbb", p: [x, y, pressure*100, ...] } with whole numbers,
// the same shape the wall's API accepts.
import { getStroke } from "perfect-freehand";

export const TIPS = {
  chisel: { label: "Highlighter", size: 22, thinning: 0, smoothing: 0.6, streamline: 0.55, opacity: 0.5, blend: "multiply", capped: false },
  bullet: { label: "Marker", size: 9, thinning: 0.2, smoothing: 0.5, streamline: 0.5, opacity: 0.95 },
  fine: { label: "Pen", size: 3.6, thinning: 0.6, smoothing: 0.5, streamline: 0.45, opacity: 1 },
};
export const INKS = [
  ["#6b5446", "Brown"], ["#2f55d4", "Blue"], ["#3f9b5c", "Green"],
  ["#f2c230", "Yellow"], ["#d9443a", "Red"],
];

export function outline(s, scale = 1) {
  const tip = TIPS[s.t] ?? TIPS.fine, pts = [];
  for (let i = 0; i < s.p.length; i += 3) pts.push([s.p[i], s.p[i + 1], s.p[i + 2] / 100]);
  const st = getStroke(pts, { size: tip.size * scale, thinning: tip.thinning, smoothing: tip.smoothing, streamline: tip.streamline, simulatePressure: s.t !== "chisel" && !s.pen, start: { cap: tip.capped !== false }, end: { cap: tip.capped !== false } });
  if (!st.length) return "";
  const d = st.reduce((acc, [x0, y0], i, a) => { const [x1, y1] = a[(i + 1) % a.length]; acc.push(x0.toFixed(1), y0.toFixed(1), ((x0 + x1) / 2).toFixed(1), ((y0 + y1) / 2).toFixed(1)); return acc; }, ["M", st[0][0].toFixed(1), st[0][1].toFixed(1), "Q"]);
  return d.join(" ") + " Z";
}

const NS = "http://www.w3.org/2000/svg";
export function strokePath(s, scale = 1) {
  const tip = TIPS[s.t] ?? TIPS.fine, p = document.createElementNS(NS, "path");
  p.setAttribute("d", outline(s, scale)); p.setAttribute("fill", s.c); p.setAttribute("opacity", tip.opacity);
  if (tip.blend) p.style.mixBlendMode = tip.blend;
  return p;
}

// A marker drawn in SVG: a white barrel, a coloured band, and the tip in the ink colour.
export function markerSVG(tip) {
  const nib = tip === "chisel" ? "M14 22 L14 6 L34 0 L34 22 Z" : tip === "bullet" ? "M14 22 L14 10 Q14 2 24 2 Q34 2 34 10 L34 22 Z" : "M19 22 L19 6 Q19 1 24 1 Q29 1 29 6 L29 22 Z";
  return `<svg viewBox="0 0 48 150" aria-hidden="true">
    <path class="nib" d="${nib}"/>
    <path class="collar" d="M12 22 h24 v10 h-24 z"/>
    <path class="barrel" d="M9 32 Q6 40 6 52 V150 H42 V52 Q42 40 39 32 Z"/>
    <rect class="band" x="6" y="70" width="36" height="14"/>
    <text x="24" y="112" text-anchor="middle">${tip === "chisel" ? "58" : tip === "bullet" ? "24" : "05"}</text>
  </svg>`;
}

// Turns pointer events on a surface into strokes. `toLocal` maps client x/y into the surface's space.
export function sketcher({ surface, toLocal, getTip, getInk, onStroke, layer, scale = () => 1, enabled = () => true }) {
  let cur = null;
  surface.addEventListener("pointerdown", (e) => {
    if (!enabled() || e.button > 0 || e.target.closest("button, a, input, textarea, .pile .n, .cmp")) return;
    e.preventDefault(); surface.setPointerCapture(e.pointerId);
    const q = toLocal(e.clientX, e.clientY);
    cur = { s: { t: getTip(), c: getInk(), pen: e.pointerType === "pen", p: [Math.round(q.x), Math.round(q.y), Math.round((e.pressure || 0.5) * 100)] }, el: null };
    cur.el = strokePath(cur.s, scale()); layer.appendChild(cur.el);
  });
  surface.addEventListener("pointermove", (e) => {
    if (!cur) return;
    for (const ev of e.getCoalescedEvents?.() ?? [e]) {
      const q = toLocal(ev.clientX, ev.clientY);
      cur.s.p.push(Math.round(q.x), Math.round(q.y), Math.round((ev.pressure || 0.5) * 100));
    }
    cur.el.setAttribute("d", outline(cur.s, scale()));
  });
  const end = () => { if (!cur) return; const done = cur; cur = null; if (done.s.p.length < 6) { done.s.p.push(done.s.p[0] + 1, done.s.p[1] + 1, done.s.p[2]); done.el.setAttribute("d", outline(done.s, scale())); } onStroke?.(done.s, done.el); };
  surface.addEventListener("pointerup", end); surface.addEventListener("pointercancel", end);
}

// The toolbar: three markers that rise when picked, five inks and a rainbow for any colour.
export function buildPens(host, { onTip, onInk, tip = "bullet", ink = INKS[1][0] } = {}) {
  host.innerHTML = `<div class="pens" role="radiogroup" aria-label="Pens">${Object.entries(TIPS).map(([k, v]) => `<button class="pen" role="radio" data-tip="${k}" aria-label="${v.label}" aria-checked="false">${markerSVG(k)}</button>`).join("")}</div>
    <div class="inks" role="radiogroup" aria-label="Ink">${INKS.map(([c, n]) => `<button class="ink-dot" role="radio" data-ink="${c}" aria-label="${n}" aria-checked="false" style="--c:${c}"></button>`).join("")}<label class="ink-dot rainbow" aria-label="Any colour"><input type="color" value="#8a4fd8" /></label></div>`;
  const setTip = (t, silent) => { tip = t; host.querySelectorAll(".pen").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.tip === t))); if (!silent) onTip?.(t); };
  const setInk = (c, silent) => {
    ink = c; host.style.setProperty("--ink", c);
    host.querySelectorAll("[data-ink]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.ink === c)));
    host.querySelector(".rainbow").classList.toggle("on", !INKS.some(([x]) => x === c));
    if (!silent) onInk?.(c);
  };
  host.querySelectorAll(".pen").forEach((b) => b.addEventListener("click", () => setTip(b.dataset.tip)));
  host.querySelectorAll("[data-ink]").forEach((b) => b.addEventListener("click", () => setInk(b.dataset.ink)));
  host.querySelector(".rainbow input").addEventListener("input", (e) => setInk(e.target.value));
  setTip(tip, true); setInk(ink, true);
  return { tip: () => tip, ink: () => ink, setTip, setInk };
}
