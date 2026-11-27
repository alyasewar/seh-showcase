import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import * as D from "./docs.js";

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/* ── smooth scroll ── */
const lenis = reduce ? null : new Lenis({ lerp: 0.09 });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  lenis.stop();
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); lenis.scrollTo(a.getAttribute("href"), { duration: 1.8 }); }));
}

/* ── the stage: synthetic documents as lit paper in 3D ── */
const canvas = $("[data-gl]");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.45;
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
camera.position.set(0, 0, 4.4);

const key = new THREE.DirectionalLight(0xffdcae, 2.6); key.position.set(-2.5, 3, 4); scene.add(key);
const rim = new THREE.DirectionalLight(0x6f97ff, 1.6); rim.position.set(3, 1.5, -3); scene.add(rim);
const sweep = new THREE.PointLight(0xfff1d6, 0, 3, 1.5); sweep.position.set(-2, 0.4, 1); scene.add(sweep);

function sheet(w, h, map, { bend = 0.06, back = "#e9e2d3", physical = false } = {}) {
  const geo = new THREE.PlaneGeometry(w, h, 40, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i) / w; pos.setZ(i, -bend * (x * x * 4 - 1) * w * 0.5); }
  geo.computeVertexNormals();
  const front = physical
    ? new THREE.MeshPhysicalMaterial({ map, roughness: 0.28, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12, transparent: true })
    : new THREE.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0, transparent: true });
  const backMat = new THREE.MeshStandardMaterial({ color: back, roughness: 0.9, transparent: true });
  const g = new THREE.Group();
  const f = new THREE.Mesh(geo, front);
  const b = new THREE.Mesh(geo, backMat); b.rotation.y = Math.PI; b.position.z = -0.002;
  g.add(f, b);
  g.userData.mats = [front, backMat];
  return g;
}
function phone(map) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.94, 0.045), new THREE.MeshPhysicalMaterial({ color: 0x14171f, roughness: 0.35, metalness: 0.6, clearcoat: 1, transparent: true }));
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.84), new THREE.MeshBasicMaterial({ map, transparent: true }));
  screen.position.z = 0.0235;
  g.add(body, screen);
  g.userData.mats = [body.material, screen.material];
  return g;
}

// state = [x, y, z, rx, ry, rz, scale, opacity]
const docs = [];
function addDoc(obj, states) { obj.userData.states = states; obj.userData.cur = states[0].slice(); scene.add(obj); docs.push(obj); return obj; }
let stampMesh;

