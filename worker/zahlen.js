const FRISCH = 150000;
let merk = null;

export async function online(db, jetzt) {
  const { results } = await db.prepare('select tag, nr, spielen, schauen from live where t > ?1 and spielen + schauen > 0 order by spielen desc').bind(jetzt - FRISCH).all();
  const summe = was => results.reduce((n, r) => n + r[was], 0);
  return { spielen: summe('spielen'), schauen: summe('schauen'), raeume: results };
}

export function raumMelden(db, tag, nr, spielen, schauen, jetzt) {
  return db.prepare('insert or replace into live (tag, nr, spielen, schauen, t) values (?1, ?2, ?3, ?4, ?5)').bind(tag, nr, spielen, schauen, jetzt).run();
}

export function todZaehlen(db, s, jetzt) {
  return db.prepare('insert into werte (wer, n, tode, oben, seit) values (?1, ?2, 1, 0, ?3) on conflict (wer) do update set n = ?2, tode = tode + 1').bind(s.k, s.u, jetzt).run();
}

export async function statistik(db, jetzt) {
  if (merk && jetzt - merk.t < 30000) return merk.was;
  const [ges, hoch, liegt, top] = await db.batch([
    db.prepare('select count(*) as spieler, coalesce(sum(tode), 0) as tode, coalesce(sum(oben), 0) as oben, min(seit) as seit from werte'),
    db.prepare('select n, m from hoehe order by m desc limit 1'),
    db.prepare('select count(*) as c from koerper where t > ?1').bind(jetzt - 7200000),
    db.prepare('select n, tode from werte where tode > 0 order by tode desc limit 10')
  ]);
  const was = { ...ges.results[0], hoch: hoch.results[0] || null, liegt: liegt.results[0].c, top: top.results };
  merk = { t: jetzt, was };
  return was;
}

export async function profil(db, name) {
  const wer = name.toLowerCase();
  const [w, h, b, a] = await db.batch([
    db.prepare('select n, tode, oben, seit from werte where wer = ?1').bind(wer),
    db.prepare('select n, m from hoehe where wer = ?1').bind(wer),
    db.prepare('select tag, n, ms, wenig from best where wer = ?1').bind(wer),
    db.prepare('select count(*) as c from abzeichen where konto = ?1').bind(wer)
  ]);
  const irgendwo = w.results[0] || h.results[0] || b.results[0];
  if (!irgendwo) return null;
  return {
    n: irgendwo.n, tode: 0, oben: 0, seit: null, ...w.results[0],
    hoch: h.results[0]?.m || 0, abzeichen: a.results[0].c,
    best: b.results.map(({ tag, ms, wenig }) => ({ tag, ms, wenig }))
  };
}
