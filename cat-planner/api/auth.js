// POST /api/auth?a=signup|login  { email, pw }  ->  { token, email }
const c = require('crypto');
const { q, sign, ok } = require('./_lib');
const hash = (p, s) => new Promise((y, n) => c.scrypt(p, s, 32, (e, k) => (e ? n(e) : y(k.toString('hex')))));

module.exports = async (req, res) => {
  if (req.method !== 'POST') return ok(res, { error: 'POST only' }, 405);
  const a = req.query.a, b = req.body || {};
  const email = String(b.email || '').trim().toLowerCase(), pw = String(b.pw || '');
  if (!/^\S+@\S+\.\S+$/.test(email) || pw.length < 8) return ok(res, { error: 'Use a valid email and a password of 8+ characters' }, 400);
  try {
    let u = (await q('select * from users where email=$1', [email]))[0];
    if (a === 'signup') {
      if (u) return ok(res, { error: 'Account exists. Log in instead' }, 409);
      const salt = c.randomBytes(16).toString('hex');
      u = (await q('insert into users(email,salt,hash) values($1,$2,$3) returning id::int', [email, salt, await hash(pw, salt)]))[0];
    } else {
      if (u && u.locked_until && new Date(u.locked_until) > new Date()) return ok(res, { error: 'Too many attempts. Try again in 15 minutes' }, 429);
      if (!u || !c.timingSafeEqual(Buffer.from(await hash(pw, u.salt)), Buffer.from(u.hash))) {
        if (u) await q("update users set fails=fails+1, locked_until=case when fails+1>=10 then now()+interval '15 minutes' else locked_until end where id=$1", [u.id]);
        return ok(res, { error: 'Wrong email or password' }, 401);
      }
      await q('update users set fails=0, locked_until=null where id=$1', [u.id]);
    }
    ok(res, { token: sign(Number(u.id)), email });
  } catch (e) { ok(res, { error: 'Server error' }, 500); }
};