async function build() {
  await document.fonts.ready;
  const A4 = [0.62, 0.88], CARD = [0.74, 0.467];
  // stack pose for the "one record" act, shared by everything that gets filed
  const S = (i, dx = 0, rz = 0) => [0.85 + dx * 1.6, -0.25 + i * 0.035, 0.6 + i * 0.006, -0.78, -0.12, -0.28 + rz, 1.65, 1];
  const T = (i, dx = 0, rz = 0) => [-1.2 + dx * 1.6, -0.2 + i * 0.035, 0.6 + i * 0.006, -0.55, 0.55, -0.08 + rz, 1.65, 1];
  addDoc(sheet(...A4, D.salaries(renderer)), [
    [1.15, -0.72, -0.5, 0.25, -0.35, 0.22, 0.9, 1], [2.1, -1.1, -1.4, 0.9, -0.9, 0.6, 1, 1], [1.8, -0.9, -2.8, 0.4, -0.5, 0.3, 1, 0.25], S(0, 0.02, 0.06), T(0, 0.02, 0.05)]);
  addDoc(sheet(...A4, D.moa(renderer)), [
    [1.7, 0.62, -1.3, -0.12, -0.6, -0.2, 0.9, 1], [2.6, 1.2, -2.4, -0.6, -1.2, -0.5, 1, 1], [2.2, 1.0, -3.4, -0.3, -0.8, -0.3, 1, 0.25], S(1, -0.03, -0.05), T(1, -0.03, -0.04)]);
  addDoc(sheet(...CARD, D.idcard(renderer), { bend: 0.01, back: "#cfd8e8" }), [
    [-1.25, -0.72, 0.2, -0.3, 0.45, -0.3, 0.9, 1], [-2.3, -1.25, 0.6, -0.9, 0.9, -0.7, 1, 1], [-2.0, -1.0, -2.6, -0.4, 0.6, -0.3, 1, 0.25], S(2, -0.08, 0.12), T(2, -0.06, 0.1)]);
  addDoc(sheet(...CARD, D.payroll(renderer), { bend: 0.0, back: "#0c1a44", physical: true }), [
    [0.1, 1.02, -0.8, 0.55, 0.2, 0.4, 0.9, 1], [0.4, 1.9, -0.4, 1.3, 0.9, 1.0, 1, 1], [0.6, 1.6, -3, 0.7, 0.4, 0.5, 1, 0.25], S(3, 0.1, -0.18), T(3, 0.08, -0.16)]);
  addDoc(sheet(0.42, 0.42, D.sticky(renderer), { bend: 0.03, back: "#e5b45a" }), [
    [-0.4, -1.08, 0.5, 0.2, -0.25, 0.22, 0.9, 1], [-0.9, -2.0, 1.4, 0.8, -0.8, 0.9, 1, 1], [-0.6, -1.6, -2, 0.4, -0.3, 0.4, 1, 0.25], S(4, 0.26, 0.4), T(4, 0.24, 0.36)]);
  const lic = addDoc(sheet(...A4, D.licence(renderer)), [
    [-1.55, 0.5, -0.6, 0.18, 0.5, 0.14, 0.9, 1], [-2.8, 0.9, -1.6, 0.7, 1.1, 0.5, 1, 1], [-0.95, 0.02, 1.35, 0.02, 0.22, 0.03, 1.08, 1], S(5, 0, 0), T(5, 0, 0)]);
  addDoc(phone(D.chat(renderer)), [
    [2.15, -0.15, 0.1, 0.08, -0.5, 0.1, 0.9, 1], [3.0, 0.2, 0.8, 0.4, -1.1, 0.4, 1, 1], [2.6, 0.1, -2.6, 0.2, -0.7, 0.2, 1, 0.25], [2.4, -1.4, -1.5, 0.6, -0.9, 0.5, 0.6, 0], [2.4, -1.4, -1.5, 0.6, -0.9, 0.5, 0.6, 0]]);
  const sm = new THREE.MeshBasicMaterial({ map: D.stamp(renderer), transparent: true, opacity: 0, depthWrite: false });
  stampMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), sm);
  stampMesh.position.set(0.0, -0.24, 0.012);
  lic.add(stampMesh);
  docs.forEach((d, i) => { d.userData.seed = i * 1.7; apply(d, d.userData.cur); });
}
function apply(d, s) {
  d.position.set(s[0], s[1], s[2]);
  d.rotation.set(s[3], s[4], s[5]);
  d.scale.setScalar(s[6]);
  d.userData.mats.forEach((m) => { m.opacity = s[7]; m.visible = s[7] > 0.01; });
}

