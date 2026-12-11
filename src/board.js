import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import rough from "roughjs";
import { BOARD, STOPS, ITEMS } from "./board-data.js";
import { sound } from "./sound.js";
import { initGate } from "./gate.js";
import { initCinema } from "./cinema.js";
import { initExtras, tilt } from "./extras.js";
import { highlight } from "@highlighters/core";
import { startLive, liveSentence } from "./live.js";

gsap.registerPlugin(ScrollTrigger);
// Phones: the address bar showing or hiding must not re-measure the scroll and make the board jump.
ScrollTrigger.config({ ignoreMobileResize: true });
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = gsap.utils.random;
const NS = "http://www.w3.org/2000/svg";
const gen = rough.generator();

// Phones get a light board: no scroll-driven camera (it ran iPhone Safari out of memory), swipes glide
// from view to view, and the expensive paint effects are off (board.css, html.lite).
const LITE = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
document.documentElement.classList.toggle("lite", LITE);
const lenis = reduce || LITE ? null : new Lenis({ lerp: 0.085 });
if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }

const board = $("[data-board]");
const itemsEl = $("[data-items]");
const svg = $("[data-thread]");
svg.setAttribute("viewBox", `0 0 ${BOARD.w} ${BOARD.h}`);

/* a torn napkin edge, made once */
(function deckle() {
  const pts = [], W = BOARD.w, H = BOARD.h, j = () => rand(-14, 14);
  for (let x = 0; x <= W; x += 40) pts.push(`${x + j()}px ${18 + j()}px`);
  for (let y = 0; y <= H; y += 40) pts.push(`${W - 18 + j()}px ${y + j()}px`);
  for (let x = W; x >= 0; x -= 40) pts.push(`${x + j()}px ${H - 18 + j()}px`);
  for (let y = H; y >= 0; y -= 40) pts.push(`${18 + j()}px ${y + j()}px`);
  const inner = pts.map((p) => p.replace(/px/g, "")).join(" ");
  const f = document.createElementNS(NS, "svg");
  f.setAttribute("class", "deckle"); f.setAttribute("viewBox", `-60 -60 ${W + 120} ${H + 120}`); f.setAttribute("preserveAspectRatio", "none"); f.setAttribute("aria-hidden", "true");
  f.innerHTML = `<path fill="#ebe5d8" fill-rule="evenodd" d="M-60 -60 H${W + 60} V${H + 60} H-60 Z M${inner.split(" ").reduce((a, v, i) => a + (i % 2 ? "," : (i ? " L" : "")) + v, "")} Z" />`;
  board.appendChild(f);
})();

/* rough.js drawable → <path> elements, each ready to be drawn in */
function roughPaths(drawable, { stroke, width = 2, opacity = 1, filter } = {}) {
  const g = document.createElementNS(NS, "g");
  if (filter) g.setAttribute("filter", filter);
  for (const set of gen.toPaths(drawable)) {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", set.d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", stroke || set.stroke);
    p.setAttribute("stroke-width", width || set.strokeWidth);
    p.setAttribute("opacity", opacity);
    p.setAttribute("stroke-linecap", "round");
    g.appendChild(p);
  }
  return g;
}
function overlay(parent, x, y, w, h, cls = "rough") {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("class", cls);
  s.setAttribute("width", w); s.setAttribute("height", h);
  s.setAttribute("viewBox", `0 0 ${w} ${h}`);
  s.style.left = `${x}px`; s.style.top = `${y}px`;
  parent.appendChild(s);
  return s;
}
// Varied pastel risograph marker highlights (blue, mint-green, blush coral-red, warm apricot-orange — never all yellow!)
const FELT = ["#b8d2fa", "#bde4d4", "#f5b8bc", "#fad0a7"];
const INK_OF = { "#b8d2fa": "b", "#bde4d4": "g", "#f5b8bc": "p", "#fad0a7": "o" };
function hatch(w, h, color) {
  return roughPaths(gen.rectangle(4, h * 0.16, w - 8, h * 0.72, { stroke: "none", fill: color, fillStyle: "zigzag", hachureAngle: -62, hachureGap: Math.max(5, h * 0.12), fillWeight: Math.max(3, h * 0.13), roughness: 2.2, bowing: 2 }), { stroke: color, width: Math.max(3, h * 0.13), opacity: 0.78 });
}

/* split every text node into one span per letter, so letters can crumble */
function letters(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const frag = document.createDocumentFragment();
    for (const c of n.textContent) {
      if (c === " ") { frag.appendChild(document.createTextNode(" ")); continue; }
      const s = document.createElement("span"); s.className = "ch"; s.textContent = c; frag.appendChild(s);
    }
    n.replaceWith(frag);
  }
  return root;
}

/* ── build the board ── */
const PINS = ["p-red", "p-blue", "p-yellow"];
let feltN = 0;
const els = ITEMS.map((d, n) => {
  const el = document.createElement(d.t === "link" ? "a" : "div");
  el.className = `it ${d.t === "mk" ? "strip" : d.t}`;
  el.style.left = `${d.x}px`; el.style.top = `${d.y}px`;
  if (d.w && d.t !== "box") el.style.width = `${d.w}px`;
  el.style.setProperty("--rot", `${d.rot ?? ((n * 37) % 7) - 3}deg`);
  if (["pin", "note", "hl", "receipt", "compare"].includes(d.t)) el.classList.add("pinned", PINS[n % 3]);
  if (d.scrap) el.classList.add("scrap");
  switch (d.t) {
    case "mk":
      el.classList.add(d.size >= 80 ? "big" : "small", d.color); el.style.fontSize = `${d.size}px`;
      if (/^[\dQ→\s]+$/.test(d.text)) el.classList.add("num");
      el.innerHTML = `<span class="write">${d.text}</span>`;
      if (d.size >= 80) el.dataset.felt = d.felt || FELT[feltN++ % FELT.length];
      break;
    case "pin": el.innerHTML = `<img src="${d.src}" alt="${d.cap}" /><div class="cap">${d.cap}</div>`; break;
    case "sketch": el.innerHTML = `<div class="frame"></div><div class="cap"><span class="write">${d.cap}</span></div>`; break;
    case "note": el.classList.add(d.color === "yellow" ? (n % 2 ? "mint" : "apricot") : d.color); el.innerHTML = d.text; break;
    case "hl": el.dataset.felt = d.felt || FELT[feltN++ % FELT.length]; el.innerHTML = `<mark>${d.text}</mark>`; break;
    case "erase": el.style.fontSize = `${d.size}px`; el.innerHTML = `<span class="wrong"><span class="write">${d.wrong}</span></span><span class="right ${d.color} write">${d.right}</span>`; break;
    case "video":
      el.innerHTML = `<video src="./film/teaser.mp4" poster="./film/poster.jpg" muted loop playsinline preload="metadata"></video><span class="tagline">preview · no sound</span><button class="play" aria-label="Play the film with sound"></button><div class="cap"><span>${d.cap}</span><span>English voice</span></div>`;
      break;
    case "strike": el.innerHTML = `<span class="write">${d.text}</span>`; break;
    case "receipt": el.innerHTML = `<h4>MERGED · github.com</h4>${d.lines.map((l) => `<p>${l}</p>`).join("")}`; break;
    case "compare": el.innerHTML = `<div class="cmp"><img src="${d.before}" alt="Today screen before the redesign" /><div class="after"><img src="${d.after}" alt="Today screen after the redesign" /></div><i class="knob"></i><div class="tags"><span>before</span><span>after</span></div></div><div class="cap">${d.cap}</div>`; break;
    case "link": el.href = d.href; el.innerHTML = `<span class="write">${d.text}</span>`; el.dataset.felt = d.felt || FELT[feltN++ % FELT.length]; break;
    case "box": el.style.width = `${d.w}px`; el.style.height = `${d.h}px`; break;
    case "pile":
      el.style.height = `${d.h}px`;
      el.innerHTML = d.notes.map((t, i) => `<div class="n" style="left:${(i * 137) % (d.w - 190)}px;top:${(i * 83) % (d.h - 90)}px;transform:rotate(${((i * 47) % 17) - 8}deg)">${t}</div>`).join("") + `<span class="count">${d.notes.length} notes from one meeting</span>`;
      break;
    case "feed":
      el.innerHTML = `<h4><span>activity · Linear + GitHub</span><b data-n>0</b></h4><ol>${d.lines.slice().reverse().map(([day, src, t]) => `<li><span>${day}</span><i class="${src}">${src === "ln" ? "LIN" : src.toUpperCase()}</i><span>${t}</span></li>`).join("")}</ol>`;
      break;
  }
  itemsEl.appendChild(el);
  return el;
});

