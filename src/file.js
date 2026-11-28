// The case file. Grammar after seifrinat.com (a printed file in one ink: a staff pass, numbered
// sheets, a strike that fills the page, a work list with previews, achievements and a printed slip),
// filled with Smart Exchange Hub's own content. Every fact here is in the repo; all data is synthetic.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
const lenis = reduce ? null : new Lenis({ lerp: 0.09 });
if (lenis) { lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
$$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => { const t = $(a.getAttribute("href")); if (!t) return; e.preventDefault(); lenis ? lenis.scrollTo(t, { offset: a.getAttribute("href") === "#top" ? 0 : -50 }) : t.scrollIntoView(); }));

/* ── sound: a few printed-paper noises, made in the browser, off until asked ── */
let ac = null, soundOn = false;
const blip = (f = 900, d = 0.05, type = "square", g = 0.05) => {
  if (!soundOn) return; ac ??= new AudioContext();
  const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f;
  v.gain.setValueAtTime(g, ac.currentTime); v.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
  o.connect(v).connect(ac.destination); o.start(); o.stop(ac.currentTime + d);
};
const thunk = () => { blip(90, 0.18, "sine", 0.3); blip(180, 0.08, "triangle", 0.12); };
$$("[data-sound]").forEach((b) => b.addEventListener("click", () => { soundOn = !soundOn; $$("[data-sound]").forEach((x) => x.setAttribute("aria-pressed", String(soundOn))); blip(1200, 0.04); }));

/* ── achievements ── */
const ACH = [["first", "First visit", "came to the file"], ["rub", "Warm hands", "rubbed the ink"], ["gun", "Label gun", "stuck a label"], ["case", "Case opened", "opened a case sheet"], ["all", "Read the file", "reached sheet 09"], ["slip", "Pressman", "printed your slip"]];
const got = new Set();
const achList = $("[data-achlist]");
ACH.forEach(([k, t]) => { const li = document.createElement("li"); li.dataset.k = k; li.textContent = t; achList.appendChild(li); });
const toastTl = gsap.timeline({ paused: true });
const award = (k) => {
  if (got.has(k)) return; got.add(k);
  const [, t, d] = ACH.find((a) => a[0] === k);
  $(`[data-k="${k}"]`, achList).classList.add("got"); $("[data-achn]").textContent = got.size;
  $("[data-toastk]").textContent = `ACHIEVEMENT · ${String(got.size).padStart(2, "0")}/06`; $("[data-toastt]").textContent = t.toUpperCase(); $("[data-toastd]").textContent = d;
  gsap.killTweensOf("[data-toast]");
  const off = matchMedia("(max-width: 860px)").matches ? "-160%" : "140%";
  gsap.timeline().to("[data-toast]", { y: 0, duration: 0.55, ease: "back.out(1.6)" }).to("[data-toast]", { y: off, duration: 0.45, ease: "power2.in", delay: 2.8 });
  blip(660, 0.08, "triangle", 0.08); setTimeout(() => blip(990, 0.1, "triangle", 0.08), 90);
  drawSlip();
};

/* ═══ the cover ═══ */
const CREW = [["Alya", "#ef6b67"], ["Hessa", "#2448ff"], ["Maitha", "#7cb342"], ["Maryam", "#f2a33a"], ["Meera", "#c2185b"], ["Sara", "#0f9d8a"]];
const intro = gsap.timeline({ defaults: { ease: "back.out(1.7)" } });
intro.from(".title .blob", { scale: 0.2, rotate: -20, opacity: 0, duration: 0.7 })
  .from(".title .t1", { y: 40, scale: 0.6, opacity: 0, duration: 0.6 }, "-=0.4")
  .from(".title .burst", { scale: 0, rotate: 25, duration: 0.6 }, "-=0.25")
  .from(".title .t2", { scale: 2.2, opacity: 0, duration: 0.5, ease: "expo.out" }, "-=0.3")
  .from(".flower", { scale: 0, rotate: -120, stagger: 0.12, duration: 0.6 }, "-=0.3")
  .from(".play", { scale: 0, rotate: 140, duration: 0.7 }, "-=0.2")
  .from(".modes .m", { y: 20, opacity: 0, stagger: 0.08, duration: 0.4, ease: "power3.out" }, "-=0.3")
  .from(".sub, .foot, .mark, .topright > *", { opacity: 0, duration: 0.5, stagger: 0.05, ease: "none" }, "-=0.3");
