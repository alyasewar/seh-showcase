// The wall: visitors draw their thought, pin it up, and vote. The most-loved drawings rise to the top.
import { gsap } from "gsap";
import { API, SID, liveSentence, bumpEntries } from "./live.js";
import { buildPens, sketcher, strokePath } from "./ink.js";
import { paperConfetti } from "./extras.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg", SIZE = 600;
const NOTES = ["#c8dcfa", "#f6c4c2", "#c9e7de", "#fad6b4", "#fae494"];
const PROMPTS = ["What would you never want to lose on paper again?", "Draw your bank on salary day.", "One thing your WPS desk should know.", "Draw the six of us. Be kind.", "What should we build next?"];
let MOD = ""; try { MOD = localStorage.getItem("seh-mod") || ""; } catch {}
const voted = new Set((() => { try { return JSON.parse(localStorage.getItem("seh-voted") || "[]"); } catch { return []; } })());
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function drawingSVG(d) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${SIZE} ${SIZE}`); svg.setAttribute("role", "img");
  (d.s || []).forEach((s) => svg.appendChild(strokePath(s, 1.6)));
  return svg;
}

export function initWall({ lenis }) {
  const root = $("[data-wall]"), grid = $("[data-wallgrid]", root), comp = $("[data-composer]");
  liveSentence($("[data-wall-live]", root));
  let sort = "top", entries = [];

  const card = (e, i) => {
    const el = document.createElement("article");
    el.className = "wcard"; el.style.setProperty("--note", NOTES[Number(e.id) % NOTES.length]); el.style.setProperty("--r", `${((Number(e.id) * 37) % 7) - 3}deg`);
    const rank = sort === "top" && i < 3 && e.votes > 0 ? `<span class="rank r${i + 1}">${["1st", "2nd", "3rd"][i]}</span>` : "";
    el.innerHTML = `${rank}<div class="wdraw"></div><p class="wname">${esc(e.name)}</p>${e.thought ? `<p class="wthought">${esc(e.thought)}</p>` : ""}
      <button class="wvote" data-vote="${e.id}" aria-pressed="${voted.has(String(e.id))}" aria-label="Vote for ${esc(e.name)}'s drawing"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.3C.9 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.1 5.4 3.1 1.8-2 3.3-3.1 5.4-3.1 3.6 0 5.7 3.7 4.2 7.2C19.5 16.4 12 21 12 21z"/></svg><scritto-text></scritto-text></button>
      ${MOD ? `<button class="whide" data-hide="${e.id}">hide</button>` : ""}`;
    $(".wdraw", el).appendChild(drawingSVG(e.drawing));
    $("scritto-text", el).value = String(e.votes);
    return el;
  };
  const render = () => {
    grid.innerHTML = "";
    if (!entries.length) { grid.innerHTML = `<p class="wempty">The wall is empty. Draw the first one and it's yours to lose.</p>`; return; }
    entries.forEach((e, i) => grid.appendChild(card(e, i)));
    gsap.from($$(".wcard", grid), { y: 30, opacity: 0, rotate: 6, stagger: 0.04, duration: 0.5, ease: "back.out(1.5)" });
  };
  const load = () => fetch(`${API}/entries?sort=${sort}`).then((r) => r.json()).then((d) => { entries = Array.isArray(d) ? d : []; render(); }).catch(() => { grid.innerHTML = `<p class="wempty">The wall can't be reached right now. Try again in a moment.</p>`; });

  grid.addEventListener("click", async (ev) => {
    const v = ev.target.closest("[data-vote]"), h = ev.target.closest("[data-hide]");
    if (h) { await fetch(`${API}/hide`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: Number(h.dataset.hide), key: MOD }) }); load(); return; }
    if (!v || voted.has(v.dataset.vote)) return;
    voted.add(v.dataset.vote); try { localStorage.setItem("seh-voted", JSON.stringify([...voted])); } catch {}
    v.setAttribute("aria-pressed", "true");
    gsap.fromTo($("svg", v), { scale: 1.8 }, { scale: 1, duration: 0.5, ease: "elastic.out(1.2, 0.4)" });
    const r = await fetch(`${API}/vote`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id: Number(v.dataset.vote), voter: SID }) }).then((x) => x.json()).catch(() => null);
    if (r?.votes != null) $("scritto-text", v).value = String(r.votes);
  });
  $$("[data-sort]", root).forEach((b) => b.addEventListener("click", () => { sort = b.dataset.sort; $$("[data-sort]", root).forEach((x) => x.setAttribute("aria-pressed", String(x === b))); load(); }));

  const open = () => {
    root.hidden = false; lenis?.stop(); document.body.classList.add("walled");
    gsap.fromTo(root, { clipPath: "circle(0% at 92% 92%)" }, { clipPath: "circle(150% at 92% 92%)", duration: 0.7, ease: "power3.inOut" });
    load();
  };
  const close = () => gsap.to(root, { clipPath: "circle(0% at 92% 92%)", duration: 0.5, ease: "power3.in", onComplete: () => { root.hidden = true; document.body.classList.remove("walled"); lenis?.start(); } });
  $$("[data-wallopen]").forEach((b) => b.addEventListener("click", open));
  $("[data-wallclose]", root).addEventListener("click", close);
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !root.hidden && comp.hidden) close(); });

  /* the composer: draw, name it, pin it */
  const paper = $("[data-compaper]", comp), layer = $("svg", paper), form = $("form", comp), msg = $("[data-compmsg]", comp);
  let strokes = [];
  const pens = buildPens($("[data-comppens]", comp), { tip: "bullet" });
  sketcher({ surface: paper, layer, toLocal: (x, y) => { const r = paper.getBoundingClientRect(); return { x: ((x - r.left) / r.width) * SIZE, y: ((y - r.top) / r.height) * SIZE }; }, getTip: pens.tip, getInk: pens.ink, scale: () => 1.6, onStroke: (s, el) => strokes.push({ s, el }) });
  $("[data-compundo]", comp).addEventListener("click", () => strokes.pop()?.el.remove());
  $("[data-compclear]", comp).addEventListener("click", () => { strokes.splice(0).forEach((x) => x.el.remove()); });
  const openComp = () => {
    comp.hidden = false; $("[data-prompt]", comp).textContent = PROMPTS[Math.floor(Math.random() * PROMPTS.length)];
    gsap.fromTo($(".comp-card", comp), { y: 60, rotate: -3, opacity: 0 }, { y: 0, rotate: -0.6, opacity: 1, duration: 0.55, ease: "back.out(1.4)" });
  };
  $$("[data-compopen]").forEach((b) => b.addEventListener("click", () => { if (root.hidden) open(); openComp(); }));
  $("[data-compclose]", comp).addEventListener("click", () => (comp.hidden = true));
  form.addEventListener("submit", async (e) => {
    e.preventDefault(); msg.textContent = "";
    if (!strokes.length) { msg.textContent = "Draw something first."; return; }
    const data = new FormData(form), btn = $("button[type=submit]", form);
    btn.disabled = true; btn.textContent = "Pinning…";
    const body = { name: data.get("name"), thought: data.get("thought"), drawing: { s: strokes.map(({ s }) => ({ t: s.t, c: s.c.toLowerCase(), p: s.p.map((v) => Math.max(0, Math.min(4000, v))) })) } };
    const r = await fetch(`${API}/entries`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(async (x) => ({ ok: x.ok, d: await x.json() })).catch(() => ({ ok: false, d: { error: "The wall can't be reached right now." } }));
    btn.disabled = false; btn.textContent = "Pin it to the wall";
    if (!r.ok) { msg.textContent = r.d.error ?? "That didn't work."; return; }
    strokes.splice(0).forEach((x) => x.el.remove()); form.reset(); comp.hidden = true;
    bumpEntries(); paperConfetti(0.8);
    sort = "new"; $$("[data-sort]", root).forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.sort === "new"))); load();
  });

  // moderation: open the site with ?mod=<key> once on the stand's laptop
  const q = new URLSearchParams(location.search).get("mod");
  if (q) { MOD = q; try { localStorage.setItem("seh-mod", q); } catch {} history.replaceState(null, "", location.pathname + location.hash); }
  return { open, openComp };
}