/* hand-drawn decorations need real sizes, so they are added after fonts load */
function decorate() {
  ITEMS.forEach((d, n) => {
    const el = els[n];
    el.querySelectorAll(".rough, .hatch").forEach((x) => x.remove());
    const W = el.offsetWidth, H = el.offsetHeight;
    if (el.dataset.felt && (d.t === "mk" || d.t === "link")) {
      // felt highlighter behind the heading, plus a biro underline
      const s = overlay(el, -10, H * 0.1, W + 20, H * 0.9, "hatch");
      s.appendChild(hatch(W + 20, H * 0.9, el.dataset.felt));
      if (d.t === "mk") {
        const u = overlay(el, 0, H - 6, W, 30);
        u.appendChild(roughPaths(gen.line(6, 8, W - 6, 10, { roughness: 1.6, bowing: 3 }), { stroke: "#284fb5", width: 3 }));
        u.appendChild(roughPaths(gen.line(30, 20, W - 40, 22, { roughness: 1.4, bowing: 2 }), { stroke: "#284fb5", width: 2, opacity: 0.6 }));
      }
    }
    if (d.t === "hl") el.dataset.ink = "pending"; // real marker ink from Highlighters, laid on after the build (inkHighlights)
    if (d.t === "strike") {
      const s = overlay(el, -W * 0.1, -320, W * 1.2, 380);
      s.appendChild(roughPaths(gen.line(20, 20, W * 1.1, 360, { roughness: 2.5 }), { stroke: "#e26d72", width: 12 }));
      s.appendChild(roughPaths(gen.line(W * 1.1, 30, 30, 350, { roughness: 2.5 }), { stroke: "#e26d72", width: 12 }));
    }
    if (d.t === "box") {
      const s = overlay(el, -20, -20, d.w + 40, d.h + 40);
      s.appendChild(roughPaths(gen.ellipse((d.w + 40) / 2, (d.h + 40) / 2, d.w, d.h, { roughness: 2.2, bowing: 3 }), { stroke: "#e26d72", width: 9 }));
    }
    if (d.t === "erase") {
      const wrong = el.querySelector(".wrong"), w = wrong.offsetWidth, h = wrong.offsetHeight;
      const s = overlay(wrong, -w * 0.04, 0, w * 1.08, h, "scrib");
      const pts = []; for (let k = 0; k <= 14; k++) pts.push([w * 0.04 + (k / 14) * w, h * (k % 2 ? 0.72 : 0.34) + rand(-6, 6)]);
      s.appendChild(roughPaths(gen.linearPath(pts, { roughness: 1.8 }), { stroke: "#e26d72", width: Math.max(4, h * 0.07) }));
    }
    if ((d.t === "pin" || d.t === "compare" || d.t === "video") && !el.dataset.waved) wave(el);
    if (d.t === "sketch" && !el.dataset.built) sketch(el, d);
  });
}

/* a pencil sketch revealed by scribbles: the image sits under a mask whose
   white strokes are drawn in, zigzag by zigzag */
function sketch(el, d) {
  el.dataset.built = "1";
  const img = new Image();
  img.onload = () => {
    const w = 1000, h = Math.round((img.naturalHeight / img.naturalWidth) * w);
    const id = `m${Math.random().toString(36).slice(2, 8)}`;
    const art = document.createElementNS(NS, "svg");
    art.setAttribute("class", "art"); art.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const mask = roughPaths(gen.rectangle(-40, -40, w + 80, h + 80, { stroke: "none", fill: "#fff", fillStyle: "zigzag", hachureAngle: -40, hachureGap: 46, fillWeight: 70, roughness: 3 }), { stroke: "#fff", width: 72 });
    art.innerHTML = `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"></mask></defs><image href="${d.src}" width="${w}" height="${h}" mask="url(#${id})" />`;
    art.querySelector("mask").appendChild(mask);
    el.querySelector(".frame").appendChild(art);
    el.dataset.ready = "1";
  };
  img.onerror = () => { el.style.display = "none"; };
  img.src = d.src;
}

/* images arrive as a field of the project's numbers that ripples into the
   picture (after the pixel wave Sol made for the exhibit, redone as a scrubbed
   effect with our own figures) */
const DIGITS = "345 49 94 13 30 22 1:30 0 6 ".split("");
function wave(el) {
  el.dataset.waved = "1";
  let img = el.querySelector("img");
  if (!img && el.querySelector("video")) { img = new Image(); img.src = el.querySelector("video").poster; }
  if (!img) return;
  const go = () => {
    const W = 520, H = Math.max(10, Math.round(W * img.naturalHeight / img.naturalWidth));
    const cv = document.createElement("canvas"); cv.className = "wave"; cv.width = W; cv.height = H;
    cv.style.width = `calc(100% - 32px)`; cv.style.height = "auto"; cv.style.aspectRatio = `${W} / ${H}`;
    (el.querySelector(".cmp") || el.querySelector("video") || img).after(cv);
    const src = document.createElement("canvas"); src.width = W; src.height = H; src.getContext("2d").drawImage(img, 0, 0, W, H);
    const cell = 7, cols = Math.ceil(W / cell), rows = Math.ceil(H / cell);
    const small = document.createElement("canvas"); small.width = cols; small.height = rows;
    const sp = small.getContext("2d"); sp.drawImage(img, 0, 0, cols, rows);
    let px; try { px = sp.getImageData(0, 0, cols, rows).data; } catch { cv.remove(); return; }
    const glyph = document.createElement("canvas"); glyph.width = W; glyph.height = H;
    const gp = glyph.getContext("2d"); gp.fillStyle = "#fbf7ef"; gp.fillRect(0, 0, W, H); gp.font = `${cell + 1}px Typeka, monospace`; gp.textBaseline = "top";
    let k = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = (r * cols + c) * 4, v = 0.21 * px[i] + 0.72 * px[i + 1] + 0.07 * px[i + 2];
      if (v > 235) continue;
      gp.fillStyle = v < 90 ? "#284fb5" : v < 170 ? "#525d78" : "#b8b2a5";
      gp.fillText(DIGITS[k++ % DIGITS.length], c * cell, r * cell);
    }
    const p = cv.getContext("2d");
    el._wave = (t) => {
      if (t >= 1) { cv.style.display = "none"; return; }
      cv.style.display = "block";
      p.fillStyle = "#fbf7ef"; p.fillRect(0, 0, W, H);
      for (let y = 0; y < H; y += 4) {
        const g = Math.abs(y / H - 0.5), local = Math.min(1, Math.max(0, (t * 1.4 - g * 0.4)));
        const lift = Math.sin(local * Math.PI), dx = Math.round(Math.sin(g * 22 - t * 9) * lift * 26);
        const band = Math.min(4, H - y);
        p.globalAlpha = 1; p.drawImage(glyph, 0, y, W, band, dx, y, W, band);
        p.globalAlpha = Math.min(1, Math.max(0, (local - 0.45) * 2)); p.drawImage(src, 0, y, W, band, dx, y, W, band);
      }
      p.globalAlpha = 1;
    };
    el._wave(0);
  };
  if (img.complete && img.naturalWidth) go(); else img.addEventListener("load", go, { once: true });
}

