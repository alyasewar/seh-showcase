// Board sounds made in the browser (Web Audio, no files). One noise bed is
// shaped into whichever instrument is moving, and only sounds while it moves:
//   pencil: dry, grainy, high;  biro: thin and fine;  felt: a wet squeak;
//   rubber: low and soft.  Plus a pin tap and the thread pulling tight.
let ctx = null, on = false, bed = null;

const VOICES = {
  pencil: { type: "bandpass", f: 5200, q: 0.9, g: 0.09, grit: 0.9 },
  biro: { type: "bandpass", f: 3400, q: 2.2, g: 0.05, grit: 0.5 },
  felt: { type: "bandpass", f: 1500, q: 5, g: 0.07, grit: 0.25, squeak: true },
  rubber: { type: "lowpass", f: 700, q: 0.7, g: 0.16, grit: 0.6 },
};

function noiseBuffer(c, secs = 2) {
  const b = c.createBuffer(1, c.sampleRate * secs, c.sampleRate), d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    // paper tooth: noise with sparse clicks
    const w = Math.random() * 2 - 1;
    last = 0.6 * last + 0.4 * w;
    d[i] = last + (Math.random() < 0.004 ? (Math.random() * 2 - 1) * 1.6 : 0);
  }
  return b;
}

function ensure() {
  if (ctx) return ctx;
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx); src.loop = true;
  const filter = ctx.createBiquadFilter();
  const grit = ctx.createGain(); // tremolo from a slow random LFO = uneven pressure
  const gain = ctx.createGain(); gain.gain.value = 0;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 23; const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.4;
  lfo.connect(lfoAmt).connect(grit.gain); grit.gain.value = 0.7;
  const squeak = ctx.createOscillator(); squeak.type = "sine"; const sqGain = ctx.createGain(); sqGain.gain.value = 0;
  squeak.connect(sqGain).connect(gain);
  src.connect(filter).connect(grit).connect(gain).connect(ctx.destination);
  src.start(); lfo.start(); squeak.start();
  bed = { filter, gain, lfo, squeak, sqGain, voice: null };
  return ctx;
}

function blip({ dur = 0.06, f0 = 900, f1 = 180, g = 0.12, type = "sine" }) {
  if (!on) return;
  const c = ensure(), t = c.currentTime;
  const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const a = c.createGain(); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.2);
  o.connect(a).connect(c.destination); o.start(t); o.stop(t + dur * 1.3);
}

export const sound = {
  get on() { return on; },
  toggle() { on = !on; if (on) ensure().resume(); else if (bed) bed.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02); return on; },
  // call on every frame the instrument moves; speed 0..1 scales loudness
  stroke(kind = "pencil", speed = 1) {
    if (!on) return;
    ensure();
    const v = VOICES[kind] || VOICES.pencil, t = ctx.currentTime;
    if (bed.voice !== kind) {
      bed.voice = kind;
      bed.filter.type = v.type; bed.filter.frequency.setTargetAtTime(v.f, t, 0.01); bed.filter.Q.value = v.q;
      bed.lfo.frequency.value = 12 + v.grit * 30;
    }
    bed.filter.frequency.setTargetAtTime(v.f * (0.85 + Math.random() * 0.3), t, 0.02);
    const g = v.g * (0.5 + 0.5 * Math.min(1, speed));
    bed.gain.gain.cancelScheduledValues(t);
    bed.gain.gain.setTargetAtTime(g, t, 0.015);
    bed.gain.gain.setTargetAtTime(0, t + 0.09, 0.04); // falls silent unless the next frame keeps it going
    if (v.squeak) {
      bed.squeak.frequency.setTargetAtTime(900 + Math.random() * 500, t, 0.03);
      bed.sqGain.gain.setTargetAtTime(Math.random() < 0.3 ? 0.05 : 0.0, t, 0.02);
    } else bed.sqGain.gain.setTargetAtTime(0, t, 0.02);
  },
  tap() { blip({ dur: 0.05, f0: 1100, f1: 200, g: 0.1 }); },
  zip() { blip({ dur: 0.18, f0: 300, f1: 1400, g: 0.025, type: "sawtooth" }); },
};
