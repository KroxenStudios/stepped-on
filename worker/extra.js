import * as Ruhm from './ruhm.js';
import * as Geist from './geist.js';
import * as Werk from './werk.js';

const WERKID = /^u-[a-z0-9]{8}$/;

export async function extra(req, url, env, { antwort, sitzungLesen, TAGFORM }) {
  const pfad = url.pathname, db = env.DB, jetzt = Date.now(), frage = n => url.searchParams.get(n) || '';

  if (req.method === 'GET') {
    if (pfad === '/geist') {
      const g = await Geist.holen(db, frage('id'));
      return g ? antwort(g) : antwort({ fehler: 'weg' }, 404);
    }
    if (pfad === '/werk') {
      const w = await Werk.holen(db, frage('id'));
      return w ? antwort(w) : antwort({ fehler: 'weg' }, 404);
    }
    if (pfad === '/werke') {
      const s = frage('art') === 'meine' ? await sitzungLesen(env, req) : null;
      return antwort({ werke: await Werk.liste(db, frage('art'), s && s.k) });
    }
    if (pfad === '/ruhm') {
      const s = await sitzungLesen(env, req);
      return s ? antwort(await Ruhm.stand(db, s.k, frage('gelesen') === '1', jetzt)) : antwort({ fehler: 'nicht_angemeldet' }, 401);
    }
    return null;
  }

  const wege = ['/getreten', '/gekroent', '/dabei', '/zier', '/geist', '/duell', '/werk', '/werk/gespielt', '/werk/weg'];
  if (req.method !== 'POST' || !wege.includes(pfad)) return null;
  const s = await sitzungLesen(env, req);
  if (!s) return antwort({ fehler: 'nicht_angemeldet' }, 401);
  const roh = await req.text();
  if (roh.length > 300000) return antwort({ fehler: 'gross' }, 413);
  let b;
  try { b = JSON.parse(roh); } catch { return antwort({ fehler: 'json' }, 400); }
  if (!b) return antwort({ fehler: 'werte' }, 400);
  const tagGut = TAGFORM.test(b.tag || '');

  if (pfad === '/getreten') {
    if (!tagGut || !Number.isFinite(b.t) || !Number.isFinite(b.x)) return antwort({ fehler: 'werte' }, 400);
    return antwort({ ok: await Ruhm.getreten(db, s, b, jetzt) });
  }
  if (pfad === '/gekroent') {
    if (!tagGut) return antwort({ fehler: 'werte' }, 400);
    await Ruhm.gekroent(db, s.k, b.tag, jetzt);
    return antwort({ ok: true });
  }
  if (pfad === '/dabei') return antwort({ ok: await Ruhm.dabeiGewesen(db, s.k, b.slot, jetzt) });
  if (pfad === '/zier') return await Ruhm.anziehen(db, s.k, String(b.zier), b.spruch | 0) ? antwort({ ok: true }) : antwort({ fehler: 'gesperrt' }, 403);
  if (pfad === '/geist') {
    const id = tagGut && await Geist.ablegen(db, s, b, jetzt);
    return id ? antwort({ id }) : antwort({ fehler: 'werte' }, 400);
  }
  if (pfad === '/duell') {
    const e = await Geist.ergebnis(db, s, b, jetzt);
    return e ? antwort(e) : antwort({ fehler: 'werte' }, 400);
  }
  if (pfad === '/werk') {
    const e = await Werk.veroeffentlichen(env, s, b, jetzt);
    return antwort(e, e.fehler ? 409 : 200);
  }
  if (!WERKID.test(b.id || '')) return antwort({ fehler: 'werte' }, 400);
  if (pfad === '/werk/gespielt') return antwort({ ok: await Werk.gespielt(db, s, b.id, !!b.oben) });
  return antwort({ ok: await Werk.entfernen(db, s.k, b.id) });
}
