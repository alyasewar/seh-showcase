// A 3D highlighter, built in three.js, that floats over the board and draws
// each highlight as the scroll reaches it. It hides itself when no highlight
// is being drawn.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const INK = { y: 0xffd83a, p: 0xff8fb0, b: 0x6fb6ff, o: 0xffa24a };

function penModel() {
  const g = new THREE.Group();
  // profile along +y, tip at y = 0 (units: 1 = body radius)
  const prof = [[0, 0], [0.32, 0.05], [0.42, 0.55], [0.62, 0.9], [0.62, 1.25], [0.95, 1.45], [1, 1.7], [1, 7.6], [0.97, 7.9], [0, 7.95]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshPhysicalMaterial({ color: 0xfaf7ef, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }));
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 2.6, 40), new THREE.MeshPhysicalMaterial({ color: 0xffd83a, roughness: 0.25, clearcoat: 1 }));
  cap.position.y = 6.6;
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.4, 0.3), cap.material);
  clip.position.set(0, 6.7, 1.15);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.5, 40), cap.material);
  band.position.y = 2.2;
  // chisel felt tip
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.7, 0.26), new THREE.MeshStandardMaterial({ color: 0xffd83a, roughness: 1 }));
  tip.position.y = 0.2; tip.rotation.z = 0.5;
  g.add(body, cap, clip, band, tip);
  g.userData.ink = [cap.material, tip.material];
  return g;
}

function shadowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"); const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, "rgba(40,28,10,.45)"); gr.addColorStop(1, "rgba(40,28,10,0)");
  x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createPen(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-300, 500, 800); scene.add(key);
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -4000, 4000);
  const pen = penModel(); scene.add(pen);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex(), transparent: true, depthWrite: false }));
  scene.add(shadow);
  const size = () => { renderer.setSize(innerWidth, innerHeight, false); cam.right = innerWidth; cam.bottom = -innerHeight; cam.updateProjectionMatrix(); };
  size(); addEventListener("resize", size);

  const state = { x: 0, y: 0, s: 20, last: -1e9, ink: "y", lift: 1 };
  const cur = { x: 0, y: 0, s: 20, lift: 1 };
  let shown = false;
  function frame(t) {
    const active = t - state.last < 160;
    state.lift = active ? 0 : 1;
    if (!active && cur.lift > 0.98) { if (shown) { renderer.clear(); shown = false; } return; }
    shown = true;
    const k = 0.35;
    cur.x += (state.x - cur.x) * k; cur.y += (state.y - cur.y) * k; cur.s += (state.s - cur.s) * k;
    cur.lift += (state.lift - cur.lift) * 0.18;
    const s = cur.s, lift = cur.lift;
    pen.scale.setScalar(s);
    // lean up and to the right, tilted towards the viewer, lifting off the paper when done
    pen.position.set(cur.x + lift * s * 2, -cur.y + lift * s * 3, 200);
    pen.rotation.set(0.55, 0.25 + Math.sin(t / 220) * 0.04, -0.62);
    shadow.position.set(cur.x + s * 3.4 + lift * s * 3, -cur.y - s * 1.4, 0);
    shadow.scale.set(s * 9, s * 2.6, 1);
    shadow.rotation.z = 0.5;
    shadow.material.opacity = 0.85 * (1 - lift * 0.6);
    renderer.render(scene, cam);
  }
  renderer.setAnimationLoop(frame);

  return {
    // put the felt tip at screen point x, y; h = height of the band being drawn
    draw(x, y, h, ink = "y") {
      state.x = x; state.y = y; state.s = Math.max(6, Math.min(40, h * 0.42)); state.last = performance.now();
      if (ink !== state.ink) { state.ink = ink; pen.userData.ink.forEach((m) => m.color.setHex(INK[ink] ?? INK.y)); }
    },
  };
}
