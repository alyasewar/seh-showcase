import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ── smooth scroll ── */
const lenis = reduce ? null : new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); lenis.scrollTo(a.getAttribute("href"), { duration: 1.6 }); }));
}

/* ── 1 · loader: the 30-day countdown, then the dot opens the page ── */
function loader() {
  const box = $("[data-loader]");
  if (reduce) { box.remove(); return gsap.timeline(); }
  document.body.classList.add("loading");
  lenis?.stop();
  const n = { v: 30 };
  const count = $("[data-lcount]");
  const dot = $("[data-ldot]");
  const cover = Math.hypot(innerWidth, innerHeight) / 16 * 2.2;
  return gsap.timeline({ onComplete: () => { box.remove(); document.body.classList.remove("loading"); lenis?.start(); } })
    .to(dot, { y: -26, duration: 0.32, ease: "power2.out", yoyo: true, repeat: 5 }, 0)
    .to(n, { v: 0, duration: 2, ease: "power1.inOut", onUpdate: () => (count.textContent = Math.round(n.v)) }, 0)
    .to(".loader-line, .loader-count", { autoAlpha: 0, duration: 0.25 }, 2.05)
    .to(dot, { scale: cover, duration: 0.9, ease: "expo.in" }, 2.1)
    .set(box, { backgroundColor: "transparent" })
    .to(box, { autoAlpha: 0, duration: 0.01 });
}

/* ── 2 · hero ── */
function hero(tl) {
  gsap.set("[data-hl]", { yPercent: 110 });
  gsap.set("[data-hsub]", { autoAlpha: 0, y: 16 });
  gsap.set("[data-hdot]", { scale: 0 });
  tl.to("[data-hl]", { yPercent: 0, duration: 1.1, ease: "expo.out", stagger: 0.09 }, "-=0.1")
    .to("[data-hdot]", { scale: 1, duration: 0.8, ease: "back.out(3)" }, "-=0.6")
    .to("[data-hsub]", { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.1 }, "-=0.7");
  // the title slides apart as it leaves
  gsap.to("[data-hl]", { xPercent: (i) => [-14, 10, -6][i], ease: "none", scrollTrigger: { trigger: "[data-hero]", start: "top top", end: "bottom top", scrub: true } });
}

/* ── 3 · spine and statement ── */
function spine() {
  gsap.fromTo(".spine i", { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: { trigger: "[data-spine]", start: "top 70%", end: "bottom bottom", scrub: true } });
  $$("[data-bead]").forEach((b) => gsap.from(b, { scale: 0, duration: 0.6, ease: "back.out(3)", scrollTrigger: { trigger: b, start: "top 85%" } }));
  gsap.from("[data-lede]", { autoAlpha: 0, y: 20, duration: 0.8, scrollTrigger: { trigger: "[data-lede]", start: "top 85%" } });
  $$("[data-statement] .ln > span").forEach((s) =>
    gsap.fromTo(s, { yPercent: 105 }, { yPercent: 0, ease: "power2.out", scrollTrigger: { trigger: s.parentElement, start: "top 92%", end: "top 62%", scrub: 0.6 } }));
}

