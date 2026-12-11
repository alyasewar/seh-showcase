// The film, as a chaptered cinema. It plays in any orientation: on a portrait phone the picture sits
// at the top and the chapters and pins sit below it, so nobody is asked to turn the phone.
// Chapter dots on the timeline jump the film; at key moments a pin slides in that links the scene
// to the evidence on the board ("see it on the board") and back.

export const CHAPTERS = [
  { t: 0, name: "The WPS desk", note: "Documents chased over chat, blurry copies." },
  { t: 11.9, name: "The lost promise", note: "Shift change. The card is never applied for." },
  { t: 18.3, name: "Cards with only numbers", note: "Each worker searched by hand." },
  { t: 34, name: "Smart Exchange Hub", note: "A web application for the WPS desk." },
  { t: 38.6, name: "Beside SYMEX", note: "It reads through a read-only connector and never writes back." },
  { t: 47, name: "One company, one record", note: "The company sends documents through a link." },
  { t: 58.7, name: "One list per shift", note: "Re-KYC due, promises, cards to hand over." },
  { t: 65.9, name: "Each role, its own actions", note: "Compliance approves. A manager countersigns." },
  { t: 73.9, name: "What is at stake", note: "The annual charges report." },
  { t: 80.9, name: "Our goal", note: "Find the right information. See what happens next." },
];

// moments that link to the board; `board` is a chapter id on the napkin
export const PINS = [
  { from: 5.9, to: 11.5, text: "We saw this at the branch: documents going back and forth over chat.", board: "c2", label: "the branch visit" },
  { from: 11.9, to: 18, text: "Each step waits for the one before. See where the time goes.", board: "cP", label: "where the time goes" },
  { from: 38.6, to: 46.5, text: "Read-only views, polled. SYMEX is never written to; a check fails the build if anyone tries.", board: "c4b", label: "the stack" },
  { from: 58.7, to: 65.5, text: "From a shelf of folders to one list: see the before and after.", board: "c6", label: "shelf to list" },
  { from: 65.9, to: 73.5, text: "Thirteen decisions, each written down. The second signature was one of them.", board: "c8", label: "the build" },
];

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const $ = (s, r = document) => r.querySelector(s);

export function initCinema({ src, onJump, onOpen, onClose, onEnd }) {
  const root = $("[data-cinema]"), v = $("[data-cinema-video]"), stage = $("[data-cinema-stage]");
  const bar = $("[data-cinema-track]"), fill = $("[data-cinema-fill]"), now = $("[data-cinema-now]");
  const chap = $("[data-cinema-chapter]"), list = $("[data-cinema-list]"), pin = $("[data-cinema-pin]");
  const playBtn = $("[data-cinema-play]"), muteBtn = $("[data-cinema-mute]"), next = $("[data-cinema-next]");
  let dur = 90, missing = false;

  // chapter dots on the timeline, and the same chapters as a list
  CHAPTERS.forEach((c, i) => {
    const dot = document.createElement("button");
    dot.className = "dot"; dot.style.left = `${(c.t / dur) * 100}%`; dot.setAttribute("aria-label", `Chapter ${i + 1}: ${c.name}`);
    dot.addEventListener("click", (e) => { e.stopPropagation(); seek(c.t); });
    bar.appendChild(dot);
    const li = document.createElement("li");
    li.innerHTML = `<button><span class="n">${String(i + 1).padStart(2, "0")}</span><span class="t">${c.name}</span><span class="d">${fmt(c.t)}</span></button>`;
    li.querySelector("button").addEventListener("click", () => seek(c.t));
    list.appendChild(li);
  });
  const dots = [...bar.querySelectorAll(".dot")], items = [...list.querySelectorAll("li")];
  const place = () => dots.forEach((d, i) => (d.style.left = `${(CHAPTERS[i].t / dur) * 100}%`));

  const seek = (t) => { if (missing) return; v.currentTime = t; v.play().catch(() => {}); };
  bar.addEventListener("click", (e) => { const r = bar.getBoundingClientRect(); seek(((e.clientX - r.left) / r.width) * dur); });
  let dragging = false;
  bar.addEventListener("pointerdown", (e) => { dragging = true; bar.setPointerCapture(e.pointerId); });
  bar.addEventListener("pointermove", (e) => { if (!dragging) return; const r = bar.getBoundingClientRect(); v.currentTime = Math.max(0, Math.min(dur, ((e.clientX - r.left) / r.width) * dur)); });
  bar.addEventListener("pointerup", () => (dragging = false));

  playBtn.addEventListener("click", () => (v.paused ? v.play() : v.pause()));
  stage.addEventListener("click", (e) => { if (e.target === v) v.paused ? v.play() : v.pause(); });
  muteBtn.addEventListener("click", () => { v.muted = !v.muted; muteBtn.textContent = v.muted ? "sound off" : "sound on"; muteBtn.setAttribute("aria-pressed", String(!v.muted)); });
  v.addEventListener("play", () => { playBtn.textContent = "pause"; root.classList.add("playing"); });
  v.addEventListener("pause", () => { playBtn.textContent = "play"; root.classList.remove("playing"); });
  v.addEventListener("loadedmetadata", () => { if (isFinite(v.duration)) { dur = v.duration; place(); } });
  v.addEventListener("ended", () => { next.classList.add("show"); onEnd?.(); });
  v.addEventListener("error", () => { missing = true; root.classList.add("missing"); });

  let shown = null;
  v.addEventListener("timeupdate", () => {
    const t = v.currentTime;
    fill.style.width = `${(t / dur) * 100}%`; now.textContent = `${fmt(t)} / ${fmt(dur)}`;
    let k = 0; CHAPTERS.forEach((c, i) => { if (t >= c.t) k = i; });
    items.forEach((li, i) => li.classList.toggle("on", i === k)); dots.forEach((d, i) => d.classList.toggle("on", i <= k));
    chap.textContent = `${String(k + 1).padStart(2, "0")} · ${CHAPTERS[k].name}`;
    const p = PINS.find((x) => t >= x.from && t < x.to) ?? null;
    if (p !== shown) {
      shown = p; pin.classList.remove("show");
      if (p) {
        pin.querySelector("p").textContent = p.text;
        const a = pin.querySelector("button"); a.textContent = `see it on the board: ${p.label} →`; a.onclick = () => onJump?.(p.board);
        requestAnimationFrame(() => pin.classList.add("show"));
      }
    }
  });

  // keyboard: space plays, arrows step a chapter, escape closes
  addEventListener("keydown", (e) => {
    if (!root.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === " ") { e.preventDefault(); v.paused ? v.play() : v.pause(); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      const t = v.currentTime, ix = CHAPTERS.findLastIndex((c) => c.t <= t + 0.5);
      seek(CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, ix + (e.key === "ArrowRight" ? 1 : -1)))].t);
    }
  });
  $("[data-cinema-close]").addEventListener("click", () => close());

  function open(at = 0) {
    next.classList.remove("show"); root.classList.add("open"); onOpen?.();
    if (!v.src) v.src = src;
    v.muted = false; muteBtn.textContent = "sound on";
    if (at) v.currentTime = at;
    v.play().catch(() => {});
  }
  function close() {
    if (!root.classList.contains("open")) return;
    v.pause();
    root.classList.remove("open");
    pin.classList.remove("show");
    onClose?.();
  }
  return { open, close, video: v };
}
