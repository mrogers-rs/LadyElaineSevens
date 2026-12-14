// Restore a player on a new device with a one-time code (Cloudflare Pages Function + D1, binding DB).
// A code is made by hand in the restore_codes table (code, player_id, created), lasts 7 days and works once.
// POST /api/restore {code} -> {id, name, credits, level, played} | {error}
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const WEEK = 7 * 864e5;

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch (e) { return json({ error: 'bad json' }, 400); }
  const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 6 || code.length > 12) return json({ error: 'That code is not right.' }, 400);
  const row = await env.DB.prepare('SELECT player_id, created, used FROM restore_codes WHERE code = ?').bind(code).first();
  if (!row || row.used || Date.now() - row.created > WEEK) return json({ error: 'That code is not right, or it was already used.' }, 404);
  const p = await env.DB.prepare('SELECT id, name, credits, level, played FROM players WHERE id = ?').bind(row.player_id).first();
  if (!p) return json({ error: 'That player is no longer on the board.' }, 404);
  await env.DB.prepare('UPDATE restore_codes SET used = ? WHERE code = ?').bind(Date.now(), code).run();
  return json({ id: p.id, name: p.name, credits: p.credits, level: p.level, played: p.played || 0 });
}