/* ── 4 · the line world: strokes draw in, word pills ride their routes ── */
function world() {
  const strokes = $$("[data-draw] > *");
  strokes.forEach((p) => {
    const len = p.getTotalLength ? p.getTotalLength() : 600;
    gsap.set(p, { strokeDasharray: len, strokeDashoffset: len });
  });
  const tl = gsap.timeline({ scrollTrigger: { trigger: "[data-world]", start: "top top", end: "bottom bottom", scrub: 0.8 } });
  tl.to(strokes, { strokeDashoffset: 0, ease: "none", duration: 1, stagger: { each: 0.03, from: "random" } }, 0);
  $$("[data-pill]").forEach((pill, i) => {
    const route = "#" + pill.dataset.pill;
    gsap.set(pill, { xPercent: -50, yPercent: -50, autoAlpha: 0 });
    tl.to(pill, { autoAlpha: 1, duration: 0.05 }, 0.35 + i * 0.22)
      .to(pill, {
        duration: 0.9, ease: "power1.inOut",
        motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], autoRotate: false },
        rotation: () => gsap.utils.random(-28, 28),
      }, 0.35 + i * 0.22);
  });
  tl.from("[data-wcap]", { autoAlpha: 0, y: 20, duration: 0.2 }, 1.2);
  // the svg uses "slice", so pills must follow the svg's own scaling
  const svg = $(".world-art");
  const syncPills = () => {
    const r = svg.getBoundingClientRect();
    const s = Math.max(r.width / 1440, r.height / 900);
    const ox = (r.width - 1440 * s) / 2, oy = (r.height - 900 * s) / 2;
    $(".pills").style.transform = `translate(${ox}px, ${oy}px) scale(${s})`;
    $(".pills").style.transformOrigin = "0 0";
    $$(".pill").forEach((p) => (p.style.fontSize = `${Math.max(22, 26 / s) }px`));
  };
  syncPills();
  addEventListener("resize", syncPills);
}

/* ── 5 · circle reveal into the hub, then the four screens ── */
function reveal() {
  const shots = $$("[data-shot]");
  const caps = $$("[data-cap]");
  const url = $("[data-frame-url]");
  const names = ["hub · Today", "hub · Expiry notice", "hub · Re-KYC case", "hub · Countersigned"];
  gsap.set(shots.slice(1), { clipPath: "inset(100% 0 0 0)" });
  gsap.set("[data-frame]", { scale: 0.7, rotate: -4, y: 80 });
  const tl = gsap.timeline({ scrollTrigger: { trigger: "[data-reveal]", start: "top top", end: "bottom bottom", scrub: 0.7,
    onUpdate: (st) => { const i = Math.min(3, Math.max(0, Math.floor((st.progress - 0.18) / 0.205))); url.textContent = names[i]; } } });
  // the travelling ball swells to cover the screen; the cream page waits under it
  gsap.set("[data-circle]", { autoAlpha: 0, clipPath: "none" });
  tl.set("[data-circle]", { autoAlpha: 1 }, 0.72)
    .to("[data-frame]", { scale: 1, rotate: 0, y: 0, ease: "power3.out", duration: 1 }, 0.75)
    .to(caps[0], { autoAlpha: 1, duration: 0.2 }, 1.3);
  shots.slice(1).forEach((s, i) => {
    const at = 1.6 + i * 1.05;
    tl.to(s, { clipPath: "inset(0% 0 0 0)", ease: "power3.inOut", duration: 0.7 }, at)
      .to(caps[i], { autoAlpha: 0, y: -10, duration: 0.2 }, at)
      .fromTo(caps[i + 1], { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.25 }, at + 0.35);
  });
  tl.to({}, { duration: 0.6 });
}

