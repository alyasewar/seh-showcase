// Synthetic documents drawn on canvas. Every name, number and date here is
// made up and labelled SAMPLE; nothing is copied from a real document.
import * as THREE from "three";

const PAPER = "#f3eee3";
const INK = "#121a33";
const MUTE = "#8a8578";
const OCHRE = "#d9962f";
const NAVY = "#1b3a8c";

function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d")];
}
function tex(c, renderer) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function grain(g, w, h, a = 0.05) {
  const img = g.getImageData(0, 0, w, h); const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 255 * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}
function lines(g, x, y, w, rows, gap = 26, color = "#d8d1c2") {
  g.fillStyle = color;
  for (let i = 0; i < rows; i++) { const lw = w * (0.55 + 0.45 * Math.abs(Math.sin(i * 7.3))); g.fillRect(x, y + i * gap, lw, 9); }
}
function sample(g, w, h) {
  g.save(); g.translate(w / 2, h / 2); g.rotate(-0.5);
  g.font = `800 ${w * 0.11}px Cabinet, Switzer`; g.fillStyle = "rgba(27,58,140,.07)"; g.textAlign = "center";
  g.fillText("SAMPLE", 0, 0); g.restore();
}
function field(g, x, y, label, value, size = 30, color = INK) {
  g.fillStyle = MUTE; g.font = "500 17px Maple, monospace"; g.fillText(label.toUpperCase(), x, y);
  g.fillStyle = color; g.font = `700 ${size}px Switzer`; g.fillText(value, x, y + size + 8);
}

export function licence(r) {
  const [c, g] = canvas(724, 1024);
  g.fillStyle = PAPER; g.fillRect(0, 0, 724, 1024);
  g.fillStyle = NAVY; g.fillRect(0, 0, 724, 150);
  g.fillStyle = "#f3eee3"; g.font = "800 46px Cabinet, Switzer"; g.fillText("TRADE LICENCE", 54, 92);
  g.font = "500 18px Maple, monospace"; g.fillText("SAMPLE · SYNTHETIC DATA", 56, 126);
  field(g, 54, 220, "Trade name", "Al Reem Restaurant Est.", 34);
  field(g, 54, 320, "Licence no.", "CN-0000000-SAMPLE", 28);
  field(g, 54, 410, "Activity", "Restaurant", 28);
  field(g, 54, 500, "Issue date", "20 NOV 2025", 28);
  g.strokeStyle = OCHRE; g.lineWidth = 6; g.strokeRect(40, 560, 420, 100);
  field(g, 54, 590, "Expiry date", "19 NOV 2026", 36, "#b4532f");
  lines(g, 54, 720, 600, 8);
  sample(g, 724, 1024); grain(g, 724, 1024);
  return tex(c, r);
}

export function moa(r) {
  const [c, g] = canvas(724, 1024);
  g.fillStyle = "#f6f2ea"; g.fillRect(0, 0, 724, 1024);
  g.fillStyle = INK; g.font = "800 38px Cabinet, Switzer"; g.fillText("MEMORANDUM OF", 54, 110); g.fillText("ASSOCIATION", 54, 154);
  g.fillStyle = MUTE; g.font = "500 17px Maple, monospace"; g.fillText("SAMPLE · NOT A LEGAL DOCUMENT", 56, 192);
  for (let s = 0; s < 4; s++) { g.fillStyle = INK; g.font = "700 22px Switzer"; g.fillText(`Article ${s + 1}`, 54, 260 + s * 170); lines(g, 54, 285 + s * 170, 610, 4); }
  g.strokeStyle = NAVY; g.lineWidth = 3; g.beginPath(); g.moveTo(70, 960); g.bezierCurveTo(120, 900, 160, 990, 210, 940); g.bezierCurveTo(250, 905, 270, 970, 330, 930); g.stroke();
  g.fillStyle = MUTE; g.font = "500 15px Maple, monospace"; g.fillText("SYNTHETIC SIGNATURE", 70, 990);
  sample(g, 724, 1024); grain(g, 724, 1024);
  return tex(c, r);
}

export function salaries(r) {
  const [c, g] = canvas(724, 1024);
  g.fillStyle = "#fbf8f1"; g.fillRect(0, 0, 724, 1024);
  g.fillStyle = INK; g.font = "800 40px Cabinet, Switzer"; g.fillText("Salary list", 54, 110);
  g.fillStyle = MUTE; g.font = "500 17px Maple, monospace"; g.fillText("NOVEMBER · SAMPLE · 14 WORKERS", 56, 146);
  g.fillStyle = "#e7e0d1"; g.fillRect(54, 190, 616, 2);
  const names = ["Worker 01", "Worker 02", "Worker 03", "Worker 04", "Worker 05", "Worker 06", "Worker 07", "Worker 08", "Worker 09", "Worker 10", "Worker 11", "Worker 12", "Worker 13", "Worker 14"];
  names.forEach((n, i) => {
    const y = 236 + i * 52;
    g.fillStyle = INK; g.font = "600 22px Switzer"; g.fillText(n, 54, y);
    g.fillStyle = MUTE; g.font = "500 18px Maple, monospace"; g.fillText("AE00 •••• " + String(1000 + i * 37).slice(-4), 270, y);
    g.fillStyle = INK; g.textAlign = "right"; g.fillText("AED —", 670, y); g.textAlign = "left";
    g.fillStyle = "#efe9dc"; g.fillRect(54, y + 18, 616, 1);
  });
  sample(g, 724, 1024); grain(g, 724, 1024, 0.04);
  return tex(c, r);
}

