// /api/rec  GET (all records, or ?a=export), POST add, PATCH merge into data, DELETE ?id=
const { q, who, ok } = require('./_lib');
const KINDS = ['session', 'mock', 'error', 'note', 'state'];

module.exports = async (req, res) => {
  const u = who(req);
  if (!u) return ok(res, { error: 'Please log in again' }, 401);
  const b = req.body && typeof req.body === 'object' ? req.body : {}, m = req.method;
  try {
    if (m === 'GET') {
      const rows = await q('select id::int, kind, day::text as day, data from records where user_id=$1 order by day, id limit 100000', [u]);
      return ok(res, req.query.a === 'export' ? { exported: new Date().toISOString(), rows } : { rows });
    }
    if (m === 'POST') {
      const day = /^\d{4}-\d{2}-\d{2}$/.test(b.day) ? b.day : null;
      if (!KINDS.includes(b.kind) || !day || JSON.stringify(b.data || {}).length > 20000) return ok(res, { error: 'Bad record' }, 400);
      if (b.up) await q('delete from records where user_id=$1 and kind=$2 and day=$3', [u, b.kind, day]);
      const r = await q('insert into records(user_id,kind,day,data) values($1,$2,$3,$4) returning id::int', [u, b.kind, day, b.data || {}]);
      return ok(res, { id: r[0].id });
    }
    if (m === 'PATCH') {
      await q('update records set data = data || $3::jsonb where id=$1 and user_id=$2', [+b.id, u, JSON.stringify(b.data || {})]);
      return ok(res, { ok: true });
    }
    if (m === 'DELETE') {
      await q('delete from records where id=$1 and user_id=$2', [+req.query.id, u]);
      return ok(res, { ok: true });
    }
    ok(res, { error: 'Method not allowed' }, 405);
  } catch (e) { ok(res, { error: 'Server error' }, 500); }
};
