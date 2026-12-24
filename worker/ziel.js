const WOCHE0 = Date.UTC(2026, 11, 7), TAG = 86400000;
let gelesen = { t: 0, was: {} };

async function einstellungen(env, jetzt) {
  if (jetzt - gelesen.t > 60000) {
    const { results } = await env.DB.prepare('select name, wert from einstellung').all();
    gelesen = { t: jetzt, was: Object.fromEntries(results.map(z => [z.name, +z.wert])) };
  }
  const was = gelesen.was;
  return { tage: Math.max(1, was.ziel_tage || +env.ZIEL_TAGE || 7), ziel: Math.max(1, was.ziel_anzahl || +env.ZIEL_ANZAHL || 250) };
}

async function zeitraum(env, jetzt) {
  const { tage, ziel } = await einstellungen(env, jetzt), laenge = tage * TAG, lauf = Math.floor((jetzt - WOCHE0) / laenge);
  const start = WOCHE0 + lauf * laenge;
  return { nr: tage === 7 ? lauf : tage * 100000 + lauf, start, ende: start + laenge, ziel };
}

export async function zielStand(env, konto, jetzt) {
  const z = await zeitraum(env, jetzt), db = env.DB, wer = konto || '';
  const [n, platz, gold, orden] = (await db.batch([
    db.prepare('select count(*) as c from ziel where periode = ?1').bind(z.nr),
    db.prepare(`select count(*) as c from ziel a join ziel ich on ich.periode = a.periode and ich.konto = ?2
      where a.periode = ?1 and (a.t < ich.t or (a.t = ich.t and a.konto <= ich.konto))`).bind(z.nr, wer),
    db.prepare('select coalesce(max(t), 0) as c from erreicht'),
    db.prepare('select count(*) as c from abzeichen where konto = ?1').bind(wer)
  ])).map(r => r.results[0].c);
  return { anzahl: n, ziel: z.ziel, start: z.start, ende: z.ende, platz, goldBis: gold && gold + TAG, abzeichen: orden };
}

export async function punktGeben(env, konto, jetzt) {
  const z = await zeitraum(env, jetzt), db = env.DB;
  const neu = await db.prepare('insert or ignore into ziel (periode, konto, t) values (?1, ?2, ?3)').bind(z.nr, konto, jetzt).run();
  if (!neu.meta.changes) return;
  const { c } = await db.prepare('select count(*) as c from ziel where periode = ?1').bind(z.nr).first();
  if (c < z.ziel) return;
  await db.batch([
    db.prepare('insert or ignore into erreicht (periode, t) values (?1, ?2)').bind(z.nr, jetzt),
    db.prepare('insert or ignore into abzeichen (konto, periode) select konto, periode from ziel where periode = ?1').bind(z.nr)
  ]);
}
