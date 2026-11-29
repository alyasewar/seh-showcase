// The cover: a game title screen in the Napkin system. Tabshoor on a yellow highlighter cloud,
// HUB on an ink burst, pink and blue sticky flowers, and the six of us as live cursors.
import { gsap } from "gsap";

const CREW = [
  ["Alya", "#26307a", "#f3efe6"], ["Hessa", "#b3203a", "#f3efe6"], ["Maitha", "#f2c230", "#22201c"],
  ["Maryam", "#f9cbc0", "#22201c"], ["Meera", "#d4e3fb", "#22201c"], ["Sara", "#22201c", "#f3efe6"],
];

export function initGate(gate, { reduce }) {
  const tl = gsap.timeline({ defaults: { ease: "back.out(1.7)" } });
  tl.from(".gate .blob", { scale: 0.2, rotate: -20, opacity: 0, duration: 0.7 })
    .from(".gate .t1", { y: 40, scale: 0.6, opacity: 0, duration: 0.6 }, "-=0.4")
    .from(".gate .burst", { scale: 0, rotate: 25, duration: 0.6 }, "-=0.25")
    .from(".gate .t2", { scale: 2.2, opacity: 0, duration: 0.5, ease: "expo.out" }, "-=0.3")
    .from(".gate .gate-hand", { x: -30, opacity: 0, duration: 0.5 }, "-=0.3")
    .from(".gate .flower", { scale: 0, rotate: -120, stagger: 0.12, duration: 0.6 }, "-=0.3")
    .from(".gate .play", { scale: 0, rotate: 140, duration: 0.7 }, "-=0.2")
    .from(".gate .opt", { y: 20, opacity: 0, stagger: 0.08, duration: 0.4, ease: "power3.out" }, "-=0.3")
    .from(".gate .gate-sub, .gate .gate-foot, .gate .gate-mark, .gate .hello", { opacity: 0, duration: 0.5, stagger: 0.05, ease: "none" }, "-=0.3");
  if (reduce) tl.progress(1);
  const idle = reduce ? [] : [
    gsap.to(".gate .flower", { rotate: "+=10", yoyo: true, repeat: -1, duration: 2.4, ease: "sine.inOut", stagger: 0.6 }),
    gsap.to(".gate .play .badge", { rotate: 360, svgOrigin: "100 100", repeat: -1, duration: 24, ease: "none" }),
  ];

  // six teammates wander the cover; one comes over to whatever you point at
  const host = gate.querySelector("[data-cursors]");
  const arrow = (c) => `<svg viewBox="0 0 24 24"><path d="M3 2l18 8-8 3-3 8z" fill="${c}" stroke="#22201c" stroke-width="1.4" stroke-linejoin="round"/></svg>`;
  const cursors = CREW.map(([name, bg, fg], i) => {
    const el = document.createElement("div"); el.className = "cur";
    el.innerHTML = `${arrow(bg)}<b style="background:${bg};color:${fg}">${name}</b>`; host.appendChild(el);
    gsap.set(el, { x: (0.08 + (i % 3) * 0.36) * gate.clientWidth, y: (0.2 + Math.floor(i / 3) * 0.5) * gate.clientHeight }); return el;
  });
  let live = true;
  const wander = (el) => live && gsap.to(el, { x: gsap.utils.random(0.04, 0.86) * gate.clientWidth, y: gsap.utils.random(0.12, 0.86) * gate.clientHeight, duration: gsap.utils.random(2.4, 4.6), ease: "power2.inOut", delay: gsap.utils.random(0, 1.2), onComplete: () => wander(el) });
  if (!reduce) cursors.forEach(wander);
  gate.querySelectorAll(".play, .opt").forEach((t) => t.addEventListener("pointerenter", () => {
    const r = t.getBoundingClientRect(), el = gsap.utils.random(cursors);
    gsap.killTweensOf(el); gsap.to(el, { x: r.right - 10, y: r.bottom - 14, duration: 0.6, ease: "power3.out", onComplete: () => gsap.delayedCall(1.2, () => wander(el)) });
  }));
  const play = gate.querySelector(".play");
  play.addEventListener("pointerenter", () => gsap.to(play, { rotate: -8, scale: 1.06, duration: 0.4, ease: "back.out(3)" }));
  play.addEventListener("pointerleave", () => gsap.to(play, { rotate: 0, scale: 1, duration: 0.4, ease: "back.out(2)" }));

  // stop everything once the visitor has chosen
  return () => { live = false; idle.forEach((t) => t.kill()); cursors.forEach((c) => gsap.killTweensOf(c)); };
}
