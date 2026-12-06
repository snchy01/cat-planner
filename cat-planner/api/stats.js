// GET /api/stats?days=400 : the heavy lifting happens in SQL, so it stays fast with years of data.
const { q, who, ok } = require('./_lib');

module.exports = async (req, res) => {
  const u = who(req);
  if (!u) return ok(res, { error: 'Please log in again' }, 401);
  const days = Math.min(1100, +req.query.days || 365);
  const W = "kind='session' and user_id=$1", M = "(data->>'m')::int";
  try {
    const [tot, daily, sec, top, hrs, mon, isl] = await Promise.all([
      q(`select coalesce(sum(${M}),0)::int minutes, count(*)::int sessions, count(distinct day)::int days, min(day)::text first from records where ${W}`, [u]),
      q(`select day::text as day, sum(${M})::int m from records where ${W} and day >= current_date - $2::int group by day order by day`, [u, days]),
      q(`select data->>'k' k, sum(${M})::int m from records where ${W} group by 1 order by 2 desc`, [u]),
      q(`select data->>'t' t, sum(${M})::int m, count(*)::int n, max(day)::text last from records where ${W} and coalesce(data->>'t','')<>'' group by 1 order by 2 desc limit 40`, [u]),
      q(`select (data->>'h')::int h, sum(${M})::int m from records where ${W} group by 1 order by 1`, [u]),
      q(`select to_char(day,'YYYY-MM') mo, sum(${M})::int m from records where ${W} group by 1 order by 1`, [u]),
      // gaps-and-islands: each run of consecutive study days becomes one streak
      q(`with d as (select distinct day from records where ${W}),
              g as (select day, day - (row_number() over (order by day))::int grp from d)
         select min(day)::text s, max(day)::text e, count(*)::int n from g group by grp order by e desc limit 400`, [u]),
    ]);
    ok(res, { tot: tot[0], daily, sec, top, hrs, mon, isl });
  } catch (e) { ok(res, { error: 'Server error' }, 500); }
};
