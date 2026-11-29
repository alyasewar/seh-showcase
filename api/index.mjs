// The poster-day wall: visitors' drawings, votes, and a few live counters.
// One Neon Function next to its own Postgres. No personal data: a visitor is a random id from
// their browser, and the IP is only kept as a salted hash for rate limiting.
import { createHash } from "node:crypto";

// Neon's HTTP SQL endpoint, called directly, so no driver is bundled
const DB = new URL(process.env.DATABASE_URL ?? "postgres://x@localhost/x");
async function sql(strings, ...params) {
  const query = strings.reduce((q, s, i) => q + s + (i < params.length ? `$${i + 1}` : ""), "");
  const r = await fetch(`https://${DB.hostname}/sql`, { method: "POST", headers: { "Neon-Connection-String": process.env.DATABASE_URL, "content-type": "application/json" }, body: JSON.stringify({ query, params: params.map((p) => (p === undefined ? null : p)) }) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.message ?? `sql ${r.status}`);
  return j.rows;
}
const ALLOW = ["https://alyasewar.github.io", "http://localhost:5181", "http://localhost:4199", "http://localhost:4173"];
const MAX_POINTS = 6000, MAX_STROKES = 300;

const cors = (req) => {
  const o = req.headers.get("origin") ?? "";
  return { "access-control-allow-origin": ALLOW.includes(o) ? o : ALLOW[0], "access-control-allow-methods": "GET,POST,OPTIONS", "access-control-allow-headers": "content-type", vary: "origin" };
};
const json = (req, body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...cors(req) } });
const ipHash = (req) => createHash("sha256").update((process.env.SALT ?? "seh") + (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()).digest("hex").slice(0, 32);
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, n);

async function stats(sid) {
  if (sid) await sql`insert into presence (sid, seen) values (${sid}, now()) on conflict (sid) do update set seen = now()`;
  const [c] = await sql`select (select n from counters where key = 'visits') as visits, (select n from counters where key = 'pokes') as pokes,
    (select count(*) from entries where not hidden) as entries, (select count(*) from presence where seen > now() - interval '40 seconds') as here`;
  return { visits: Number(c.visits), pokes: Number(c.pokes), entries: Number(c.entries), here: Math.max(1, Number(c.here)) };
}

function validDrawing(d) {
  if (!d || typeof d !== "object" || !Array.isArray(d.s) || d.s.length < 1 || d.s.length > MAX_STROKES) return false;
  let pts = 0;
  for (const s of d.s) {
    if (!s || !Array.isArray(s.p) || s.p.length % 3 !== 0 || !s.p.every((v) => Number.isInteger(v) && v >= 0 && v <= 4000)) return false;
    if (!/^#[0-9a-f]{6}$/i.test(s.c ?? "") || !["chisel", "bullet", "fine"].includes(s.t)) return false;
    pts += s.p.length / 3;
  }
  return pts <= MAX_POINTS;
}

const handler = {
  async fetch(req) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url), path = url.pathname.replace(/\/+$/, "") || "/";
    try {
      // a visit or a poke: counts only
      if (path === "/hit" && req.method === "POST") {
        const b = await req.json().catch(() => ({}));
        const key = b.kind === "poke" ? "pokes" : "visits", by = key === "pokes" ? Math.min(50, Math.max(1, b.n | 0)) : 1;
        const [r] = await sql`update counters set n = n + ${by} where key = ${key} returning n`;
        return json(req, { ...(await stats(clean(b.sid, 40))), you: key === "visits" ? Number(r.n) : undefined });
      }
      if (path === "/stats") return json(req, await stats(clean(url.searchParams.get("sid"), 40)));

      // the wall
      if (path === "/entries" && req.method === "GET") {
        const top = url.searchParams.get("sort") !== "new";
        const rows = top
          ? await sql`select id, created_at, name, thought, drawing, votes from entries where not hidden order by votes desc, created_at desc limit 60`
          : await sql`select id, created_at, name, thought, drawing, votes from entries where not hidden order by created_at desc limit 60`;
        return json(req, rows);
      }
      if (path === "/entries" && req.method === "POST") {
        const b = await req.json().catch(() => null), ip = ipHash(req);
        const name = clean(b?.name, 24), thought = clean(b?.thought, 140);
        if (!name) return json(req, { error: "Add your name or a nickname." }, 400);
        if (!validDrawing(b?.drawing)) return json(req, { error: "Draw something first (or it's too big)." }, 400);
        const [rl] = await sql`select count(*) as n from posts_rate where ip_hash = ${ip} and at > now() - interval '10 minutes'`;
        if (Number(rl.n) >= 3) return json(req, { error: "Three entries every ten minutes. Try again soon." }, 429);
        await sql`insert into posts_rate (ip_hash) values (${ip})`;
        const [row] = await sql`insert into entries (name, thought, drawing, ip_hash) values (${name}, ${thought}, ${JSON.stringify(b.drawing)}::jsonb, ${ip}) returning id, created_at, name, thought, drawing, votes`;
        return json(req, row, 201);
      }
      if (path === "/vote" && req.method === "POST") {
        const b = await req.json().catch(() => ({})), id = b.id | 0, voter = clean(b.voter, 40) + ":" + ipHash(req).slice(0, 8);
        if (!id || voter.length < 10) return json(req, { error: "bad vote" }, 400);
        const ins = await sql`insert into votes (entry_id, voter) values (${id}, ${voter}) on conflict do nothing returning entry_id`;
        if (ins.length) await sql`update entries set votes = votes + 1 where id = ${id}`;
        const [e] = await sql`select votes from entries where id = ${id}`;
        return json(req, { id, votes: Number(e?.votes ?? 0), counted: ins.length > 0 });
      }
      // moderation: Alya hides an entry with her key
      if (path === "/hide" && req.method === "POST") {
        const b = await req.json().catch(() => ({}));
        if (!process.env.MOD_KEY || b.key !== process.env.MOD_KEY) return json(req, { error: "no" }, 403);
        await sql`update entries set hidden = ${b.show ? false : true} where id = ${b.id | 0}`;
        return json(req, { ok: true });
      }
      return json(req, { error: "not found" }, 404);
    } catch (e) {
      console.error(e);
      return json(req, { error: "Something went wrong on our side." }, 500);
    }
  },
};
export default handler;