/* where a letter lands: a little heap at the foot of its card */
function offsetIn(el, anc) { let x = 0, y = 0, e = el; while (e && e !== anc) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y }; }
function heapTarget(ch, item, spread = 0.2) {
  const o = offsetIn(ch, item);
  const W = item.offsetWidth, H = item.offsetHeight;
  const r = Math.random() + Math.random() - 1;
  const tx = W / 2 + r * W * spread, ty = H + 30 - (1 - Math.abs(r)) * Math.random() * 40;
  return { x: tx - (o.x + ch.offsetWidth / 2), y: ty - (o.y + ch.offsetHeight / 2), rotation: rand(-200, 200), scale: rand(0.18, 0.32) };
}

/* ── the red thread, wound pin to pin ── */
const anchorsIdx = ITEMS.map((d, i) => (["pin", "receipt", "hl", "compare", "sketch", "video", "feed"].includes(d.t) ? i : -1)).filter((i) => i >= 0);
let threads = [];
function pinPoint(i) {
  const d = ITEMS[i], el = els[i];
  const h = el.offsetHeight, a = ((d.rot ?? 0) * Math.PI) / 180;
  return { x: d.x + (Math.sin(a) * h) / 2, y: d.y - (Math.cos(a) * h) / 2 + 4 };
}
function makeThreads() {
  svg.innerHTML = "";
  threads = [];
  for (let k = 1; k < anchorsIdx.length; k++) {
    const A = pinPoint(anchorsIdx[k - 1]), B = pinPoint(anchorsIdx[k]);
    const dist = Math.hypot(B.x - A.x, B.y - A.y);
    if (dist > 1500 || ITEMS[anchorsIdx[k - 1]].ch !== ITEMS[anchorsIdx[k]].ch) continue; // thread stays inside a chapter
    const cx = (A.x + B.x) / 2, cy = (A.y + B.y) / 2 + Math.min(260, dist * 0.12 + 30);
    const pts = [];
    for (let s = 0; s <= 48; s++) { const t = s / 48; pts.push([(1 - t) ** 2 * A.x + 2 * (1 - t) * t * cx + t * t * B.x, (1 - t) ** 2 * A.y + 2 * (1 - t) * t * cy + t * t * B.y]); }
    const paths = ["shadow", "base", "twist"].map((c) => { const p = document.createElementNS(NS, "path"); p.setAttribute("class", c); svg.appendChild(p); return p; });
    threads.push({ to: anchorsIdx[k], pts, prog: { p: 0 }, paths });
  }
}
function drawThread(th) {
  if (th.prog.p <= 0.001) { th.paths.forEach((p) => p.setAttribute("d", "")); return; }
  const n = Math.max(1, Math.round(th.prog.p * (th.pts.length - 1)));
  const pts = th.pts.slice(0, n + 1);
  const d = "M" + pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" L");
  const ds = "M" + pts.map((q) => `${(q[0] + 5).toFixed(1)} ${(q[1] + 9).toFixed(1)}`).join(" L");
  th.paths[0].setAttribute("d", ds); th.paths[1].setAttribute("d", d); th.paths[2].setAttribute("d", d);
}

/* no pen in hand and no scratching (Alya, 27 Nov): the drawing speaks */
function instrument() {}
// follow the right edge of a revealed line box
function edge(el, p) {
  const r = el.getClientRects(); if (!r.length) return null;
  const total = Array.from(r).reduce((a, b) => a + b.width, 0);
  let left = p * total, box = r[r.length - 1];
  for (const b of r) { if (left <= b.width) { box = b; break; } left -= b.width; }
  return { x: box.left + Math.min(left, box.width), y: box.top + box.height * 0.72, h: box.height };
}

