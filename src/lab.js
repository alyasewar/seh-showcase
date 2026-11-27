// Sample direction: the game cover with the six of us as live cursors, then a case-file sheet.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

const $ = (s, r = document) => r.querySelector(s);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const CREW = [
  ["Alya", "#ef6b67"], ["Hessa", "#2448ff"], ["Maitha", "#7cb342"],
  ["Maryam", "#f2a33a"], ["Meera", "#c2185b"], ["Sara", "#0f9d8a"],
];

/* ── the cover comes on like a game title screen ── */
const intro = gsap.timeline({ defaults: { ease: "back.out(1.7)" } });
intro.from(".title .blob", { scale: 0.2, rotate: -20, opacity: 0, duration: 0.7 })
  .from(".title .t1", { y: 40, scale: 0.6, opacity: 0, duration: 0.6 }, "-=0.4")
  .from(".title .burst", { scale: 0, rotate: 25, duration: 0.6 }, "-=0.25")
  .from(".title .t2", { scale: 2.2, opacity: 0, duration: 0.5, ease: "expo.out" }, "-=0.3")
  .from(".flower", { scale: 0, rotate: -120, stagger: 0.12, duration: 0.6 }, "-=0.3")
  .from(".play", { scale: 0, rotate: 140, duration: 0.7 }, "-=0.2")
  .from(".modes button", { y: 20, opacity: 0, stagger: 0.08, duration: 0.4, ease: "power3.out" }, "-=0.3")
  .from(".sub, .foot, .mark, .topright > *", { opacity: 0, duration: 0.5, stagger: 0.05, ease: "none" }, "-=0.3");
if (reduce) intro.progress(1);
// idle life: the stickers breathe, the play badge turns slowly
if (!reduce) {
  gsap.to(".flower", { rotate: "+=10", yoyo: true, repeat: -1, duration: 2.4, ease: "sine.inOut", stagger: 0.6 });
  gsap.to(".play .badge", { rotate: 360, svgOrigin: "100 100", repeat: -1, duration: 24, ease: "none" });
}

/* ── six teammates as multiplayer cursors that wander the cover ── */
const host = $("[data-cursors]"), cover = $("[data-cover]");
const arrow = (c) => `<svg viewBox="0 0 24 24"><path d="M3 2l18 8-8 3-3 8z" fill="${c}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const cursors = CREW.map(([name, c], i) => {
  const el = document.createElement("div");
  el.className = "cur"; el.innerHTML = `${arrow(c)}<b style="background:${c}">${name}</b>`;
  host.appendChild(el);
  const w = cover.clientWidth, h = cover.clientHeight;
  gsap.set(el, { x: (0.1 + (i % 3) * 0.36) * w, y: (0.18 + Math.floor(i / 3) * 0.52) * h });
  return el;
});
const wander = (el) => {
  const w = cover.clientWidth, h = cover.clientHeight;
  gsap.to(el, { x: gsap.utils.random(0.04, 0.86) * w, y: gsap.utils.random(0.1, 0.86) * h, duration: gsap.utils.random(2.4, 4.6), ease: "power2.inOut", delay: gsap.utils.random(0, 1.2), onComplete: () => wander(el) });
};
if (!reduce) cursors.forEach(wander);
// a teammate comes over to "point" at whatever the visitor hovers
document.querySelectorAll(".play, .modes button").forEach((t) => t.addEventListener("pointerenter", () => {
  const r = t.getBoundingClientRect(), c = cover.getBoundingClientRect(), el = gsap.utils.random(cursors);
  gsap.killTweensOf(el); gsap.to(el, { x: r.right - c.left - 10, y: r.bottom - c.top - 14, duration: 0.6, ease: "power3.out", onComplete: () => gsap.delayedCall(1.2, () => wander(el)) });
}));
const play = $("[data-play]");
play.addEventListener("pointerenter", () => gsap.to(play, { rotate: -8, scale: 1.06, duration: 0.4, ease: "back.out(3)" }));
play.addEventListener("pointerleave", () => gsap.to(play, { rotate: 0, scale: 1, duration: 0.4, ease: "back.out(2)" }));
play.addEventListener("click", () => gsap.fromTo(play, { scale: 0.88 }, { scale: 1.06, duration: 0.5, ease: "elastic.out(1.2, 0.4)" }));

/* ── the sheet prints itself as it scrolls in ── */
const sheet = $("[data-sheet]");
gsap.from(".pass", { rotate: 8, y: -120, opacity: 0, duration: 1.1, ease: "elastic.out(1, 0.55)", scrollTrigger: { trigger: sheet, start: "top 70%" } });
gsap.from(".lanyard", { scaleY: 0, transformOrigin: "50% 0", duration: 0.6, scrollTrigger: { trigger: sheet, start: "top 70%" } });
gsap.from(".crew li", { x: 30, opacity: 0, stagger: 0.07, duration: 0.5, ease: "power3.out", scrollTrigger: { trigger: ".crew", start: "top 75%" } });
gsap.fromTo("[data-stamp]", { scale: 2.6, opacity: 0, rotate: 10 }, { scale: 1, opacity: 1, rotate: -14, duration: 0.35, ease: "power4.in", delay: 0.9, scrollTrigger: { trigger: sheet, start: "top 60%" } });
ScrollTrigger.create({ trigger: sheet, start: "top bottom", end: "bottom bottom", onUpdate: (st) => {
  $("[data-ink]").textContent = `${Math.round(st.progress * 19)}%`;
  $("[data-printed]").textContent = String(Math.round(st.progress)).padStart(2, "0");
} });
// an achievement for reaching the file
ScrollTrigger.create({ trigger: sheet, start: "top 40%", once: true, onEnter: () => {
  gsap.timeline().to("[data-toast]", { y: 0, duration: 0.6, ease: "back.out(1.6)" }).to("[data-toast]", { y: "140%", duration: 0.5, ease: "power2.in", delay: 3.2 });
} });

document.querySelector("[data-top]")?.addEventListener("click", (e) => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