if (reduce) intro.progress(1);
else {
  gsap.to(".flower", { rotate: "+=10", yoyo: true, repeat: -1, duration: 2.4, ease: "sine.inOut", stagger: 0.6 });
  gsap.to(".play .badge", { rotate: 360, svgOrigin: "100 100", repeat: -1, duration: 24, ease: "none" });
}
const cover = $("[data-cover]"), host = $("[data-cursors]");
const arrow = (c) => `<svg viewBox="0 0 24 24"><path d="M3 2l18 8-8 3-3 8z" fill="${c}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const cursors = CREW.map(([name, c], i) => {
  const el = document.createElement("div"); el.className = "cur"; el.innerHTML = `${arrow(c)}<b style="background:${c}">${name}</b>`; host.appendChild(el);
  gsap.set(el, { x: (0.1 + (i % 3) * 0.36) * cover.clientWidth, y: (0.18 + Math.floor(i / 3) * 0.52) * cover.clientHeight }); return el;
});
const wander = (el) => gsap.to(el, { x: gsap.utils.random(0.04, 0.86) * cover.clientWidth, y: gsap.utils.random(0.1, 0.86) * cover.clientHeight, duration: gsap.utils.random(2.4, 4.6), ease: "power2.inOut", delay: gsap.utils.random(0, 1.2), onComplete: () => wander(el) });
if (!reduce) cursors.forEach(wander);
$$(".play, .modes .m").forEach((t) => t.addEventListener("pointerenter", () => {
  const r = t.getBoundingClientRect(), c = cover.getBoundingClientRect(), el = gsap.utils.random(cursors);
  gsap.killTweensOf(el); gsap.to(el, { x: r.right - c.left - 10, y: r.bottom - c.top - 14, duration: 0.6, ease: "power3.out", onComplete: () => gsap.delayedCall(1.2, () => wander(el)) });
}));
const play = $("[data-play]");
play.addEventListener("pointerenter", () => gsap.to(play, { rotate: -8, scale: 1.06, duration: 0.4, ease: "back.out(3)" }));
play.addEventListener("pointerleave", () => gsap.to(play, { rotate: 0, scale: 1, duration: 0.4, ease: "back.out(2)" }));
play.addEventListener("click", () => { blip(520, 0.06); lenis ? lenis.scrollTo("#pass", { offset: -50 }) : $("#pass").scrollIntoView(); });

/* ═══ 01 the pass ═══ */
gsap.from(".pass", { rotate: 8, y: -120, opacity: 0, duration: 1.1, ease: "elastic.out(1, 0.55)", scrollTrigger: { trigger: "#pass", start: "top 70%" }, onComplete: () => award("first") });
gsap.from(".lanyard", { scaleY: 0, transformOrigin: "50% 0", duration: 0.6, scrollTrigger: { trigger: "#pass", start: "top 70%" } });
gsap.fromTo("[data-stamp]", { scale: 2.6, opacity: 0, rotate: 10 }, { scale: 1, opacity: 1, rotate: -14, duration: 0.35, ease: "power4.in", delay: 1, scrollTrigger: { trigger: "#pass", start: "top 60%" }, onComplete: thunk });
gsap.from(".crew li, .hist li", { x: 30, opacity: 0, stagger: 0.05, duration: 0.45, ease: "power3.out", scrollTrigger: { trigger: ".side", start: "top 80%" } });
// the pass swings a little with the pointer, like it hangs on its lanyard
if (fine && !reduce) $("#pass").addEventListener("pointermove", (e) => gsap.to(".pass", { rotate: -1.2 + (e.clientX / innerWidth - 0.5) * 3, duration: 0.8, ease: "power2.out" }));

// heat-sensitive ink: the photo is printed in red; rubbing it shows the colour underneath
{
  const box = $("[data-rub]"), cv = $("canvas", box), img = $("img", box), g = cv.getContext("2d");
  const paint = () => {
    const w = box.clientWidth, h = box.clientHeight; cv.width = w * 2; cv.height = h * 2; g.setTransform(2, 0, 0, 2, 0, 0);
    g.globalCompositeOperation = "source-over"; g.drawImage(img, ...cover_(img, w, h));
    g.globalCompositeOperation = "color"; g.fillStyle = "#d22b26"; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-over";
  };
  const cover_ = (im, w, h) => { const k = Math.max(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k; return [(w - iw) / 2, (h - ih) / 2, iw, ih]; };
  img.complete ? paint() : img.addEventListener("load", paint);
  addEventListener("resize", () => img.complete && paint());
  let rubbed = 0;
  const rub = (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    g.globalCompositeOperation = "destination-out";
    const grd = g.createRadialGradient(x, y, 0, x, y, 46); grd.addColorStop(0, "rgba(0,0,0,.5)"); grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd; g.beginPath(); g.arc(x, y, 46, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = "source-over";
    if (++rubbed > 40) award("rub");
  };
  box.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" || e.buttons) rub(e); });
  box.addEventListener("pointerdown", (e) => { box.setPointerCapture(e.pointerId); rub(e); });
}

/* ═══ the label gun: click and hold anywhere on the file ═══ */
{
  const WORDS = ["DEMO EXCHANGE · SAMPLE", "SIGHTED", "COUNTERSIGNED", "SYNTHETIC", "READ-ONLY", "CHECKED", "ON FILE", "NO PAPER LOST"];
  const layer = $("[data-labels]"), file = $("[data-file]"); let roll = 30, hold = null;
  file.style.position = "relative"; file.appendChild(layer);
  file.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button, input, canvas, [data-rub], dialog, .cases")) return;
    hold = setTimeout(() => {
      if (roll <= 0) return;
      const r = file.getBoundingClientRect(), el = document.createElement("span");
      el.className = "lbl"; el.textContent = WORDS[(30 - roll) % WORDS.length];
      el.style.left = `${e.clientX - r.left}px`; el.style.top = `${e.clientY - r.top}px`;
      layer.appendChild(el); roll--; $("[data-roll]").textContent = roll;
      gsap.fromTo(el, { scale: 1.6, rotate: gsap.utils.random(-12, 12), opacity: 0 }, { scale: 1, opacity: 1, duration: 0.25, ease: "power4.in", onComplete: thunk });
      award("gun");
    }, 380);
  });
  addEventListener("pointerup", () => clearTimeout(hold)); addEventListener("pointercancel", () => clearTimeout(hold));
}

/* ═══ 02 accordion ═══ */
$$("[data-acc] li").forEach((li) => $("button", li).addEventListener("click", () => {
  const p = $("p", li), open = !li.classList.contains("open");
  li.classList.toggle("open", open); blip(open ? 800 : 500, 0.03);
  gsap.to(p, { height: open ? "auto" : 0, paddingBottom: open ? 18 : 0, duration: reduce ? 0 : 0.45, ease: "power3.inOut", onComplete: () => ScrollTrigger.refresh() });
}));
gsap.from("#does .big, .acc li", { y: 24, opacity: 0, stagger: 0.06, duration: 0.5, scrollTrigger: { trigger: "#does", start: "top 70%" } });

/* ═══ the strike: red lines cross the page until it is all ink ═══ */
{
  const g = $("[data-lines]"), NS = "http://www.w3.org/2000/svg", lines = [];
  for (let i = 0; i < 26; i++) {
    const l = document.createElementNS(NS, "line"), y = 500 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 42 + gsap.utils.random(-12, 12);
    l.setAttribute("x1", -40); l.setAttribute("x2", 1040); l.setAttribute("y1", y + gsap.utils.random(-40, 40)); l.setAttribute("y2", y + gsap.utils.random(-40, 40));
    l.setAttribute("stroke-width", i < 3 ? 3 : 46 + i * 3); l.setAttribute("pathLength", 1); l.style.strokeDasharray = 1; l.style.strokeDashoffset = 1;
    g.appendChild(l); lines.push(l);
  }
  gsap.timeline({ scrollTrigger: { trigger: "[data-strike]", start: "top top", end: "bottom bottom", scrub: 0.6 } })
    .to(".strike .dot", { scale: 1.4, duration: 0.1 })
    .to(lines, { strokeDashoffset: 0, stagger: 0.03, duration: 0.25, ease: "power2.inOut" }, 0.05);
}

/* ═══ 03 on file ═══ */
const CASES = [
  { n: "01", t: "Today: one list for every shift", k: "screen", m: "Screen · 2026", img: "./hub/today.webp", s: "Implemented", d: "Every morning starts here: what's late, what's due, and which cards are ready at the counter. Counts come from the records." },
  { n: "02", t: "Expiry notice, 30 days ahead", k: "screen", m: "Screen · 2026", img: "./hub/notice-open.webp", s: "Implemented", d: "A licence or an ID that expires soon raises a notice a month ahead, so staff write to the company first." },
  { n: "03", t: "Re-KYC case: documents sighted", k: "screen", m: "Screen · 2026", img: "./hub/case-sighted.webp", s: "Implemented", d: "Where did it come from, when does it expire, who checked it. Reading a document only pre-fills fields; staff confirm each one." },
  { n: "04", t: "Compliance review", k: "screen", m: "Screen · 2026", img: "./hub/review.webp", s: "Implemented", d: "A second person reviews the case. The preparer can never approve their own work." },
  { n: "05", t: "Countersigned", k: "screen", m: "Screen · 2026", img: "./hub/approved.webp", s: "Implemented", d: "A branch manager countersigns. The stamp is synthetic: DEMO EXCHANGE · SAMPLE." },
  { n: "06", t: "The worker's card, on their phone", k: "screen", m: "Screen · 2026", img: "./board/worker-phone.webp", s: "Implemented", d: "The worker reads the card terms in their language, enters four Emirates ID digits and confirms. Five wrong tries lock it." },
  { n: "07", t: "From a shelf of paper to one list", k: "evidence", m: "Before / after", img: "./board/real-shelf.webp", s: "Field research", d: "What the desk looked like at the branch visit, and what replaces it." },
  { n: "08", t: "System architecture", k: "evidence", m: "Diagram", img: "./board/01-system-architecture.webp", s: "Implemented", d: "The layer beside SYMEX: a read-only connector, PostgreSQL for the layer, SQL Server for the stand-in." },
  { n: "09", t: "Re-KYC, as-is and to-be", k: "evidence", m: "BPMN", img: "./board/14-bpmn-re-kyc-to-be.webp", s: "Design", d: "The process before the hub and after it, modelled in BPMN." },
  { n: "10", t: "Who did what", k: "evidence", m: "Linear · Sankey", img: "./board/sankey.webp", s: "Evidence", d: "Task allocation across the six of us, from Linear." },
  { n: "11", t: "The film", k: "media", m: "Film · 2:21", img: "./board/film-poster.webp", s: "English, Arabic subtitles", d: "Salary day, the advert break, and the file that finally remembers.", href: "./#watch" },
  { n: "12", t: "The A0 poster", k: "media", m: "Print · A0", img: "./board/poster.webp", s: "Version 7 of 7", d: "Capstone I to Capstone II on one sheet, with the results and what comes next." },
];
{
  const list = $("[data-cases]");
  const groups = [["screen", null], ["evidence", "Also on file"], ["media", "Film & print"]];
  groups.forEach(([k, title]) => {
    if (title) { const g = document.createElement("li"); g.className = "grp"; g.dataset.k = k; g.textContent = title; list.appendChild(g); }
    CASES.filter((c) => c.k === k).forEach((c) => {
      const li = document.createElement("li"); li.dataset.k = c.k;
      li.innerHTML = `<button data-case="${c.n}"><span>[${c.n}]</span><b>${c.t}</b><em>${c.m}</em></button>`;
      list.appendChild(li);
    });
  });
  $$("[data-f]").forEach((b) => b.addEventListener("click", () => {
    $$("[data-f]").forEach((x) => x.classList.toggle("on", x === b));
    $$("li", list).forEach((li) => li.classList.toggle("hide", b.dataset.f !== "all" && li.dataset.k !== b.dataset.f));
    blip(700, 0.03); ScrollTrigger.refresh();
  }));
  // a preview follows the pointer over the list
  const pv = $("[data-preview]"), pimg = $("img", pv), pcap = $("figcaption", pv);
  const qx = gsap.quickTo(pv, "x", { duration: 0.35, ease: "power3" }), qy = gsap.quickTo(pv, "y", { duration: 0.35, ease: "power3" });
  list.addEventListener("pointermove", (e) => { qx(e.clientX + 24); qy(e.clientY - 90); });
  $$("[data-case]", list).forEach((b) => {
    const c = CASES.find((x) => x.n === b.dataset.case);
    b.addEventListener("pointerenter", () => { if (!fine) return; pimg.src = c.img; pcap.textContent = `REF SEH-${c.n} · ${c.m.toUpperCase()}`; gsap.to(pv, { opacity: 1, duration: 0.2 }); });
    b.addEventListener("pointerleave", () => gsap.to(pv, { opacity: 0, duration: 0.2 }));
    b.addEventListener("click", () => openCase(c));
  });
  gsap.from("[data-cases] > li", { y: 18, opacity: 0, stagger: 0.03, duration: 0.4, scrollTrigger: { trigger: "#work", start: "top 70%" } });
}
const sheetDlg = $("[data-casesheet]");
function openCase(c) {
  $("[data-casebody]").innerHTML = `<p class="kick">CASE SHEET · REF SEH-${c.n}</p><h3>${c.t}</h3><img src="${c.img}" alt="${c.t}" /><dl><dt>TYPE</dt><dd>${c.m}</dd><dt>STATUS</dt><dd>${c.s}</dd><dt>DATA</dt><dd>Synthetic</dd></dl><p>${c.d}</p>${c.href ? `<p class="btns"><a class="fill" href="${c.href}">Open it →</a></p>` : ""}`;
  sheetDlg.showModal(); lenis?.stop(); blip(400, 0.06);
  gsap.from(sheetDlg, { y: 40, rotate: -1.5, opacity: 0, duration: 0.45, ease: "back.out(1.4)" });
  award("case");
}
sheetDlg.addEventListener("close", () => lenis?.start());
$("[data-close]").addEventListener("click", () => sheetDlg.close());
sheetDlg.addEventListener("click", (e) => { if (e.target === sheetDlg) sheetDlg.close(); });

/* ═══ 04–06 rows print in ═══ */
["#checks .checks li", "#record .rec li", "#about .main > *"].forEach((sel) => gsap.from(sel, { y: 22, opacity: 0, stagger: 0.07, duration: 0.5, ease: "power3.out", scrollTrigger: { trigger: sel, start: "top 80%" } }));
gsap.from(".chips i", { scale: 0.6, opacity: 0, stagger: 0.06, duration: 0.35, ease: "back.out(2)", scrollTrigger: { trigger: "#checks", start: "top 60%" } });

/* ═══ 07 process: branches grow and meters fill ═══ */
{
  const STAGES = [["Analyse", "Capstone I · 8 user stories", 15], ["Field research", "branch · head office", 30], ["Design", "4 BPMN · 13 decisions", 50], ["Build", "the hub · 49 pull requests", 75], ["Test", "345 checks · XmR charts", 90], ["Close", "closure report · handover", 100]];
  const ol = $("[data-stages]"), br = $("[data-branch]"), NS = "http://www.w3.org/2000/svg";
  STAGES.forEach(([t, s, p], i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span>${t}<small>${s}</small></span><span class="meter"><b></b><span>${p}%</span></span>`; ol.appendChild(li);
    const y = 35 + i * 70, path = document.createElementNS(NS, "path");
    path.setAttribute("d", `M250 210 C 420 210, 420 ${y}, 600 ${y}`); path.setAttribute("pathLength", 1); path.style.strokeDasharray = 1; path.style.strokeDashoffset = 1; br.appendChild(path);
  });
  const tl = gsap.timeline({ scrollTrigger: { trigger: "[data-tree]", start: "top 75%" } });
  tl.to("[data-branch] path", { strokeDashoffset: 0, stagger: 0.12, duration: 0.6, ease: "power2.out" })
    .from("[data-stages] li", { x: 20, opacity: 0, stagger: 0.12, duration: 0.4 }, 0.2);
  $$("[data-stages] .meter b").forEach((b, i) => tl.to(b, { width: `${STAGES[i][2]}%`, duration: 0.6, ease: "power2.out" }, 0.4 + i * 0.12));
}
gsap.from("#day .main > *", { y: 24, opacity: 0, stagger: 0.08, duration: 0.5, scrollTrigger: { trigger: "#day", start: "top 70%" } });

