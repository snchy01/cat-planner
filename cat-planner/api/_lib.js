// Shared helpers: Postgres connection, schema, signed session tokens.
const { Pool } = require('pg');
const c = require('crypto');

const URL = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
const KEY = process.env.AUTH_SECRET || c.createHash('sha256').update('cat-arena:' + URL).digest('hex');

// One row per thing you did: a session, a mock, a missed question, a note.
// Rows are never overwritten, so your full history stays queryable for years.
const SCHEMA = `
create table if not exists users(
  id bigserial primary key, email text unique not null, salt text not null, hash text not null,
  fails int not null default 0, locked_until timestamptz, created_at timestamptz not null default now());
create table if not exists records(
  id bigserial primary key, user_id bigint not null references users(id) on delete cascade,
  kind text not null, day date not null, data jsonb not null default '{}', created_at timestamptz not null default now());
create index if not exists records_user_kind_day on records(user_id, kind, day);`;

let pool, ready;
async function q(text, params) {
  pool = pool || new Pool({ connectionString: URL, max: 1, ssl: /localhost|127\.0\.0\.1/.test(URL) ? false : { rejectUnauthorized: false } });
  ready = ready || pool.query(SCHEMA).catch(e => { ready = null; throw e; });
  await ready;
  return (await pool.query(text, params)).rows;
}

const mac = s => c.createHmac('sha256', KEY).update(s).digest('base64url');
// Token = payload.signature, valid 30 days. No session table needed.
const sign = u => { const p = Buffer.from(JSON.stringify({ u, e: Date.now() + 2592e6 })).toString('base64url'); return p + '.' + mac(p); };
const who = req => {
  const [p, s] = String(req.headers.authorization || '').slice(7).split('.');
  if (!p || !s) return 0;
  try {
    if (!c.timingSafeEqual(Buffer.from(mac(p)), Buffer.from(s))) return 0;
    const d = JSON.parse(Buffer.from(p, 'base64url'));
    return d.e > Date.now() ? d.u : 0;
  } catch (e) { return 0; }
};
const ok = (res, j, code = 200) => res.status(code).json(j);

module.exports = { q, sign, who, ok };