/* ── the camera: each chapter is framed to fit everything in it ── */
const cam = { x: 4000, y: 2600, s: 0.2, r: 0 };
let frames = {};
let boxes = [];
function measureFrames() {
  frames = {};
  boxes = ITEMS.map((d, n) => { const el = els[n], w = el.offsetWidth || 200, h = el.offsetHeight || 100, ex = d.t === "strike" ? 320 : 0; return { x0: d.x - w / 2, x1: d.x + w / 2, y0: d.y - h / 2 - ex, y1: d.y + h / 2 }; });
  ITEMS.forEach((d, n) => {
    const el = els[n];
    if (el.style.display === "none") return;
    const w = el.offsetWidth || 200, h = el.offsetHeight || 100;
    const extra = d.t === "strike" ? 320 : 0;
    const f = (frames[d.ch] ??= { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
    f.x0 = Math.min(f.x0, d.x - w / 2); f.x1 = Math.max(f.x1, d.x + w / 2);
    f.y0 = Math.min(f.y0, d.y - h / 2 - extra); f.y1 = Math.max(f.y1, d.y + h / 2);
  });
}
const phoneScale = () => (innerWidth < 700 ? innerWidth / 950 : 0);
const comfy = () => 0.95 * Math.min(innerWidth / 1700, innerHeight / 1050);
function fitBox(f) {
  const vw = innerWidth, vh = innerHeight, pad = 90, top = 100, bottom = 50;
  const pad2 = 60, top2 = 80, bottom2 = 110; // clear of the masthead and the walk bar
  const s = Math.min((vw - pad2 * 2) / (f.x1 - f.x0), (vh - top2 - bottom2) / (f.y1 - f.y0), phoneScale() || comfy() * 1.5);
  // keep the camera on the napkin: never show past its edges
  const hw = vw / 2 / s, hh = vh / 2 / s, clamp = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
  return { x: clamp((f.x0 + f.x1) / 2, hw - 40, BOARD.w - hw + 40), y: clamp((f.y0 + f.y1) / 2 - (top2 - bottom2) / 2 / s, hh - 60, BOARD.h - hh + 60), s };
}
// a chapter too tall to read in one view is walked in windows, top to bottom
function windowsFor(id) {
  const idx = ITEMS.map((d, n) => n).filter((n) => ITEMS[n].ch === id && els[n].style.display !== "none");
  // desktop: one view per chapter. phone: close-up pieces, so the writing stays readable
  const ps = phoneScale();
  // desktop too: never shrink a chapter below a readable size; a taller one is walked in two views
  const dm = 0.5 * Math.min(innerHeight / 900, innerWidth / 1440);
  const visH = ps ? (innerHeight - 200) / ps : (innerHeight - 200) / dm, visW = ps ? (innerWidth - 60) / ps : (innerWidth - 140) / dm;
  const sorted = idx.slice().sort((a, b) => boxes[a].y0 - boxes[b].y0);
  const groups = [];
  for (const n of sorted) {
    const g = groups[groups.length - 1], b = boxes[n];
    if (g && b.y1 - g.f.y0 <= visH && Math.max(g.f.x1, b.x1) - Math.min(g.f.x0, b.x0) <= visW * 1.25) {
      g.items.push(n); g.f = { x0: Math.min(g.f.x0, b.x0), x1: Math.max(g.f.x1, b.x1), y0: g.f.y0, y1: Math.max(g.f.y1, b.y1) };
    } else groups.push({ items: [n], f: { ...b } });
  }
  return groups;
}
function viewFor(stop) {
  const vw = innerWidth, vh = innerHeight;
  if (stop.s === "fit") return { x: BOARD.w / 2, y: BOARD.h / 2, s: Math.min(vw / (BOARD.w + 300), vh / (BOARD.h + 400)) };
  if (stop.s === "row") return { x: stop.x, y: stop.y, s: Math.min(vw / 7400, vh / 2000) };
  const f = frames[stop.id];
  if (!f) return { x: stop.x, y: stop.y, s: stop.s * Math.min(vw / 1700, vh / 1050) };
  const pad = 90, top = 100, bottom = 50; // keep clear of the header and the progress bar
  const s = Math.min((vw - pad * 2) / (f.x1 - f.x0), (vh - top - bottom - pad) / (f.y1 - f.y0), 1.1 * Math.min(vw / 1700, vh / 1050) * 1.6);
  return { x: (f.x0 + f.x1) / 2, y: (f.y0 + f.y1) / 2 - (top - bottom) / 2 / s, s };
}
const render = () => { board.style.transform = `translate(${innerWidth / 2 + tilt.x}px, ${innerHeight / 2 + tilt.y}px) rotate(${cam.r + tilt.r}deg) scale(${cam.s}) translate(${-cam.x}px, ${-cam.y}px)`; };
// screen point → board point (for drawing on the napkin)
const toBoard = (cx, cy) => {
  const a = (-(cam.r + tilt.r) * Math.PI) / 180, dx = cx - (innerWidth / 2 + tilt.x), dy = cy - (innerHeight / 2 + tilt.y);
  return { x: (dx * Math.cos(a) - dy * Math.sin(a)) / cam.s + cam.x, y: (dx * Math.sin(a) + dy * Math.cos(a)) / cam.s + cam.y };
};
gsap.ticker.add(() => { if (Math.abs(tilt.x) + Math.abs(tilt.y) > 0.05) render(); });

/* ── what happens on arrival at each stop ── */
const REVEAL = "inset(-300% -50% -300% -50%)";
const writeTime = (len) => Math.min(1.1, 0.35 + len * 0.02);
function drawIn(tl, paths, at, dur, kind, onEach) {
  // Hide every path until its stroke actually starts (prevents round stroke-linecap dots appearing before scratching!)
  paths.forEach((p) => {
    const L = p.getTotalLength();
    p.style.strokeDasharray = `${L}`;
    p.style.strokeDashoffset = `${L}`;
    p.style.visibility = "hidden";
  });
  const tw = { p: 0 };
  tl.to(tw, { p: 1, duration: dur, ease: "none", onUpdate: () => {
    const n = paths.length, f = tw.p * n, i = Math.min(n - 1, Math.floor(f));
    paths.forEach((p, k) => {
      const L = parseFloat(p.style.strokeDasharray);
      if (tw.p <= 0.001 || k > i) {
        p.style.visibility = "hidden";
        p.style.strokeDashoffset = `${L}`;
      } else if (k < i) {
        p.style.visibility = "visible";
        p.style.strokeDashoffset = "0";
      } else {
        const seg = f - i;
        p.style.visibility = seg > 0.004 ? "visible" : "hidden";
        p.style.strokeDashoffset = `${L * (1 - seg)}`;
      }
    });
    if (tw.p > 0.001 && tw.p < 0.999 && onEach) onEach(paths[i], f - i);
  } }, at);
}
function penAt(path, t, kind, ink) {
  const L = path.getTotalLength(), pt = path.getPointAtLength(L * t);
  const m = path.getScreenCTM(); if (!m) return;
  const x = m.a * pt.x + m.c * pt.y + m.e, y = m.b * pt.x + m.d * pt.y + m.f;
  instrument(kind, x, y, 30 * m.a, ink);
}
function writeIn(tl, el, at, dur, kind) {
  const tw = { p: 0 };


  tl.to(el, { clipPath: REVEAL, duration: dur, ease: "none", onUpdate: function () {
    const e = edge(el, this.progress());
    if (e && this.progress() > 0.01 && this.progress() < 0.99) instrument(kind, e.x, e.y, e.h);
  } }, at);
  return tw;
}
function enter(el, d, n, tl, at) {
  const th = threads.find((x) => x.to === n);
  const lead = th ? 0.35 : 0;
  if (th) { tl.to(th.prog, { p: 1, duration: 0.55, ease: "power1.inOut", onStart: () => sound.zip(), onUpdate: () => drawThread(th) }, at); at += lead; }
  switch (d.t) {
    case "mk": {
      const big = d.size >= 80;
      tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, at); // hidden until its turn, ink and all
      writeIn(tl, el.querySelector(".write"), at, writeTime(d.text.length), big || d.color !== "black" && d.color ? "biro" : "pencil");
      if (!big) return lead + 0.3;
      const t1 = at + writeTime(d.text.length);
      const hatchPaths = $$(".hatch path", el), under = $$(".rough path", el);
      drawIn(tl, hatchPaths, t1, 0.8, "felt", (p, t) => penAt(p, t, "felt", INK_OF[el.dataset.felt]));
      drawIn(tl, under, t1 + 0.8, 0.35, "biro", (p, t) => penAt(p, t, "biro"));
      return lead + 0.9;
    }
    case "link": {
      tl.from(el, { autoAlpha: 0, duration: 0.1 }, at);
      writeIn(tl, el.querySelector(".write"), at, writeTime(d.text.length), "biro");
      drawIn(tl, $$(".hatch path", el), at + writeTime(d.text.length), 0.5, "felt", (p, t) => penAt(p, t, "felt", INK_OF[el.dataset.felt]));
      return 0.5;
    }
    case "pin": {
      tl.from(el, { y: -140, autoAlpha: 0, rotation: (d.rot || 0) + 12, duration: 0.45, ease: "back.out(1.6)", onComplete: () => sound.tap() }, at);
      const w = { t: 0 };
      tl.fromTo(w, { t: 0 }, { t: 1, duration: 0.9, ease: "none", onUpdate: () => el._wave?.(w.t) }, at + 0.3);
      return lead + (ITEMS.slice(n + 1).some((x) => x.ch === d.ch) ? 0.5 : 1.25); // the last picture finishes before the chapter ends
    }
    case "video": {
      const w = { t: 0 };
      tl.from(el, { y: -140, autoAlpha: 0, rotation: 8, duration: 0.45, ease: "back.out(1.6)", onComplete: () => sound.tap() }, at)
        .fromTo(w, { t: 0 }, { t: 1, duration: 1, ease: "none", onUpdate: () => el._wave?.(w.t) }, at + 0.3);
      return lead + 0.9;
    }
    case "sketch": {
      if (!el.dataset.ready) { tl.from(el, { autoAlpha: 0, duration: 0.3 }, at); return 0.2; }
      const mask = $$("mask path", el);
      drawIn(tl, mask, at, 1.6, "pencil", (p, t) => penAt(p, t, "pencil"));
      writeIn(tl, el.querySelector(".cap .write"), at + 1.6, 0.5, "pencil");
      return lead + 1.4;
    }
    case "compare":
      {
        const w = { t: 0 };
        tl.from(el, { y: -140, autoAlpha: 0, rotation: 8, duration: 0.45, ease: "back.out(1.6)", onComplete: () => sound.tap() }, at)
          .fromTo(w, { t: 0 }, { t: 1, duration: 0.8, ease: "none", onUpdate: () => el._wave?.(w.t) }, at + 0.3)
          .fromTo(el, { "--cut": "100%" }, { "--cut": "50%", duration: 0.8, ease: "power2.inOut" }, at + 1.1);
      }
      return lead + 1.1;
    case "note":
      tl.from(el, { scale: 0.5, autoAlpha: 0, rotation: (d.rot || 0) - 18, duration: 0.4, ease: "back.out(2.2)", onComplete: () => sound.tap() }, at);
      return 0.12;
    case "hl":
      tl.from(el, { y: -60, autoAlpha: 0, duration: 0.3, ease: "back.out(2)", onComplete: () => sound.tap() }, at);
      return lead + 0.8;
    case "erase": {
      // first try in pencil, scribbled out like a child would, then written properly
      const ws = el.querySelector(".wrong .write"), right = el.querySelector(".right");
      tl.set(el, { autoAlpha: 1 }, at);
      writeIn(tl, ws, at, writeTime(d.wrong.length), "pencil");
      const t0 = at + writeTime(d.wrong.length) + 0.25;
      drawIn(tl, $$(".scrib path", el), t0, 0.45);
      writeIn(tl, right, t0 + 0.6, writeTime(d.right.length), "biro");
      return lead + writeTime(d.wrong.length) + 0.6 + writeTime(d.right.length) + 0.4;
    }
    case "strike":
      drawIn(tl, $$(".rough path", el), at + 0.2, 0.5, "felt", (p, t) => penAt(p, t, "felt", "p"));
      writeIn(tl, el.querySelector(".write"), at + 0.7, 0.4, "biro");
      return 0.5;
    case "box":
      drawIn(tl, $$(".rough path", el), at, 0.6, "felt", (p, t) => penAt(p, t, "felt", "p"));
      return 0.4;
    case "pile": {
      // the notes rain in, faster and faster: meeting overload
      const ns = $$(".n", el);
      ns.forEach((n, i) => tl.from(n, { y: -260, x: rand(-80, 80), rotation: rand(-40, 40), autoAlpha: 0, duration: 0.3, ease: "back.out(1.4)" }, at + 0.9 * Math.sqrt(i / ns.length)));
      tl.from(el.querySelector(".count"), { autoAlpha: 0, duration: 0.2 }, at + 1);
      // two shuffles: someone sorts them, then they slide apart again
      tl.to(ns, { x: (i) => ((i % 5) - 2) * 40 - parseFloat(ns[i].style.left) + (d.w - 190) / 2 + ((i % 5) - 2) * 110,
                  y: (i) => Math.floor(i / 5) * 120 - parseFloat(ns[i].style.top) + 20, rotation: () => rand(-4, 4),
                  duration: 0.5, ease: "power2.inOut", stagger: 0.03 }, at + 1.3)
        .to(ns, { x: () => rand(-150, 150), y: () => rand(-70, 70), rotation: () => rand(-16, 16), duration: 0.5, ease: "power2.inOut", stagger: { each: 0.03, from: "random" } }, at + 2.2);
      ns.forEach((n, i) => { n.style.setProperty("--fd", `${2.4 + (i % 5) * 0.45}s`); n.style.setProperty("--fdl", `${-(i * 0.37) % 2}s`); });
      return 2.6;
    }
    case "feed": {
      // newest on top: each update pushes the list down, the counter ticks
      const lis = $$("li", el).reverse(), n = el.querySelector("[data-n]"), c = { v: 0 };
      tl.from(el, { y: -100, autoAlpha: 0, duration: 0.3 }, at);
      lis.forEach((li, i) => tl.from(li, { height: 0, paddingTop: 0, paddingBottom: 0, autoAlpha: 0, duration: 0.12, ease: "power2.out" }, at + 0.3 + i * 0.12));
      tl.to(c, { v: lis.length, duration: lis.length * 0.12, ease: "none", onUpdate: () => (n.textContent = `${Math.round(c.v)} updates`) }, at + 0.3);
      return lead + 0.4 + lis.length * 0.12;
    }
    case "receipt":
      tl.from(el, { y: -100, autoAlpha: 0, duration: 0.3 }, at).fromTo(el, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1.1, ease: "steps(12)" }, at);
      return lead + 0.3;
  }
  return 0.1;
}

