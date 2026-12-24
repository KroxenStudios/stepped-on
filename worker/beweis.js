import Stapel from '../sim.js';
import Wahrzeichen from '../wahrzeichen.js';

const STEIGT = 220, POLSTER = 1000, FUNKLOCH = 2500, STUFE = 100, KRONENNAH = 320, STUR = 50;
const plaene = { endlos: { kopf: Infinity, fahnen: [], kanonen: [] } };

function plan(tag) {
  if (!plaene[tag]) {
    const { kopf, fahnen, dinge } = Stapel.baueTurm(tag);
    plaene[tag] = { kopf, fahnen, kanonen: dinge.filter(d => d.art === 'kanone') };
  }
  return plaene[tag];
}

export const frischerBeweis = jetzt => ({ m: 0, w: 0, r: 500, t: jetzt, aus: 0 });

export async function beweisLaden(db, wer, tag, jetzt) {
  const da = await db.prepare('select y, t from beweis where wer = ?1 and tag = ?2').bind(wer, tag).first();
  let y = da ? da.y : 0;
  if (!da && tag === 'endlos') {
    const alt = await db.prepare('select m from hoehe where wer = ?1').bind(wer).first();
    if (alt) y = Wahrzeichen.ort(alt.m);
  }
  const pause = da ? (jetzt - da.t) / 1000 : Infinity;
  return { m: y, w: y, r: Math.min(FUNKLOCH, 500 + STEIGT * pause), t: jetzt, aus: 0 };
}

function abgeschossen(b, tag, p, jetzt) {
  if (jetzt < (b.k || 0)) return 0;
  const rohr = plan(tag).kanonen.find(d => Math.abs(d.x - p.x) < 1 && Math.abs(d.y - p.y) < 1);
  if (!rohr) return 0;
  b.k = jetzt + 5000;
  return rohr.ziel.y1 - rohr.y + 80;
}

function gestuerzt(vorher, tag, p) {
  if (p.d) return !vorher?.[2];
  if (!vorher || vorher[2] || Math.hypot(p.x - vorher[0], p.y - vorher[1]) < 150) return false;
  return plan(tag).fahnen.some(q => Math.abs(q.x - p.x) < 1 && p.y - q.y > 7 && p.y - q.y < 11);
}

export function nachweis(b, tag, p, jetzt) {
  b.r = Math.min(Math.max(POLSTER, b.r), b.r + STEIGT * (jetzt - b.t) / 1000) + abgeschossen(b, tag, p, jetzt);
  b.t = jetzt;
  const sturz = gestuerzt(b.l, tag, p), mehr = p.y - b.m;
  b.l = [p.x, p.y, p.d];
  if (mehr > b.r) b.aus++;
  else {
    b.aus = 0;
    if (mehr > 0) { b.r -= mehr; b.m = p.y; }
  }
  const stand = b.m - b.w >= (p.d ? 1 : STUFE);
  if (stand) b.w = b.m;
  return { sturz, stand, verloren: b.aus === STUR };
}

export function standSchreiben(db, wer, tag, y, jetzt) {
  return db.prepare(`insert into beweis (wer, tag, y, t, stuerze) values (?1, ?2, ?3, ?4, 0)
    on conflict (wer, tag) do update set y = max(y, ?3), t = ?4`).bind(wer, tag, y, jetzt).run();
}

export function sturzSchreiben(db, wer, tag, jetzt) {
  return db.prepare(`insert into beweis (wer, tag, y, t, stuerze) values (?1, ?2, 0, ?3, 1)
    on conflict (wer, tag) do update set stuerze = stuerze + 1`).bind(wer, tag, jetzt).run();
}

export const kroneBelegt = (tag, y) => y >= plan(tag).kopf - KRONENNAH;

export function belegteMeter(m, y) {
  return Wahrzeichen.ort(m) <= y + STUFE + 20 ? m : Math.floor(Wahrzeichen.meter(y));
}
