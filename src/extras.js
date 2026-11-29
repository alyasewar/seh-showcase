// Playful extras for poster day:
//  · paper-scrap confetti in our pastel risograph palette when the walk ends
//  · subtle device tilt on phones
//  · (drawing lives exclusively in the Poster-Day Drawing Wall competition at the end / via the ★ star)
import confetti from "canvas-confetti";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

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

/* ── confetti made of paper scraps in our pastel risograph palette ── */
export function paperConfetti(power = 1) {
  if (reduce) return;
  const colors = ["#c8dcfa", "#c9e7de", "#e26d72", "#fad6b4", "#fae494", "#284fb5"];
  const fire = (o) => confetti({ colors, shapes: ["square"], scalar: 1.35, ticks: 240, gravity: 0.9, drift: 0.2, zIndex: 80, ...o });
  fire({ particleCount: Math.round(80 * power), spread: 80, origin: { x: 0.2, y: 0.75 }, angle: 60 });
  fire({ particleCount: Math.round(80 * power), spread: 80, origin: { x: 0.8, y: 0.75 }, angle: 120 });
}

export function initExtras() {
  addEventListener("board:end", () => paperConfetti(0.9));
}