/* ── 6 · ribbons swing in ── */
function ribbons() {
  $$("[data-ribbon]").forEach((r, i) => {
    const from = i % 2 ? 60 : -60;
    gsap.fromTo(r.firstElementChild, { xPercent: from * 0.3 }, { xPercent: -from * 0.15, ease: "none", scrollTrigger: { trigger: r, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(r, { xPercent: from, rotation: from / 4, ease: "power3.out", scrollTrigger: { trigger: r, start: "top 95%", end: "top 45%", scrub: 0.8 } });
  });
  gsap.from("[data-rnote]", { autoAlpha: 0, y: 20, scrollTrigger: { trigger: "[data-rnote]", start: "top 85%" } });
}

/* ── 7 · 345 balls fall into the passed bowl; drag them around ── */
async function bowls() {
  const canvas = $("[data-physics]");
  const { default: Matter } = await import("matter-js");
  const { Engine, Bodies, Composite, Mouse, MouseConstraint, Body } = Matter;
  const dpr = Math.min(2, devicePixelRatio);
  let W, H;
  const size = () => { const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; canvas.width = W * dpr; canvas.height = H * dpr; };
  size();
  const ctx = canvas.getContext("2d");
  const engine = Engine.create({ gravity: { y: 1 } });
  const R = Math.max(3.5, Math.min(7, W / 170));
  const bowl = (cx) => {
    const parts = []; const rx = W * 0.22, ry = H * 0.5, cy = H * 0.42;
    for (let a = 0; a <= 180; a += 5) {
      const t = (a * Math.PI) / 180;
      const x = cx + Math.cos(t) * rx, y = cy + Math.sin(t) * ry;
      parts.push(Bodies.rectangle(x, y, Math.max(24, rx * 0.12), 10, { isStatic: true, angle: t + Math.PI / 2 }));
    }
    return { parts, cx, cy, rx, ry };
  };
  const left = bowl(W * 0.25), right = bowl(W * 0.75);
  const walls = [Bodies.rectangle(W / 2, H + 40, W * 2, 80, { isStatic: true }), Bodies.rectangle(-40, H / 2, 80, H * 3, { isStatic: true }), Bodies.rectangle(W + 40, H / 2, 80, H * 3, { isStatic: true })];
  Composite.add(engine.world, [...left.parts, ...right.parts, ...walls]);
  const mouse = Mouse.create(canvas); mouse.pixelRatio = 1;
  // keep page scrolling with the wheel over the canvas
  mouse.element.removeEventListener("wheel", mouse.mousewheel); mouse.element.removeEventListener("mousewheel", mouse.mousewheel); mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);
  Composite.add(engine.world, MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.2, render: { visible: false } } }));
  const balls = [];
  const passed = $("[data-passed]");
  let dropped = 0, running = false, raf = 0;
  const drop = () => {
    if (dropped >= 345) return;
    for (let k = 0; k < 3 && dropped < 345; k++, dropped++) {
      const b = Bodies.circle(left.cx + gsap.utils.random(-left.rx * 0.7, left.rx * 0.7), -20 - k * 10, R, { restitution: 0.35, friction: 0.02, density: 0.002 });
      balls.push(b); Composite.add(engine.world, b);
    }
    passed.textContent = dropped;
  };
  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "#0d1733"; ctx.lineWidth = 1.5;
    for (const b of [left, right]) { ctx.beginPath(); ctx.ellipse(b.cx, b.cy, b.rx, b.ry, 0, 0, Math.PI); ctx.stroke(); }
    ctx.fillStyle = "#0d1733";
    for (const b of balls) { ctx.beginPath(); ctx.arc(b.position.x, b.position.y, R, 0, Math.PI * 2); ctx.fill(); }
  };
  let tick = 0;
  const loop = () => {
    if (!running) return;
    if (tick++ % 2 === 0) drop();
    Engine.update(engine, 1000 / 60);
    for (const b of balls) if (b.position.y > H + 200) Body.setPosition(b, { x: left.cx, y: -20 });
    draw();
    raf = requestAnimationFrame(loop);
  };
  ScrollTrigger.create({ trigger: "[data-stage]", start: "center 52%", end: "bottom top",
    onToggle: (st) => { running = st.isActive; cancelAnimationFrame(raf); if (running) loop(); } });
  draw();
}