/* acts: where each act's text sits in the stage, as scroll positions */
const stage = $("[data-stage]");
const acts = $$("[data-act]");
let anchors = [];
const measure = () => {
  anchors = acts.map((a, i) => (i === 0 ? 0 : stage.offsetTop + a.offsetTop + a.offsetHeight / 2 - innerHeight / 2));
};
const pose = { act: 0, t: 0 };
function stageProgress() {
  const y = scrollY;
  let i = 0;
  while (i < anchors.length - 2 && y >= anchors[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (y - anchors[i]) / (anchors[i + 1] - anchors[i])));
  // hold on each act for a beat, travel between them
  const tt = smooth(Math.min(1, Math.max(0, (t - 0.18) / 0.64)));
  pose.act = i; pose.t = tt;
  return { i, tt, raw: t };
}

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener("pointermove", (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  // keep the cloud framed on narrow screens
  camera.position.z = innerWidth < 760 ? 6.4 : 4.4;
  camera.updateProjectionMatrix();
  measure();
}
addEventListener("resize", resize);

const intro = { v: reduce ? 1 : 0 };
let stageOn = true;
function frame(time) {
  const t = time / 1000;
  const { i, tt } = stageProgress();
  const stageEnd = stage.offsetTop + stage.offsetHeight - innerHeight;
  const fade = 1 - Math.min(1, Math.max(0, (scrollY - stageEnd) / (innerHeight * 0.7)));
  canvas.style.opacity = fade;
  if (fade <= 0) { stageOn = false; return; }
  stageOn = true;
  mouse.sx = lerp(mouse.sx, mouse.x, 0.05); mouse.sy = lerp(mouse.sy, mouse.y, 0.05);
  camera.position.x = mouse.sx * 0.35; camera.position.y = -mouse.sy * 0.22;
  camera.lookAt(0, 0, 0);
  const k = reduce ? 1 : 0.075;
  for (const d of docs) {
    const st = d.userData.states, a = st[i], b = st[Math.min(i + 1, st.length - 1)], cur = d.userData.cur;
    for (let j = 0; j < 8; j++) cur[j] = lerp(cur[j], lerp(a[j], b[j], tt), k);
    const settled = i >= 3 ? 0.25 : 1; // the filed stack floats less
    const s = d.userData.seed;
    const out = cur.slice();
    out[1] += Math.sin(t * 0.7 + s) * 0.035 * settled;
    out[3] += Math.sin(t * 0.5 + s * 2) * 0.04 * settled;
    out[5] += Math.cos(t * 0.45 + s) * 0.03 * settled;
    // intro: documents arrive from the dark
    out[2] -= (1 - intro.v) * 6; out[6] *= 0.4 + 0.6 * intro.v; out[7] *= intro.v;
    apply(d, out);
  }
  // the stamp lands as the stack settles
  const stampIn = i === 2 ? Math.max(0, (tt - 0.75) / 0.25) : i >= 3 ? 1 : 0;
  stampMesh.material.opacity = smooth(stampIn) * 0.95;
  stampMesh.scale.setScalar(1 + (1 - smooth(stampIn)) * 1.4);
  // a light sweeps across the record: the fingerprint
  sweep.intensity = i === 3 ? Math.sin(tt * Math.PI) * 6 : 0;
  sweep.position.x = -2.2 + tt * 2.6;
  renderer.render(scene, camera);
}

/* ── text: each act's words rise in and drift out ── */
function texts() {
  acts.forEach((a, n) => {
    const parts = a.querySelectorAll(".big, .side, .steps li, .eyebrow");
    if (n === 0) {
      gsap.to(a.children, { y: -80, autoAlpha: 0, stagger: 0.04, ease: "none", scrollTrigger: { trigger: a, start: "bottom 95%", end: "bottom 40%", scrub: 0.5 } });
      return;
    }
    gsap.timeline({ scrollTrigger: { trigger: a, start: "top 85%", end: "bottom 15%", scrub: 0.6 } })
      .fromTo(parts, { y: 90, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: 0.06, duration: 0.3, ease: "power3.out" })
      .to(parts, { y: 0, duration: 0.4 })
      .to(parts, { y: -70, autoAlpha: 0, stagger: 0.04, duration: 0.3, ease: "power2.in" });
  });
}

/* ── loader: count to 100 while the documents are drawn ── */
async function boot() {
  const count = $("[data-veilcount]");
  const n = { v: 0 };
  const counting = gsap.to(n, { v: 100, duration: reduce ? 0 : 1.8, ease: "power2.inOut", onUpdate: () => (count.textContent = Math.round(n.v)) });
  await build();
  resize();
  await counting;
  document.body.classList.remove("loading");
  gsap.set(".act-hero .w, .act-hero .lede, .act-hero .eyebrow, .act-hero .hint", { yPercent: 110, autoAlpha: 0 });
  gsap.timeline({ onComplete: () => lenis?.start() })
    .to("[data-veil]", { yPercent: -100, duration: reduce ? 0 : 1.1, ease: "expo.inOut" })
    .to(intro, { v: 1, duration: reduce ? 0 : 2.2, ease: "expo.out" }, "-=0.6")
    .to(".act-hero .eyebrow, .act-hero .w, .act-hero .lede, .act-hero .hint", { yPercent: 0, autoAlpha: 1, duration: 1.1, ease: "expo.out", stagger: 0.08 }, "-=2");
  renderer.setAnimationLoop(frame);
  texts();
  rest();
  ScrollTrigger.refresh();
}

/* ── everything after the stage ── */
function rest() {
  // hub: the screens slide past sideways
  const rail = $("[data-rail]");
  gsap.to(rail, { x: () => -(rail.scrollWidth - innerWidth), ease: "none",
    scrollTrigger: { trigger: "[data-hub]", start: "top top", end: "bottom bottom", scrub: 0.7, invalidateOnRefresh: true } });
  $$(".shot").forEach((s) => gsap.fromTo(s.querySelector(".shot-img"), { rotate: 3, scale: 0.92 }, { rotate: -2, scale: 1, ease: "none",
    scrollTrigger: { trigger: "[data-hub]", start: "top top", end: "bottom bottom", scrub: true } }));
  gsap.from(".hub-head > *", { y: 60, autoAlpha: 0, stagger: 0.08, duration: 1, ease: "expo.out", scrollTrigger: { trigger: "[data-hub]", start: "top 70%" } });

  // results: numbers count up
  $$("[data-count]").forEach((el) => {
    const o = { v: 0 };
    gsap.to(o, { v: +el.dataset.count, duration: 1.6, ease: "expo.out", onUpdate: () => (el.textContent = Math.round(o.v)), scrollTrigger: { trigger: el, start: "top 85%" } });
  });
  gsap.from(".nums > div", { y: 80, autoAlpha: 0, stagger: 0.1, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: ".nums", start: "top 85%" } });

  desk();
  film();
  $$(".credits dl > div").forEach((el) => gsap.from(el, { y: 50, autoAlpha: 0, duration: 1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 92%" } }));
  gsap.from(".end", { yPercent: 40, autoAlpha: 0, ease: "power3.out", scrollTrigger: { trigger: ".end", start: "top bottom", end: "bottom bottom", scrub: 0.6 } });
}

/* ── the desk: the phone capture, cleaned, with the screen blanked ── */
function desk() {
  ScrollTrigger.create({ trigger: "[data-desk]", start: "top 200%", once: true, onEnter: startDesk });
}
async function startDesk() {
  const { SparkRenderer, SplatMesh } = await import("@sparkjsdev/spark");
  const c = $("[data-deskgl]");
  const r = new THREE.WebGLRenderer({ canvas: c, antialias: false });
  r.setPixelRatio(Math.min(1.75, devicePixelRatio));
  r.setClearColor(0x140f0b);
  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(46, 1, 0.01, 100);
  cam.up.set(0, -1, 0); // the phone capture has y pointing down
  sc.add(new SparkRenderer({ renderer: r }));
  sc.add(new SplatMesh({ url: "./splat/desk.ply" }));
  const target = new THREE.Vector3(-0.1, -0.12, 0.25);
  const BASE = { yaw: -1.57, pitch: -0.6, dist: 1.5 };
  const view = { ...BASE }, goal = { yaw: BASE.yaw, pitch: BASE.pitch };
  const tags = [
    { el: $('[data-tag="screen"]'), p: new THREE.Vector3(0.06, -0.2, 0.5) },
    { el: $('[data-tag="tray"]'), p: new THREE.Vector3(0.54, -0.2, 0.06) },
    { el: $('[data-tag="phone"]'), p: new THREE.Vector3(0.04, -0.02, -0.39) },
  ];
  gsap.fromTo(view, { dist: 2.0, pitch: -0.95 }, { dist: BASE.dist, pitch: BASE.pitch, ease: "none", scrollTrigger: { trigger: "[data-desk]", start: "top bottom", end: "top top", scrub: true } });
  gsap.to(tags.map((x) => x.el), { autoAlpha: 1, stagger: 0.15, scrollTrigger: { trigger: "[data-desk]", start: "top 30%" } });
  gsap.from(".desk-copy > *", { y: 60, autoAlpha: 0, stagger: 0.08, duration: 1, ease: "expo.out", scrollTrigger: { trigger: "[data-desk]", start: "top 40%" } });
  let drag = null;
  c.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY, yaw: goal.yaw, pitch: goal.pitch }; c.setPointerCapture(e.pointerId); gsap.to("[data-hint]", { autoAlpha: 0 }); });
  c.addEventListener("pointermove", (e) => {
    if (!drag) return;
    goal.yaw = gsap.utils.clamp(BASE.yaw - 0.6, BASE.yaw + 0.6, drag.yaw - (e.clientX - drag.x) * 0.004);
    goal.pitch = gsap.utils.clamp(-1.05, -0.25, drag.pitch - (e.clientY - drag.y) * 0.003);
  });
  const end = () => (drag = null);
  c.addEventListener("pointerup", end); c.addEventListener("pointercancel", end);
  addEventListener("deviceorientation", (e) => { if (drag || e.gamma == null) return; goal.yaw = BASE.yaw + gsap.utils.clamp(-0.6, 0.6, e.gamma / 60); }, { passive: true });
  const size = () => { const b = c.getBoundingClientRect(); r.setSize(b.width, b.height, false); cam.aspect = b.width / b.height; cam.updateProjectionMatrix(); };
  size(); addEventListener("resize", size);
  let on = false;
  ScrollTrigger.create({ trigger: "[data-desk]", start: "top bottom", end: "bottom top", onToggle: (st) => (on = st.isActive) });
  const v = new THREE.Vector3();
  r.setAnimationLoop((time) => {
    if (!on) return;
    const idle = drag ? 0 : Math.sin(time / 2600) * 0.05;
    view.yaw += (goal.yaw + idle - view.yaw) * 0.08;
    view.pitch += (goal.pitch - view.pitch) * 0.08;
    const cp = Math.cos(view.pitch);
    cam.position.set(target.x + Math.sin(view.yaw) * cp * view.dist, target.y + Math.sin(view.pitch) * view.dist, target.z + Math.cos(view.yaw) * cp * view.dist);
    cam.lookAt(target);
    r.render(sc, cam);
    const b = c.getBoundingClientRect();
    for (const tg of tags) { v.copy(tg.p).project(cam); tg.el.style.left = `${(v.x * 0.5 + 0.5) * b.width}px`; tg.el.style.top = `${(-v.y * 0.5 + 0.5) * b.height}px`; }
  });
}