/* ── one scrubbed timeline follows the thread across the board ── */
const NAMES = { end: "the end", all: "the board", c1: "1 · Capstone I", cA1: "2 · Assignment I", c2: "3 · the branch", cP: "4 · where the time goes", cQ: "5 · cutting the wait", c3: "6 · the name", c4: "7 · the cloud", c4b: "7 · the stack", c5: "8 · usable", c6: "9 · redraw", c7: "10 · the team", c8: "11 · Assignment II", c9: "12 · Assignment III", c10: "13 · the poster", c10b: "13 · the poster", c11: "14 · the app" };
let tl, marks = [], views = [];
function label() {
  const now = tl.time(); let id = STOPS[0].id;
  for (const m of marks) if (now >= m.t) id = m.id;
  $("[data-chapter]").textContent = NAMES[id] || "";
  const activeKey = id === "c4b" ? "c4" : id === "c10b" ? "c10" : id;
  $$(".dk-num").forEach((b) => b.classList.toggle("is-active", b.dataset.go === activeKey));
}
function build() {
  tl?.scrollTrigger?.kill(); tl?.kill();
  board.style.transform = "none";
  // a killed timeline leaves its from() tweens at the start state; put everything back first
  gsap.set(els, { clearProps: "opacity,visibility,transform,clipPath,--cut" });
  gsap.set(".write", { clipPath: "inset(-300% 100% -300% -50%)" });
  gsap.set(".ch", { clearProps: "all" });
  decorate();
  makeThreads();
  measureFrames();
  const v0 = viewFor(STOPS[0]);
  Object.assign(cam, { ...v0, r: STOPS[0].r });
  render();
  tl = LITE
    ? gsap.timeline({ paused: true, onUpdate: () => { render(); label(); } })
    : gsap.timeline({ onUpdate: render,
    scrollTrigger: { trigger: "[data-room]", pin: "[data-viewport]", start: "top top", end: () => `+=${STOPS.length * innerHeight * 1.45}`, scrub: 1.1, invalidateOnRefresh: true,
      onUpdate: (st) => {
        $("[data-progress]").style.transform = `scaleX(${st.progress})`;
        label();
      } } });
  marks = []; views = [];
  let t = 0;
  STOPS.forEach((stop, i) => {
    if (i === 1) tl.to("[data-intro]", { autoAlpha: 0, scale: 0.9, duration: 0.5, ease: "power2.in" }, t);
    if (stop.id === "end") tl.fromTo("[data-end]", { autoAlpha: 0, scale: 1.08 }, { autoAlpha: 1, scale: 1, duration: 0.6, ease: "power2.out", immediateRender: false, onStart: () => dispatchEvent(new Event("board:end")) }, t + 1);
    const groups = typeof stop.s === "number" ? windowsFor(stop.id) : [];
    if (!groups.length) {
      if (i > 0) { tl.to(cam, { ...viewFor(stop), r: stop.r, duration: 1.3, ease: "power3.inOut" }, t); t += 1.3; }
      marks.push({ id: stop.id, t: Math.max(0, t - 0.4), at: t });
      let at = t + 0.05;
      ITEMS.forEach((d, n) => { if (d.ch === stop.id) at += enter(els[n], d, n, tl, at); });
      t = Math.max(t + 0.6, at + 0.5);
      return;
    }
    groups.forEach((g, k) => {
      if (i > 0 || k > 0) { tl.to(cam, { ...fitBox(g.f), r: k ? 0 : stop.r, duration: k ? 1 : 1.3, ease: "power3.inOut" }, t); t += k ? 1 : 1.3; }
      if (k === 0) marks.push({ id: stop.id, t: Math.max(0, t - 0.4), at: t });
      let at = t + 0.05;
      g.items.sort((a, b) => a - b).forEach((n) => { at += enter(els[n], ITEMS[n], n, tl, at); });
      t = Math.max(t + 0.6, at + 0.5);
      if (k === 0) marks[marks.length - 1].end1 = t - 0.2; // the first view of the chapter, fully drawn
      views.push(t - 0.2); // every finished view, for swipes and the film mode on phones
    });
  });
  tl.to({}, { duration: 0.4 });
}

