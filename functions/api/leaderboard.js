// Global "richest players" leaderboard for Lady Elaine's 7s (Cloudflare Pages Function + D1, binding DB).
// GET  /api/leaderboard?id=<player id>  -> { top: [{name, credits, level, played}], me: {rank, credits, played} | null }
// POST /api/leaderboard {id, name, credits, level, played} -> same shape, after saving. played is total play time in ms.
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const ID_RE = /^[a-z0-9-]{8,64}$/;
const cleanName = n => String(n || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

async function board(db, id) {
  const top = (await db.prepare('SELECT name, credits, level, played, id FROM players ORDER BY credits DESC, updated ASC LIMIT 10').all()).results || [];
  let me = null;
  if (id && ID_RE.test(id)) {
    const row = await db.prepare('SELECT credits, played FROM players WHERE id = ?').bind(id).first();
    if (row) {
      const r = await db.prepare('SELECT COUNT(*) AS n FROM players WHERE credits > ?').bind(row.credits).first();
      me = { rank: (r ? r.n : 0) + 1, credits: row.credits, played: row.played };
    }
  }
  return { top: top.map(p => ({ name: p.name, credits: p.credits, level: p.level, played: p.played || 0, me: p.id === id })), me };
}

export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get('id');
  return json(await board(env.DB, id));
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  const id = String(b.id || ''), name = cleanName(b.name), credits = Math.floor(Number(b.credits)), level = Math.floor(Number(b.level)) || 1;
  const played = Math.min(1e11, Math.max(0, Math.floor(Number(b.played)) || 0)); // older games don't send it
  if (!ID_RE.test(id) || !name || !Number.isFinite(credits) || credits < 0 || credits > 1e12 || level < 1 || level > 10000) return json({ error: 'bad player' }, 400);
  // Play time only ever grows: an older copy of the game can't wind it back.
  await env.DB.prepare('INSERT INTO players (id, name, credits, level, updated, played) VALUES (?1, ?2, ?3, ?4, ?5, ?6) ON CONFLICT(id) DO UPDATE SET name = ?2, credits = ?3, level = ?4, updated = ?5, played = MAX(players.played, ?6)')
    .bind(id, name, credits, level, Date.now(), played).run();
  return json(await board(env.DB, id));
}