/* ── the film, with sound: English voice, Arabic subtitles ── */
function film() {
  const player = $("[data-player]"), vid = $("[data-video]");
  vid.addEventListener("error", () => { const n = document.createElement("p"); n.className = "film-soon mono"; n.textContent = "The film goes up here before poster day: English voice, Arabic subtitles."; player.append(n); }, { once: true });
  const play = () => { vid.controls = true; vid.muted = false; vid.play().catch(() => {}); };
  $("[data-play]").addEventListener("click", play);
  vid.addEventListener("play", () => player.classList.add("playing"));
  vid.addEventListener("pause", () => { if (vid.currentTime < 0.1) player.classList.remove("playing"); });
  ScrollTrigger.create({ trigger: "[data-film]", start: "top bottom", end: "bottom top", onLeave: () => vid.pause(), onLeaveBack: () => vid.pause() });
  gsap.from(".film-title", { yPercent: 50, autoAlpha: 0, ease: "power3.out", scrollTrigger: { trigger: "[data-film]", start: "top 85%", end: "top 30%", scrub: 0.6 } });
  gsap.fromTo(player, { scale: 0.82, borderRadius: 80 }, { scale: 1, borderRadius: 24, ease: "none", scrollTrigger: { trigger: player, start: "top bottom", end: "center center", scrub: 0.6 } });
}

boot();