export function idcard(r) {
  const [c, g] = canvas(1024, 646);
  const grd = g.createLinearGradient(0, 0, 1024, 646); grd.addColorStop(0, "#e9eef7"); grd.addColorStop(1, "#d3dcec");
  g.fillStyle = grd; g.fillRect(0, 0, 1024, 646);
  g.fillStyle = NAVY; g.font = "800 40px Cabinet, Switzer"; g.fillText("IDENTITY CARD", 60, 90);
  g.fillStyle = MUTE; g.font = "500 18px Maple, monospace"; g.fillText("SAMPLE · SYNTHETIC", 62, 124);
  g.fillStyle = "#b9c4d8"; g.beginPath(); g.roundRect(60, 170, 260, 330, 18); g.fill();
  g.fillStyle = "#8f9cb6"; g.beginPath(); g.arc(190, 290, 62, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(190, 470, 110, 90, 0, Math.PI, 0); g.fill();
  field(g, 370, 210, "Name", "Huda Sample", 36);
  field(g, 370, 320, "ID no.", "000-0000-0000000-0", 28);
  field(g, 370, 420, "Expiry", "03 JAN 2027", 28);
  grain(g, 1024, 646, 0.03);
  return tex(c, r);
}

export function payroll(r) {
  const [c, g] = canvas(1024, 646);
  const grd = g.createLinearGradient(0, 0, 1024, 646); grd.addColorStop(0, "#1b3a8c"); grd.addColorStop(1, "#0c1a44");
  g.fillStyle = grd; g.beginPath(); g.roundRect(0, 0, 1024, 646, 40); g.fill();
  g.fillStyle = "rgba(255,255,255,.07)"; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(840, 120, 60 + i * 46, 0, Math.PI * 2); g.lineWidth = 2; g.strokeStyle = "rgba(255,255,255,.06)"; g.stroke(); }
  g.fillStyle = "#f3eee3"; g.font = "800 40px Cabinet, Switzer"; g.fillText("DEMO EXCHANGE", 64, 96);
  g.font = "500 18px Maple, monospace"; g.fillStyle = "rgba(243,238,227,.7)"; g.fillText("SAMPLE · WPS PAYROLL CARD", 66, 132);
  const chip = g.createLinearGradient(0, 220, 0, 320); chip.addColorStop(0, "#e9c27a"); chip.addColorStop(1, "#b98a3c");
  g.fillStyle = chip; g.beginPath(); g.roundRect(66, 220, 130, 100, 16); g.fill();
  g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 2; g.strokeRect(96, 236, 70, 68);
  g.fillStyle = "#f3eee3"; g.font = "600 52px Maple, monospace"; g.fillText("0000 •••• •••• 0418", 66, 440);
  g.font = "500 18px Maple, monospace"; g.fillStyle = "rgba(243,238,227,.7)"; g.fillText("CARDHOLDER", 66, 520); g.fillText("VALID THRU", 720, 520);
  g.fillStyle = "#f3eee3"; g.font = "700 32px Switzer"; g.fillText("REEM A. SAMPLE", 66, 562); g.fillText("11/29", 720, 562);
  return tex(c, r);
}

export function sticky(r) {
  const [c, g] = canvas(600, 600);
  g.fillStyle = "#f2c46a"; g.fillRect(0, 0, 600, 600);
  g.fillStyle = "rgba(0,0,0,.05)"; g.fillRect(0, 0, 600, 70);
  g.fillStyle = "#2a2116"; g.font = "italic 600 44px Switzer";
  ["Call Al Reem", "about the licence", "— promised", "Thursday!"].forEach((t, i) => g.fillText(t, 50, 170 + i * 82));
  grain(g, 600, 600, 0.05);
  return tex(c, r);
}

export function chat(r) {
  const [c, g] = canvas(500, 1024);
  g.fillStyle = "#0f1421"; g.fillRect(0, 0, 500, 1024);
  g.fillStyle = "#1a2134"; g.fillRect(0, 0, 500, 120);
  g.fillStyle = "#f3eee3"; g.font = "700 30px Switzer"; g.fillText("Al Reem · PRO", 40, 76);
  const bubble = (y, text, me, h = 72) => {
    g.fillStyle = me ? "#2f62c4" : "#273049";
    const w = Math.min(380, 30 + g.measureText(text).width);
    const x = me ? 460 - w : 40;
    g.beginPath(); g.roundRect(x, y, w, h, 22); g.fill();
    g.fillStyle = "#f3eee3"; g.fillText(text, x + 18, y + 46);
  };
  g.font = "500 26px Switzer";
  bubble(170, "Licence photo attached", false);
  g.fillStyle = "#3a4560"; g.beginPath(); g.roundRect(40, 260, 300, 220, 20); g.fill();
  g.fillStyle = "#56617d"; g.font = "500 20px Maple, monospace"; g.fillText("IMG_0412.jpg", 70, 380);
  g.font = "500 26px Switzer";
  bubble(510, "Is this the new one?", true);
  bubble(600, "ID copy tomorrow", false);
  bubble(690, "Salary day is Tuesday", true);
  bubble(780, "ok", false);
  return tex(c, r);
}

export function stamp(r) {
  const [c, g] = canvas(512, 512);
  g.translate(256, 256);
  g.strokeStyle = "rgba(27,58,140,.92)"; g.fillStyle = "rgba(27,58,140,.92)";
  g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 230, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 196, 0, Math.PI * 2); g.stroke();
  g.font = "800 40px Cabinet, Switzer"; g.textAlign = "center";
  const text = "DEMO EXCHANGE · SAMPLE · ";
  for (let i = 0; i < text.length; i++) { g.save(); g.rotate((i / text.length) * Math.PI * 2); g.fillText(text[i], 0, -150); g.restore(); }
  g.font = "800 64px Cabinet, Switzer"; g.fillText("ONE", 0, 0); g.fillText("RECORD", 0, 60);
  return tex(c, r);
}
