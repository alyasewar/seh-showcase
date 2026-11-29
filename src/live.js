// Live counters for the board, read from the wall's API and rolled with Scritto.
// Only counts leave the browser: a visit, a number of pokes, and a random id for "who's here now".
import "@scritto/core";

export const API = "https://br-holy-mouse-bgjzjmaa-wall.compute.c-9.eu-central-1.aws.neon.tech";
const store = (k, make) => { try { let v = localStorage.getItem(k); if (!v) { v = make(); localStorage.setItem(k, v); } return v; } catch { return make(); } };
export const SID = store("seh-sid", () => crypto.randomUUID?.() ?? String(Math.random()).slice(2));

const ord = (n) => { const s = ["th", "st", "nd", "rd"], v = n % 100; return s[(v - 20) % 10] || s[v] || s[0]; };
const fmt = (n) => Number(n).toLocaleString("en-US");
const state = { visits: 0, pokes: 0, entries: 0, here: 1, you: 0, t0: Date.now(), pending: 0 };
const views = new Set();

export function liveSentence(host) {
  host.classList.add("live");
  host.innerHTML = `<scritto-flow>You're the <scritto-text data-k="you"></scritto-text> visitor. <span data-herel></span> This board has been opened <scritto-text data-k="visits"></scritto-text> times and poked at <scritto-text data-k="pokes"></scritto-text> times, and <scritto-text data-k="entries"></scritto-text> <span data-drw>drawings are</span> on the wall. You've been here for <scritto-text data-k="secs"></scritto-text>.</scritto-flow>`;
  views.add(host); paint(); return host;
}

function paint() {
  const secs = Math.round((Date.now() - state.t0) / 1000);
  const val = { you: state.you ? `${fmt(state.you)}${ord(state.you)}` : "—", visits: fmt(state.visits), pokes: fmt(state.pokes + state.pending), entries: fmt(state.entries), secs: secs < 60 ? `${secs} second${secs === 1 ? "" : "s"}` : `${Math.floor(secs / 60)} min ${secs % 60} s` };
  views.forEach((h) => {
    h.querySelectorAll("scritto-text[data-k]").forEach((el) => { const v = val[el.dataset.k]; if (el.value !== v) el.value = v; });
    const here = h.querySelector("[data-herel]");
    const alone = state.here <= 1 ? "1" : "n";
    if (here && here.dataset.mode !== alone) { here.dataset.mode = alone; here.innerHTML = alone === "1" ? "You're the only one here right now." : `<scritto-text data-k2="here"></scritto-text> people are here right now.`; }
    const h2 = h.querySelector('[data-k2="here"]'); if (h2) h2.value = fmt(state.here);
    const dw = h.querySelector("[data-drw]"); if (dw) dw.textContent = state.entries === 1 ? "drawing is" : "drawings are";
  });
}

const post = (path, body) => fetch(API + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
const apply = (d) => { if (!d || d.error) return; Object.assign(state, { visits: d.visits ?? state.visits, pokes: d.pokes ?? state.pokes, entries: d.entries ?? state.entries, here: d.here ?? state.here }); if (d.you) state.you = d.you; paint(); };

export function startLive() {
  // one visit per browser tab session; the visitor number comes back with it
  let counted = false; try { counted = sessionStorage.getItem("seh-visit") === "1"; } catch {}
  if (!counted) post("/hit", { kind: "visit", sid: SID }).then((d) => { apply(d); try { sessionStorage.setItem("seh-visit", "1"); sessionStorage.setItem("seh-you", d.you); } catch {} }).catch(() => {});
  else { try { state.you = Number(sessionStorage.getItem("seh-you")) || 0; } catch {} fetch(`${API}/stats?sid=${SID}`).then((r) => r.json()).then(apply).catch(() => {}); }
  // every tap or click on the page is a poke; they go up in small batches
  addEventListener("pointerdown", () => { state.pending++; paint(); }, { passive: true });
  setInterval(() => {
    if (state.pending) { const n = state.pending; state.pending = 0; state.pokes += n; post("/hit", { kind: "poke", n, sid: SID }).then(apply).catch(() => {}); }
    else if (!document.hidden) fetch(`${API}/stats?sid=${SID}`).then((r) => r.json()).then(apply).catch(() => {});
  }, 8000);
  setInterval(() => { if (!document.hidden && views.size) paint(); }, 1000);
}
export const bumpEntries = () => { state.entries++; paint(); };