/* ═══ 09 your slip: a receipt of the visit, drawn on a canvas ═══ */
const t0 = Date.now(); let read = 0, opened = new Set();
$$("[data-case]").forEach((b) => b.addEventListener("click", () => opened.add(b.dataset.case)));
const slip = $("[data-receipt]"), sg = slip.getContext("2d");
function drawSlip() {
  const W = slip.width, H = slip.height, name = ($("[data-slipname]").value.trim() || "GUEST").toUpperCase();
  sg.fillStyle = "#f3f1ec"; sg.fillRect(0, 0, W, H);
  sg.fillStyle = "#1c1b19"; sg.textAlign = "center";
  sg.font = "600 58px 'Martian Mono', monospace"; sg.fillText("SEH PRESS", W / 2, 96);
  sg.font = "20px 'DM Mono', monospace"; sg.fillText("A SLIP OF ONE PRINTED NAME", W / 2, 136); sg.fillText("POSTER DAY · 1 DEC 2026 · HCT", W / 2, 164);
  const dash = (y) => { sg.save(); sg.setLineDash([10, 8]); sg.strokeStyle = "#1c1b19"; sg.lineWidth = 2; sg.beginPath(); sg.moveTo(40, y); sg.lineTo(W - 40, y); sg.stroke(); sg.restore(); };
  const now = new Date(); sg.textAlign = "left"; sg.font = "22px 'DM Mono', monospace";
  sg.fillText(now.toLocaleDateString("en-GB"), 40, 214); sg.textAlign = "right"; sg.fillText(now.toTimeString().slice(0, 5), W - 40, 214);
  dash(240); sg.textAlign = "center"; sg.font = "20px 'DM Mono', monospace"; sg.fillText("ISSUED TO", W / 2, 284);
  sg.font = `600 ${name.length > 14 ? 40 : 54}px 'Martian Mono', monospace`; sg.fillText(name, W / 2, 344);
  sg.font = "20px 'DM Mono', monospace"; sg.fillText("CASE FILE VISITOR", W / 2, 380); dash(410);
  const row = (y, a, b) => { sg.textAlign = "left"; sg.fillText(a, 40, y); sg.textAlign = "right"; sg.fillText(b, W - 40, y); };
  sg.font = "22px 'DM Mono', monospace";
  const secs = Math.round((Date.now() - t0) / 1000);
  row(458, "TIME ON FILE", `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`);
  row(494, "FILE READ", `${Math.round(read * 100)}%`);
  row(530, "CASES OPENED", `${String(opened.size).padStart(2, "0")}/12`);
  row(566, "LABELS STUCK", `${String(30 - Number($("[data-roll]").textContent)).padStart(2, "0")}/30`);
  row(602, "ACHIEVEMENTS", `${String(got.size).padStart(2, "0")}/06`); dash(636);
  sg.textAlign = "left"; ACH.forEach(([k, t], i) => { sg.fillText(`${got.has(k) ? "●" : "○"} ${t.toUpperCase()}`, 40, 682 + i * 34); });
  dash(900);
  // a barcode from the name: no two alike
  let h = 2166136261; for (const ch of name) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let x = 60; while (x < W - 60) { h = Math.imul(h ^ (h >>> 13), 1274126177); const w = 2 + (Math.abs(h) % 5); if ((h >>> 7) & 1) sg.fillRect(x, 930, w, 120); x += w + 2; }
  sg.textAlign = "center"; sg.font = "20px 'DM Mono', monospace"; sg.fillText(`*SEH-${String(Math.abs(h) % 1e6).padStart(6, "0")}*`, W / 2, 1084);
  sg.font = "18px 'DM Mono', monospace"; sg.fillText("SYNTHETIC DATA ONLY · NOT A LIVE SERVICE", W / 2, 1180);
  // the stamp
  sg.save(); sg.translate(W - 150, 760); sg.rotate(-0.25); sg.strokeStyle = "rgba(210,43,38,.85)"; sg.lineWidth = 5; sg.beginPath(); sg.arc(0, 0, 92, 0, Math.PI * 2); sg.stroke();
  sg.lineWidth = 2; sg.beginPath(); sg.arc(0, 0, 80, 0, Math.PI * 2); sg.stroke(); sg.fillStyle = "rgba(210,43,38,.85)"; sg.font = "600 26px 'Martian Mono', monospace"; sg.fillText("CHECKED", 0, 10); sg.font = "16px 'DM Mono', monospace"; sg.fillText("DEMO EXCHANGE", 0, 40); sg.restore();
}
document.fonts?.ready.then(drawSlip); drawSlip();
$("[data-slipname]").addEventListener("input", () => { drawSlip(); blip(1400 + Math.random() * 400, 0.015, "square", 0.02); });
$("[data-save]").addEventListener("click", () => {
  drawSlip(); const a = document.createElement("a"); a.download = "seh-slip.png"; a.href = slip.toDataURL("image/png"); a.click(); award("slip");
});
gsap.from("[data-receipt]", { yPercent: -30, clipPath: "inset(0 0 100% 0)", duration: 1.6, ease: "steps(24)", scrollTrigger: { trigger: "#slip", start: "top 65%" } });

/* ═══ the HUD: sheet number, ink and pages printed; the nav underline ═══ */
const sheets = $$("[data-sheet]");
sheets.forEach((s) => ScrollTrigger.create({ trigger: s, start: "top 55%", end: "bottom 55%", onToggle: (st) => {
  if (!st.isActive) return;
  $("[data-hudno]").textContent = s.dataset.sheet; $("[data-hudname]").textContent = s.dataset.name;
  $("[data-printed]").textContent = s.dataset.sheet;
  $$("[data-nav]").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === `#${s.id}`));
  if (s.dataset.sheet === "09") award("all");
} }));
ScrollTrigger.create({ trigger: "[data-file]", start: "top top", end: "bottom bottom", onUpdate: (st) => { read = Math.max(read, st.progress); $("[data-ink]").textContent = `${Math.round(st.progress * 100)}%`; } });
setInterval(() => { if (!document.hidden && $("#slip").getBoundingClientRect().top < innerHeight) drawSlip(); }, 1000);
