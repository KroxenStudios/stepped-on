import Stapel from '../sim.js';
import Bauplan from '../bauplan.js';
import Lauf from '../lauf.js';
import { kennung } from './geist.js';

const JE_KONTO = 30, ROH_MAX = 300000;

const titel = t => String(t || '').replace(/[^\p{L}\p{N} .,!?'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 28);

export async function pruefung(req) {
  const text = await req.text();
  if (text.length > ROH_MAX) return { gut: false, grund: 'gross' };
  let b;
  try { b = JSON.parse(text); } catch { return { gut: false, grund: 'form' }; }
  const mangel = Bauplan.pruefe(b.bau);
  if (mangel) return { gut: false, grund: mangel };
  return Lauf.nachspiel(Stapel, Bauplan.baue(b.bau, 'entwurf'), b.lauf);
}

export async function veroeffentlichen(env, s, b, jetzt) {
  const name = titel(b.name);
  if (name.length < 3) return { fehler: 'name' };
  if (Bauplan.pruefe(b.bau)) return { fehler: 'bau' };
  const da = await env.DB.prepare('select count(*) as c from werk where wer = ?1').bind(s.k).first();
  if (da.c >= JE_KONTO) return { fehler: 'voll' };
  const richter = env.RAUM.get(env.RAUM.idFromName('richter#' + (s.k.charCodeAt(0) % 3)));
  const urteil = await (await richter.fetch('https://richter/pruefen', { method: 'POST', body: JSON.stringify({ bau: b.bau, lauf: b.lauf }) })).json();
  if (!urteil.gut) return { fehler: 'nicht_belegt', grund: urteil.grund };
  const id = 'u-' + kennung();
  await env.DB.prepare('insert into werk (id, wer, n, name, bau, t) values (?1, ?2, ?3, ?4, ?5, ?6)')
    .bind(id, s.k, s.u, name, JSON.stringify(b.bau), jetzt).run();
  return { id };
}

export async function liste(db, art, wer) {
  const felder = 'id, n, name, spiele, kronen, t';
  const frage = art === 'meine' ? db.prepare(`select ${felder} from werk where wer = ?1 order by t desc limit 40`).bind(wer || '')
    : db.prepare(`select ${felder} from werk order by ${art === 'beliebt' ? 'spiele desc, t' : 't'} desc limit 40`);
  return (await frage.all()).results;
}

export async function holen(db, id) {
  const w = await db.prepare('select id, n, name, bau, spiele, kronen from werk where id = ?1').bind(id).first();
  return w ? { ...w, bau: JSON.parse(w.bau) } : null;
}

export async function gespielt(db, s, id, oben) {
  const w = await db.prepare('select wer from werk where id = ?1').bind(id).first();
  if (!w || w.wer === s.k) return false;
  const erst = await db.prepare('insert or ignore into werk_gast (werk, wer) values (?1, ?2)').bind(id, s.k).run();
  if (erst.meta.changes) await db.prepare('update werk set spiele = spiele + 1 where id = ?1').bind(id).run();
  if (oben) {
    const krone = await db.prepare('update werk_gast set oben = 1 where werk = ?1 and wer = ?2 and oben = 0').bind(id, s.k).run();
    if (krone.meta.changes) await db.prepare('update werk set kronen = kronen + 1 where id = ?1').bind(id).run();
  }
  return true;
}

export async function entfernen(db, wer, id) {
  const weg = await db.prepare('delete from werk where id = ?1 and wer = ?2').bind(id, wer).run();
  if (weg.meta.changes) await db.prepare('delete from werk_gast where werk = ?1').bind(id).run();
  return !!weg.meta.changes;
}
