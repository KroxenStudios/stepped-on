const SPUR_MAX = 180000, JE_KONTO = 20;
const ZEICHEN = 'abcdefghijkmnpqrstuvwxyz23456789';

export const kennung = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => ZEICHEN[b & 31]).join('');

const nat = (v, bis) => Number.isInteger(v) && v >= 0 && v <= bis;

function spurHeil(roh) {
  if (typeof roh !== 'string' || roh.length > SPUR_MAX) return false;
  try {
    const l = JSON.parse(roh);
    return Array.isArray(l) && l.length >= 4 && l.length % 2 === 0 && l.every(Number.isInteger);
  } catch { return false; }
}

export async function ablegen(db, s, b, jetzt) {
  if (!nat(b.ms, 36e5) || !nat(b.m, 1e6) || !nat(b.h, 359) || !Number.isFinite(b.uhr) || !spurHeil(b.spur)) return null;
  const id = kennung();
  await db.batch([
    db.prepare('insert into geist (id, tag, wer, n, h, ms, m, oben, uhr, spur, t) values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)')
      .bind(id, b.tag, s.k, s.u, b.h, b.ms, b.m, b.oben ? 1 : 0, Math.round(b.uhr), b.spur, jetzt),
    db.prepare('delete from geist where wer = ?1 and id not in (select id from geist where wer = ?1 order by t desc limit ?2)').bind(s.k, JE_KONTO)
  ]);
  return id;
}

export async function holen(db, id) {
  const g = await db.prepare('select id, tag, n, h, ms, m, oben, uhr, spur from geist where id = ?1').bind(id).first();
  if (!g) return null;
  const d = await db.prepare('select n, ms, m, besser from duell where geist = ?1 order by besser desc, m desc, ms limit 10').bind(id).all();
  return { ...g, duelle: d.results };
}

export async function ergebnis(db, s, b, jetzt) {
  if (!nat(b.ms, 36e5) || !nat(b.m, 1e6)) return null;
  const g = await db.prepare('select wer, ms, m, oben from geist where id = ?1').bind(String(b.id)).first();
  if (!g || g.wer === s.k) return null;
  const oben = !!b.oben;
  const besser = oben ? (!g.oben || b.ms < g.ms) : (!g.oben && b.m > g.m);
  await db.prepare(`insert into duell (geist, wer, n, ms, m, besser, t) values (?1, ?2, ?3, ?4, ?5, ?6, ?7)
    on conflict (geist, wer) do update set n = ?3, ms = ?4, m = ?5, besser = ?6, t = ?7
    where ?6 > besser or (?6 = besser and (?5 > m or (?5 = m and ?4 < ms)))`)
    .bind(String(b.id), s.k, s.u, b.ms, b.m, besser ? 1 : 0, jetzt).run();
  return { besser };
}