/* ── 8 · marquee ── */
function marquee() {
  gsap.fromTo("[data-marquee]", { xPercent: 0 }, { xPercent: -40, ease: "none", scrollTrigger: { trigger: "[data-marq]", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.fromTo(".stars", { y: 0, rotation: 0 }, { y: -80, rotation: 6, ease: "none", scrollTrigger: { trigger: "[data-marq]", start: "top bottom", end: "bottom top", scrub: true } });
}

/* ── 9 · the desk, a gaussian splat you can look around ── */
function desk() {
  let started = false;
  ScrollTrigger.create({ trigger: "[data-desk]", start: "top 180%", once: true, onEnter: () => { if (!started) { started = true; startDesk(); } } });
}
async function startDesk() {
  const [THREE, { SparkRenderer, SplatMesh }] = await Promise.all([import("three"), import("@sparkjsdev/spark")]);
  const canvas = $("[data-gl]");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(Math.min(1.75, devicePixelRatio));
  renderer.setClearColor(0x05070d);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.01, 100);
  camera.up.set(0, -1, 0); // the phone capture has y pointing down
  scene.add(new SparkRenderer({ renderer }));
  const desk = new SplatMesh({ url: "/splat/desk.ply" });
  scene.add(desk);
  desk.initialized?.then?.(() => gsap.to("[data-deskload]", { autoAlpha: 0, duration: 0.4 }));

  const target = new THREE.Vector3(-0.1, -0.12, 0.25);
  const BASE = { yaw: -1.57, pitch: -0.6, dist: 1.5 }; // the side the phone captured from
  const view = { ...BASE };
  const goal = { yaw: BASE.yaw, pitch: BASE.pitch };
  const tags = [
    { el: $('[data-tag="screen"]'), p: new THREE.Vector3(0.06, -0.2, 0.5) },
    { el: $('[data-tag="tray"]'), p: new THREE.Vector3(0.54, -0.2, 0.06) },
    { el: $('[data-tag="phone"]'), p: new THREE.Vector3(0.04, -0.02, -0.39) },
  ];
  // scroll in: dolly from far and high
  gsap.fromTo(view, { dist: 2.1, pitch: -1.0 }, { dist: BASE.dist, pitch: BASE.pitch, ease: "none",
    scrollTrigger: { trigger: "[data-desk]", start: "top bottom", end: "top top", scrub: true } });
  gsap.to(tags.map((t) => t.el), { autoAlpha: 1, stagger: 0.15, scrollTrigger: { trigger: "[data-desk]", start: "top 30%" } });

  window.__desk = { view, goal, target, camera };
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw: goal.yaw, pitch: goal.pitch }; canvas.setPointerCapture(e.pointerId); gsap.to("[data-hint]", { autoAlpha: 0 }); });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    goal.yaw = gsap.utils.clamp(BASE.yaw - 0.6, BASE.yaw + 0.6, drag.yaw - (e.clientX - drag.x) * 0.004);
    goal.pitch = gsap.utils.clamp(-1.05, -0.25, drag.pitch - (e.clientY - drag.y) * 0.003);
  });
  const end = () => { drag = null; };
  canvas.addEventListener("pointerup", end); canvas.addEventListener("pointercancel", end);
  // phones: tilt to look
  addEventListener("deviceorientation", (e) => { if (drag || e.gamma == null) return; goal.yaw = BASE.yaw + gsap.utils.clamp(-0.6, 0.6, e.gamma / 60); }, { passive: true });

  const resize = () => { const r = canvas.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix(); };
  resize(); addEventListener("resize", resize);

  let visible = false;
  ScrollTrigger.create({ trigger: "[data-desk]", start: "top bottom", end: "bottom top", onToggle: (st) => (visible = st.isActive) });
  const v = new THREE.Vector3();
  renderer.setAnimationLoop((t) => {
    if (!visible) return;
    const idle = drag ? 0 : Math.sin(t / 2600) * 0.06;
    view.yaw += (goal.yaw + idle - view.yaw) * 0.08;
    view.pitch += (goal.pitch - view.pitch) * 0.08;
    const cp = Math.cos(view.pitch);
    camera.position.set(target.x + Math.sin(view.yaw) * cp * view.dist, target.y + Math.sin(view.pitch) * view.dist, target.z + Math.cos(view.yaw) * cp * view.dist);
    camera.lookAt(target);
    renderer.render(scene, camera);
    const r = canvas.getBoundingClientRect();
    for (const tg of tags) {
      v.copy(tg.p).project(camera);
      tg.el.style.left = `${(v.x * 0.5 + 0.5) * r.width}px`;
      tg.el.style.top = `${(-v.y * 0.5 + 0.5) * r.height}px`;
    }
  });
}

