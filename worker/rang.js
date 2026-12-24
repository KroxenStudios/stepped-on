import { kroneBelegt, belegteMeter } from './beweis.js';

export const DAUERTUERME = ['keks', 'uhrwerk', 'nadel', 'mond', 'endlos'];

const KUERZESTENS = 8000;

export async function laufStart(db, konto, tag, jetzt) {
  await db.batch([
    db.prepare('insert or replace into lauf (wer, tag, start, fails) values (?1, ?2, ?3, 0)').bind(konto, tag, jetzt),
    db.prepare('insert or replace into beweis (wer, tag, y, t, stuerze) values (?1, ?2, 0, ?3, 0)').bind(konto, tag, jetzt)
  ]);
}

export async function laufFail(db, konto, tag) {
  if (DAUERTUERME.includes(tag)) await db.prepare('update lauf set fails = fails + 1 where wer = ?1 and tag = ?2').bind(konto, tag).run();
}

export async function laufOben(db, s, tag, jetzt) {
  const lauf = await db.prepare(`select l.start, max(l.fails, coalesce(b.stuerze, 0)) as fails, coalesce(b.y, 0) as y
    from lauf l left join beweis b on b.wer = l.wer and b.tag = l.tag where l.wer = ?1 and l.tag = ?2`).bind(s.k, tag).first();
  if (!lauf || jetzt - lauf.start < KUERZESTENS) return { fehler: 'kein_lauf' };
  if (!kroneBelegt(tag, lauf.y)) return { fehler: 'unbelegt' };
  const weg = await db.prepare('delete from lauf where wer = ?1 and tag = ?2 and start = ?3').bind(s.k, tag, lauf.start).run();
  if (!weg.meta.changes) return { fehler: 'kein_lauf' };
  const ms = jetzt - lauf.start;
  await db.batch([
    db.prepare(`insert into best (tag, wer, n, ms, wenig, wenig_ms) values (?1, ?2, ?3, ?4, ?5, ?4)
      on conflict (tag, wer) do update set n = ?3, ms = min(ms, ?4),
      wenig_ms = case when ?5 < wenig or (?5 = wenig and ?4 < wenig_ms) then ?4 else wenig_ms end,
      wenig = min(wenig, ?5)`).bind(tag, s.k, s.u, ms, lauf.fails),
    db.prepare('insert into werte (wer, n, tode, oben, seit) values (?1, ?2, 0, 1, ?3) on conflict (wer) do update set n = ?2, oben = oben + 1').bind(s.k, s.u, jetzt)
  ]);
  return { ms, fails: lauf.fails };
}

export async function hoeheMerken(db, s, gemeldet) {
  const b = await db.prepare("select y from beweis where wer = ?1 and tag = 'endlos'").bind(s.k).first();
  const m = b ? belegteMeter(gemeldet, b.y) : 0;
  if (m > 0) await db.prepare('insert into hoehe (wer, n, m) values (?1, ?2, ?3) on conflict (wer) do update set n = ?2, m = max(m, ?3)').bind(s.k, s.u, m).run();
  return m;
}

export async function ranglisten(db, tag) {
  if (tag === 'endlos') return { hoch: (await db.prepare('select n, m from hoehe order by m desc limit 50').all()).results };
  const [schnell, sauber] = await db.batch([
    db.prepare('select n, ms from best where tag = ?1 order by ms limit 50').bind(tag),
    db.prepare('select n, wenig as fails, wenig_ms as ms from best where tag = ?1 order by wenig, wenig_ms limit 50').bind(tag)
  ]);
  return { schnell: schnell.results, sauber: sauber.results };
}
