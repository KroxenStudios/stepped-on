import Zier from '../zier.js';
import Ereignis from '../ereignis.js';

const JE_PAAR_UND_TAG = 5, DABEI_WERT = 2;

const gutschrift = (db, wer, plus) => db.prepare('insert into ruhm (wer, punkte) values (?1, ?2) on conflict (wer) do update set punkte = punkte + ?2').bind(wer, plus);

export async function getreten(db, s, { tag, t, x }, jetzt) {
  const k = await db.prepare('select id, wer from koerper where tag = ?1 and t = ?2 and abs(x - ?3) < 0.6').bind(tag, t, x).first();
  if (!k || k.wer === s.k) return false;
  const oft = await db.prepare('select count(*) as c from tritt where auf = ?1 and wer = ?2 and t > ?3').bind(s.k, k.wer, jetzt - 86400000).first();
  if (oft.c >= JE_PAAR_UND_TAG) return false;
  const neu = await db.prepare('insert or ignore into tritt (wer, auf, koerper, tag, t) values (?1, ?2, ?3, ?4, ?5)').bind(k.wer, s.k, k.id, tag, jetzt).run();
  if (!neu.meta.changes) return false;
  await gutschrift(db, k.wer, 1).run();
  return true;
}

export function gekroent(db, wer, tag, jetzt) {
  return db.prepare('update tritt set krone = 1, t = ?3 where auf = ?1 and tag = ?2 and krone = 0 and t > ?4').bind(wer, tag, jetzt, jetzt - 86400000).run();
}

export async function dabeiGewesen(db, wer, slot, jetzt) {
  const l = Ereignis.lage(jetzt);
  const ende = slot * Ereignis.TAKT + Ereignis.DAUER;
  if (!Number.isInteger(slot) || slot > l.slot || jetzt < ende - 20000 || jetzt > ende + 120000) return false;
  const neu = await db.prepare('insert or ignore into dabei (wer, slot) values (?1, ?2)').bind(wer, slot).run();
  if (neu.meta.changes) await gutschrift(db, wer, DABEI_WERT).run();
  return !!neu.meta.changes;
}

export async function stand(db, wer, gelesen, jetzt) {
  const ich = await db.prepare('select punkte, gesehen, zier, spruch from ruhm where wer = ?1').bind(wer).first() || { punkte: 0, gesehen: 0, zier: '', spruch: 0 };
  const [neu, heute, duelle] = await db.batch([
    db.prepare('select count(*) as tritte, count(distinct auf) as leute, count(distinct case when krone = 1 then auf end) as kronen from tritt where wer = ?1 and t > ?2').bind(wer, ich.gesehen),
    db.prepare('select count(distinct auf) as leute, count(distinct case when krone = 1 then auf end) as kronen from tritt where wer = ?1 and t > ?2').bind(wer, jetzt - 86400000),
    db.prepare('select d.n, d.ms, d.m, d.besser, g.tag from duell d join geist g on g.id = d.geist where g.wer = ?1 and d.t > ?2 order by d.t desc limit 8').bind(wer, ich.gesehen)
  ]);
  if (gelesen) await db.prepare('insert into ruhm (wer, gesehen) values (?1, ?2) on conflict (wer) do update set gesehen = ?2').bind(wer, jetzt).run();
  return { punkte: ich.punkte, zier: ich.zier, spruch: ich.spruch, neu: neu.results[0], heute: heute.results[0], duelle: duelle.results };
}

export async function anziehen(db, wer, zier, spruch) {
  const ich = await db.prepare('select punkte from ruhm where wer = ?1').bind(wer).first();
  if (!Zier.darf(ich ? ich.punkte : 0, zier, spruch)) return false;
  await db.prepare('insert into ruhm (wer, zier, spruch) values (?1, ?2, ?3) on conflict (wer) do update set zier = ?2, spruch = ?3').bind(wer, zier, spruch).run();
  return true;
}