/* ── 10 · the film and the credits ── */
function film() {
  const vid = $("[data-video]");
  const toggle = () => { if (vid.paused) { vid.controls = true; $("[data-play]").hidden = true; vid.play().catch(() => {}); } else vid.pause(); };
  $("[data-play]").addEventListener("click", toggle);
  $("[data-ball]").addEventListener("click", toggle);
  ScrollTrigger.create({ trigger: "[data-film]", start: "top bottom", end: "bottom top", onLeave: () => vid.pause(), onLeaveBack: () => vid.pause() });
  gsap.from(".film-title", { yPercent: 40, autoAlpha: 0, ease: "power3.out", scrollTrigger: { trigger: "[data-film]", start: "top 85%", end: "top 35%", scrub: 0.6 } });
  gsap.fromTo("[data-screen]", { scale: 0.86, borderRadius: 60 }, { scale: 1, borderRadius: 18, ease: "none", scrollTrigger: { trigger: "[data-screen]", start: "top bottom", end: "center center", scrub: 0.6 } });
  $$(".credits dl > div, .cr-head, .cr-fine").forEach((el) =>
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" } }));
  gsap.from(".end-mark", { yPercent: 30, autoAlpha: 0, ease: "power3.out", scrollTrigger: { trigger: ".end-mark", start: "top bottom", end: "bottom bottom", scrub: 0.6 } });
}

/* ── the ball: one dot that travels the whole page, section to section ──
   Each stop is a place on the page (read live, so it rides scrolled content)
   and the scroll position where the ball rests there. Between stops it hops
   in an arc, rolls flat, or swells. */
function ball() {
  const el = $("[data-ball]");
  if (reduce) { el.style.display = "none"; return null; }
  const H = () => innerHeight, W = () => innerWidth;
  const absTop = (e) => e.getBoundingClientRect().top + scrollY;
  const yAt = (e, frac) => absTop(e) + e.offsetHeight / 2 - H() * frac;
  const pinY = (sec, f) => absTop(sec) + f * (sec.offsetHeight - H());
  const mid = (e, dx = 0, dy = 0) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 + dx, y: r.top + r.height / 2 + dy }; };
  const on = (e, size, fx = 0) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2 + fx * r.width, y: r.top - size / 2 }; };
  const C = { cream: "#f7f3ea", ochre: "#c98a2e", ink: "#0d1733" };

  const stops = [];
  const add = (y, at, size, color, o = 1, kind = "hop") => stops.push({ yf: y, at, size, color, o, kind });

  const hdot = $("[data-hdot]");
  add(() => 0, () => mid(hdot), () => hdot.offsetWidth, C.ochre);
  $$("[data-bead]").slice(0, 3).forEach((b) => add(() => yAt(b, 0.5), () => mid(b), () => 11, C.cream));
  const sdot = $("[data-stopdot]");
  add(() => yAt(sdot, 0.55), () => mid(sdot), () => sdot.offsetWidth, C.ochre);
  const world = $("[data-world]");
  $$("[data-pill]").forEach((p, i) => add(() => pinY(world, [0.3, 0.45, 0.62, 0.8][i]), () => on(p, 20), () => 20, C.ochre));
  const rev = $("[data-reveal]");
  const centre = () => ({ x: W() / 2, y: H() / 2 });
  const cover = () => Math.hypot(W(), H()) * 1.02;
  add(() => pinY(rev, 0), centre, () => 24, C.cream);
  add(() => pinY(rev, 0.12), centre, cover, C.cream, 1, "grow");
  add(() => pinY(rev, 0.13), centre, cover, C.cream, 0, "grow");
  add(() => pinY(rev, 0.99), centre, cover, C.cream, 0, "grow");
  add(() => pinY(rev, 1), centre, cover, C.cream, 1, "grow");
  $$("[data-ribbon]").forEach((r, i) => add(() => yAt(r, 0.5), () => on(r, 26, [-0.12, 0.08, -0.04, 0.1][i]), () => 26, C.cream, 1, i === 0 ? "grow" : "hop"));
  const stage = $("[data-stage]");
  const bowlBottom = () => { const r = stage.getBoundingClientRect(); return { x: r.left + r.width * 0.25, y: r.top + r.height * 0.9 }; };
  add(() => yAt(stage, 0.52), bowlBottom, () => 14, C.ink);
  add(() => yAt(stage, 0.5), bowlBottom, () => 14, C.ink, 0);
  const marq = $("[data-marquee]").parentElement;
  add(() => yAt(marq, 0.62), () => on(marq, 26, -0.38), () => 26, C.ink);
  add(() => yAt(marq, 0.38), () => on(marq, 26, 0.38), () => 26, C.ink, 1, "roll");
  const desk = $("[data-desk]"), tag = $('[data-tag="screen"]');
  const screenPt = () => { const r = desk.getBoundingClientRect(); return { x: r.left + (parseFloat(tag.style.left) || r.width * 0.4), y: r.top + (parseFloat(tag.style.top) || r.height * 0.4) + 30 }; };
  add(() => absTop(desk), screenPt, () => 14, C.cream);
  add(() => absTop(desk) + H() * 0.2, screenPt, () => 2, C.cream, 0, "roll");
  const screen = $("[data-screen]");
  add(() => yAt(screen, 0.5) - 1, () => mid(screen), () => 112, C.cream);
  add(() => yAt(screen, 0.5), () => mid(screen), () => 112, C.cream, 1, "roll");
  const edot = $("[data-enddot]");
  add(() => document.documentElement.scrollHeight - H(), () => mid(edot), () => edot.offsetWidth, C.ochre);

  let ys = [];
  const measure = () => {
    ys = stops.map((s) => s.yf());
    for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + 1);
  };
  ScrollTrigger.addEventListener("refresh", measure);
  measure();

  const playStop = stops.length - 2;
  const ease = gsap.parseEase("power1.inOut");
  const swell = gsap.parseEase("expo.in");
  let live = false;
  const render = () => {
    if (!live) return;
    const sy = scrollY;
    let i = 0;
    while (i < ys.length - 2 && sy >= ys[i + 1]) i++;
    const a = stops[i], b = stops[i + 1];
    const t = gsap.utils.clamp(0, 1, (sy - ys[i]) / (ys[i + 1] - ys[i]));
    const e = ease(t);
    const pa = a.at(), pb = b.at();
    const sa = a.size(), sb = b.size();
    const dist = Math.hypot(pb.x - pa.x, pb.y - pa.y);
    const arc = b.kind === "hop" ? Math.min(220, dist * 0.4) * Math.sin(Math.PI * t) : 0;
    const x = pa.x + (pb.x - pa.x) * e;
    const y = pa.y + (pb.y - pa.y) * e - arc;
    const size = b.kind === "grow" ? sa + (sb - sa) * swell(t) : sa + (sb - sa) * e;
    const o = a.o === b.o ? a.o : (t > 0.5 ? b.o : a.o);
    const color = gsap.utils.interpolate(a.color, b.color, t);
    // a little squash as it lands
    const land = b.kind === "hop" && t > 0.88 && t < 1 ? (t - 0.88) / 0.12 : 0;
    gsap.set(el, { x, y, scaleX: (size / 100) * (1 + land * 0.18), scaleY: (size / 100) * (1 - land * 0.18), opacity: o, "--bc": color });
    const vid = $("[data-video]");
    const playing = vid && !vid.paused;
    const atPlay = !playing && i >= playStop - 1 && Math.abs(sy - ys[playStop]) < H() * 0.35;
    if (playing && i >= playStop - 1) el.style.opacity = 0;
    el.classList.toggle("play", atPlay);
    el.style.setProperty("--pi", atPlay ? 1 : 0);
  };
  gsap.ticker.add(render);
  return () => { live = true; };
}

const startBall = ball();
const intro = loader();
hero(intro);
intro.add(() => startBall?.(), "-=0.5");
spine();
world();
reveal();
ribbons();
marquee();
desk();
film();
bowls();
addEventListener("load", () => ScrollTrigger.refresh());