/* ── drag the line between before and after; the sound switch ── */
// Highlighter ink on the pinned quotes (@highlighters/core): measured once with the board at scale 1,
// then each mark draws itself on when its quote comes into view.
function inkHighlights() {
  const keep = board.style.transform; board.style.transform = "none";
  const quoteColors = ["#b8d2fa", "#bde4d4", "#f5b8bc", "#fad0a7"];
  $$('.hl[data-ink="pending"]').forEach((el, idx) => {
    el.dataset.ink = "done";
    const tf = el.style.transform; el.style.transform = "translate(-50%, -50%)"; // measure it straight
    highlight(el.querySelector("mark"), {
      color: el.dataset.felt || quoteColors[idx % quoteColors.length], opacity: LITE ? 0.62 : 0.78, blendMode: "normal", snap: "line", renderer: LITE ? "css" : "svg",
      tip: { type: "chisel", angle: 30, overshoot: 6, overshootJitter: 3, angleJitter: 1.5 },
      ink: { flow: 0.55, streakiness: 0.35, feathering: 0.25, dryout: 0.12, startEndBuildup: 0.25 },
      edge: { waviness: 1.6, roughness: 0.3, cap: "round" },
      animation: { trigger: "in-view", threshold: 0.4, duration: 650, stagger: 140, easing: "ease-out" },
    }, el);
    el.style.transform = tf;
  });
  // the marks are drawn a frame or two later: keep the board at scale 1 until they are
  requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => { board.style.transform = keep; render(); })));
}
function controls() {
  $$(".compare .cmp").forEach((cmp) => {
    const item = cmp.closest(".compare");
    const set = (e) => { const r = cmp.getBoundingClientRect(); item.style.setProperty("--cut", `${Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100))}%`); };
    cmp.addEventListener("pointerdown", (e) => { cmp.setPointerCapture(e.pointerId); set(e); cmp.onpointermove = set; });
    cmp.addEventListener("pointerup", () => (cmp.onpointermove = null));
  });
  // the film plays on the board, with sound (English voice, Arabic subtitles)
  $$(".video").forEach((box) => {
    const v = box.querySelector("video");
    let full = false;
    // play opens the chaptered cinema; the board keeps its silent preview
    box.querySelector(".play").addEventListener("click", () => openFilm());
    // the preview runs while the film is on screen
    if (LITE) { v.preload = "none"; v.removeAttribute("autoplay"); }
    const io = LITE ? { observe() {} } : new IntersectionObserver(([e]) => { if (full) { if (!e.isIntersecting) v.pause(); return; } e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }, { threshold: 0.3 });
    io.observe(box);
  });

  // index curtain: four pastel bands drop, then the chapter list; also populate numbered 1 2 3 4... bottom dock
  const cur = $("[data-curtain]"), nav = $("[data-nav]"), idx = $("[data-index]");
  const chapters = marks.filter((m, i, a) => m.id !== "all" && m.id !== "end" && m.id !== "c10b" && a.findIndex((x) => NAMES[x.id] === NAMES[m.id]) === i);
  nav.innerHTML = chapters.map((m) => { const [n, ...rest] = NAMES[m.id].split(" · "); return `<a href="#${m.id}" data-go="${m.id}"><b>${rest.length ? n.padStart(2, "0") : "—"}</b>${rest.join(" · ") || n}</a>`; }).join("");
  const dockNums = $("[data-docknums]");
  const uniqueNumChapters = chapters.filter((m) => m.id !== "c4b");
  if (dockNums) {
    dockNums.innerHTML = uniqueNumChapters.map((m, i) => `<button type="button" class="dk-num" data-go="${m.id}" aria-label="${NAMES[m.id]}">${i + 1}</button>`).join("");
    dockNums.addEventListener("click", (e) => {
      const b = e.target.closest("[data-go]");
      if (!b) return;
      stopAuto();
      const m = marks.find((x) => x.id === b.dataset.go);
      if (m) go(done(m));
    });
  }
  const open = gsap.timeline({ paused: true })
    .to(".curtain i", { yPercent: 101, duration: 0.33, ease: "power3.out", stagger: 0.05 })
    .to(nav, { opacity: 1, y: 0, duration: 0.25 }, 0.25)
    .from(".curtain nav a", { y: 16, opacity: 0, stagger: 0.025, duration: 0.25 }, 0.25);
  const toggle = (on = !cur.classList.contains("open")) => {
    cur.classList.toggle("open", on); idx.setAttribute("aria-expanded", on); idx.textContent = on ? "close" : "index";
    on ? open.timeScale(1).play() : open.timeScale(1.6).reverse();
    if (on) lenis?.stop(); else lenis?.start();
  };
  idx.addEventListener("click", () => toggle());
  addEventListener("keydown", (e) => { if (e.key === "Escape" && cur.classList.contains("open")) { toggle(false); idx.focus(); } });
  // phones: glide the camera to a chapter, and swipe from one finished view to the next
  let gl = null;
  const glide = (time, dur = 1.6) => {
    gl?.kill();
    const d = Math.abs(time - tl.time());
    gl = dur === 0 || d > 14
      ? gsap.timeline().to(wash, { autoAlpha: 1, duration: 0.2 }).add(() => tl.time(time)).to(wash, { autoAlpha: 0, duration: 0.3 })
      : gsap.to(tl, { time, duration: Math.min(2.6, Math.max(0.9, d * 0.3)), ease: "power2.inOut" });
  };
  const yOf = (time) => { const st = tl.scrollTrigger; return st.start + (time / tl.duration()) * (st.end - st.start); };
  const live = () => marks.filter((m, i, a) => m.id !== "all" && m.id !== "end" && m.id !== "c10b" && a.findIndex((x) => NAMES[x.id] === NAMES[m.id]) === i);
  const wash = $("[data-wash]");
  const go = (time) => {
    if (LITE) { glide(time, 0); return; }
    gsap.timeline()
      .to(wash, { autoAlpha: 1, duration: 0.22, ease: "power1.in" })
      .add(() => {
        lenis?.start();
        lenis ? lenis.scrollTo(yOf(time), { immediate: true, force: true }) : scrollTo(0, yOf(time));
        ScrollTrigger.update();
        tl.scrollTrigger.getTween()?.progress(1); // skip the catch-up, land on the finished chapter
        render(); label();
      })
      .to(wash, { autoAlpha: 0, duration: 0.35, ease: "power1.out", delay: 0.05 });
  };
  nav.addEventListener("click", (e) => { const a = e.target.closest("[data-go]"); if (!a) return; e.preventDefault(); const m = marks.find((x) => x.id === a.dataset.go); toggle(false); setTimeout(() => go(done(m)), 350); });
  const here = () => tl.time();
  const done = (m) => { if (m.end1) return m.end1; return done0(m); };
  const done0 = (m) => { const i = marks.indexOf(m), nx = marks.slice(i + 1).find((x) => NAMES[x.id] !== NAMES[m.id]); return nx ? nx.at - 1.4 : tl.duration(); };
  $("[data-next]").addEventListener("click", () => { const m = live().find((x) => x.at > here() + 0.9); if (m) go(done(m)); });
  $("[data-prev]").addEventListener("click", () => { const m = [...live()].reverse().find((x) => x.at < here() - 1.2); go(m ? done(m) : 0); });
  $("[data-whole]").addEventListener("click", () => go(0));
  $("[data-restart]").addEventListener("click", () => go(0));

  /* ── the gate (cover page): film closes back to cover unless jumping to the board ── */
  const gate = $("[data-gate]");
  const skipGate = location.hash === "#walk";
  gate.hidden = skipGate;
  let releaseGate = skipGate ? null : initGate(gate, { reduce });
  if (!skipGate) lenis?.stop();
  if (LITE) {
    const autoMeta = $("[data-gate-autometa]");
    if (autoMeta) autoMeta.textContent = "auto · best on phone ▶";
  }

  const openGate = () => {
    stopAuto();
    lenis?.stop();
    // release first: a release makes the cover inert, so it must never run after the cover is shown again
    releaseGate?.();
    releaseGate = null;
    gate.hidden = false;
    gate.inert = false;
    gsap.killTweensOf(gate);
    gsap.set(gate, { autoAlpha: 1 });
    releaseGate = initGate(gate, { reduce });
  };
  $$("[data-backcover]").forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); openGate(); }));

  /* ── the film, full screen ── */
  let closeFilmToBoard = false;
  const cinema = initCinema({
    src: "./film/pitch.mp4",
    onOpen: () => { stopAuto(); lenis?.stop(); $$(".video video").forEach((v) => v.pause()); },
    onClose: () => {
      if (closeFilmToBoard) {
        closeFilmToBoard = false;
        lenis?.start();
      } else {
        openGate();
      }
    },
    // a pin in the film jumps to its evidence on the board
    onJump: (id) => {
      closeFilmToBoard = true;
      cinema.close();
      const m = marks.find((x) => x.id === id);
      if (m) setTimeout(() => go(done(m)), 250);
    },
  });
  // a choice made earlier (walk, play) may have left the flag set without a film open; every new film closes to the cover
  const openFilm = () => { closeFilmToBoard = false; cinema.open(); };
  const closeFilm = (toBoard = false) => { closeFilmToBoard = toBoard; cinema.close(); };
  $$('[href="#watch"], [data-watch]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); openFilm(); }));

  /* ── auto-scroll / guided autoplay (smooth on both desktop and mobile!) ── */
  const auto = $("[data-auto]"), autoBtn = $("[data-auto-toggle]"), autoLbl = $("[data-auto-label]"), speedBtn = $("[data-auto-speed]"), dockAuto = $("[data-dockauto]");
  let playing = false, paused = false, speed = 1, hold = 0, autoT = 0, liteTimer = null;
  const stops = () => (LITE ? [...new Set([...views, ...live().map((m) => done(m))])].sort((x, y) => x - y) : live().map((m) => done(m)));
  const syncDockAuto = () => {
    if (!dockAuto) return;
    dockAuto.setAttribute("aria-pressed", String(playing));
    dockAuto.textContent = playing ? "❚❚ stop" : "▶ auto";
  };
  function stopAuto() {
    if (!playing) return;
    playing = false;
    clearTimeout(liteTimer);
    liteTimer = null;
    gsap.ticker.remove(stepAuto);
    auto.hidden = true;
    syncDockAuto();
  }
  function scheduleLiteNext() {
    if (!playing || paused) return;
    const pts = stops();
    const next = pts.find((t) => t > tl.time() + 0.08);
    if (next === undefined) {
      glide(tl.duration(), 1.2);
      liteTimer = setTimeout(() => stopAuto(), 1300);
      return;
    }
    autoLbl.textContent = ($("[data-chapter]").textContent || "playing").replace(" · ", " — ");
    glide(next, Math.max(0.8, 1.35 / speed));
    const pauseMs = Math.round((2700 / speed) + (1350 / speed));
    liteTimer = setTimeout(() => {
      if (playing && !paused) autoLbl.textContent = "reading…";
      scheduleLiteNext();
    }, pauseMs);
  }
  function startAuto(fromTop) {
    playing = true; paused = false; auto.hidden = false; autoBtn.textContent = "❚❚"; autoBtn.setAttribute("aria-label", "Pause");
    syncDockAuto();
    autoT = fromTop ? 0 : tl.time(); hold = 0;
    if (fromTop) { LITE ? tl.time(0) : lenis?.scrollTo(0, { immediate: true, force: true }); }
    lenis?.start();
    clearTimeout(liteTimer);
    gsap.ticker.remove(stepAuto);
    if (LITE) {
      liteTimer = setTimeout(scheduleLiteNext, fromTop ? 900 : 250);
    } else {
      gsap.ticker.add(stepAuto);
    }
  }
  function stepAuto(_, dt) {
    if (paused) return;
    const sec = Math.min(0.05, dt / 1000);
    if (hold > 0) { hold -= sec; autoLbl.textContent = "reading…"; return; }
    const next = stops().find((t) => t > autoT + 0.01);
    autoT += sec * 0.9 * speed;
    if (next !== undefined && autoT >= next) { autoT = next; hold = 2.4 / speed; }
    if (autoT >= tl.duration()) { autoT = tl.duration(); lenis?.scrollTo(yOf(autoT), { immediate: true, force: true }); stopAuto(); return; }
    lenis ? lenis.scrollTo(yOf(autoT), { immediate: true, force: true }) : scrollTo(0, yOf(autoT));
    autoLbl.textContent = $("[data-chapter]").textContent.replace(" · ", " — ");
  }
  autoBtn.addEventListener("click", () => {
    paused = !paused;
    autoBtn.textContent = paused ? "▶" : "❚❚";
    autoBtn.setAttribute("aria-label", paused ? "Play" : "Pause");
    if (paused) { clearTimeout(liteTimer); autoLbl.textContent = "paused"; }
    else if (LITE) scheduleLiteNext();
  });
  speedBtn.addEventListener("click", () => { speed = speed === 1 ? 1.5 : speed === 1.5 ? 0.75 : 1; speedBtn.textContent = `${speed}x`; });
  $("[data-auto-stop]").addEventListener("click", stopAuto);
  dockAuto?.addEventListener("click", () => (playing ? stopAuto() : startAuto(false)));

  // mobile swipe + tap navigation (smooth and forgiving)
  if (LITE) {
    const vp = $("[data-viewport]"); let y0 = null, x0 = 0, t0 = 0;
    const step = (dir) => {
      stopAuto();
      const pts = stops(), now = gl?.isActive() ? gl.vars?.time ?? tl.time() : tl.time();
      const t = dir > 0 ? pts.find((x) => x > now + 0.05) : [...pts].reverse().find((x) => x < now - 0.05);
      glide(t ?? (dir > 0 ? tl.duration() : 0));
    };
    vp.addEventListener("touchstart", (e) => { if (document.body.matches(".exploring")) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); }, { passive: true });
    vp.addEventListener("touchend", (e) => {
      if (y0 == null) return; const t = e.changedTouches[0], dy = t.clientY - y0, dx = t.clientX - x0; y0 = null;
      if (Math.abs(dy) > 28 && Math.abs(dy) > Math.abs(dx)) step(dy < 0 ? 1 : -1);
      else if (Math.abs(dx) > 36) step(dx < 0 ? 1 : -1);
      else if (Date.now() - t0 < 240 && !e.target.closest("button, a, nav, .pile .n, .cmp, .video, .end")) step(1);
    }, { passive: true });
    $("[data-next]").addEventListener("click", (e) => { e.stopImmediatePropagation(); step(1); }, true);
    $("[data-prev]").addEventListener("click", (e) => { e.stopImmediatePropagation(); step(-1); }, true);
  }
  ["wheel", "keydown"].forEach((ev) => addEventListener(ev, (e) => { if (playing && !auto.contains(e.target) && !dockAuto?.contains(e.target)) stopAuto(); }, { passive: true }));

  const choose = (how, fromGate) => {
    if (fromGate) {
      releaseGate?.();
      releaseGate = null;
      if (reduce) gate.hidden = true;
      else gsap.to(gate, { autoAlpha: 0, duration: 0.25, onComplete: () => (gate.hidden = true) });
    }
    if (!sound.on && how !== "walk") $("[data-sound]").click(); // film people want sound
    if (how === "film") {
      openFilm();
      if (fromGate) $("[data-cinema-close]").focus({ preventScroll: true });
    } else {
      closeFilm(true);
      if (how === "auto") startAuto(true);
      else lenis?.start();
      if (fromGate) $(how === "auto" ? "[data-auto-toggle]" : "[data-next]").focus({ preventScroll: true });
    }
  };
  $$("[data-choose]").forEach((button) => button.addEventListener("click", () => choose(button.dataset.choose, gate.contains(button))));

  $$(".pile .n").forEach((n) => {
    let p = null;
    n.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.pointerType !== "touch") n.setPointerCapture(e.pointerId); n.classList.add("held"); p = { x: e.clientX, y: e.clientY, gx: gsap.getProperty(n, "x"), gy: gsap.getProperty(n, "y") }; });
    n.addEventListener("pointermove", (e) => { if (!p) return; gsap.set(n, { x: p.gx + (e.clientX - p.x) / cam.s, y: p.gy + (e.clientY - p.y) / cam.s }); });
    const up = () => { if (!p) return; p = null; n.classList.remove("held"); sound.tap(); };
    n.addEventListener("pointerup", up); n.addEventListener("pointercancel", up);
  });


  initExtras({ board, viewport: $("[data-viewport]"), toBoard, lenis });

  const btn = $("[data-sound]");
  btn.addEventListener("click", () => { const on = sound.toggle(); btn.setAttribute("aria-pressed", on); btn.setAttribute("aria-label", on ? "Sound on" : "Sound off"); });
  startLive(); liveSentence($("[data-endlive]"));

  /* ── explore: after the walk, the board is yours to move and zoom ── */
  const vp = $("[data-viewport]"), chip = $("[data-explorechip]");
  let exploring = false;
  const explore = (on) => {
    exploring = on; document.body.classList.toggle("exploring", on); chip.hidden = !on;
    if (on) { stopAuto(); lenis?.stop(); gsap.to(cam, { ...fitBox({ x0: 0, y0: 0, x1: BOARD.w, y1: BOARD.h }), r: 0, duration: 1.1, ease: "power3.inOut", onUpdate: render }); }
    else { lenis?.start(); const t = tl.time(); tl.time(Math.max(0, t - 0.01), false); tl.time(t, false); render(); }
  };
  $$("[data-explore]").forEach((b) => b.addEventListener("click", () => explore(true)));
  $("[data-exploreoff]").addEventListener("click", () => explore(false));
  const zoomAt = (cx, cy, k) => { const a = toBoard(cx, cy); cam.s = Math.min(2.4, Math.max(0.05, cam.s * k)); const b = toBoard(cx, cy); cam.x += a.x - b.x; cam.y += a.y - b.y; render(); };
  const ptrs = new Map(); let pinch = 0;
  vp.addEventListener("pointerdown", (e) => { if (!exploring || document.body.classList.contains("drawing") || e.target.closest("button, a, .pile .n, .cmp")) return; vp.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); });
  vp.addEventListener("pointermove", (e) => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 2) { const [p, q] = [...ptrs.values()], d = Math.hypot(p.x - q.x, p.y - q.y); if (pinch) zoomAt((p.x + q.x) / 2, (p.y + q.y) / 2, d / pinch); pinch = d; return; }
    const a = (-cam.r * Math.PI) / 180, dx = e.clientX - prev.x, dy = e.clientY - prev.y;
    cam.x -= (dx * Math.cos(a) - dy * Math.sin(a)) / cam.s; cam.y -= (dx * Math.sin(a) + dy * Math.cos(a)) / cam.s; render();
  });
  const up = (e) => { ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = 0; };
  vp.addEventListener("pointerup", up); vp.addEventListener("pointercancel", up);
  vp.addEventListener("wheel", (e) => { if (!exploring) return; e.preventDefault(); if (e.ctrlKey || Math.abs(e.deltaY) > Math.abs(e.deltaX)) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015))); else { cam.x += e.deltaX / cam.s; render(); } }, { passive: false });
  vp.addEventListener("dblclick", (e) => { if (exploring) zoomAt(e.clientX, e.clientY, 1.8); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && exploring && !document.body.classList.contains("drawing")) explore(false); });
}

document.fonts.ready.then(() => {
  const imgs = $$("img", itemsEl).map((im) => (im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; }))).filter(Boolean);
  const sketches = ITEMS.filter((d) => d.t === "sketch").map((d) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = d.src; }));
  Promise.all([...imgs, ...sketches]).then(() => { decorate(); return new Promise((r) => setTimeout(r, 120)); }).then(() => {
    build();
    controls();
    document.fonts.ready.then(() => setTimeout(inkHighlights, 400));
    ScrollTrigger.refresh();
    let rt;
    const rebuild = () => { clearTimeout(rt); rt = setTimeout(() => { const y = scrollY; build(); ScrollTrigger.refresh(); scrollTo(0, y); }, 200); };
    addEventListener("resize", rebuild);
  });
});
