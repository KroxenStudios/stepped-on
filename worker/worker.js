import { Raum as Zimmer } from './raum.js';
import { DAUERTUERME, laufStart, laufFail, laufOben, hoeheMerken, ranglisten } from './rang.js';
import { online, statistik, profil, todZaehlen } from './zahlen.js';
import { zielStand, punktGeben } from './ziel.js';
import { extra } from './extra.js';
import { pruefung } from './werk.js';

const KOPF = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, authorization', 'content-type': 'application/json' };
const TAGFORM = new RegExp('^(\\d{4}-\\d{2}-\\d{2}|u-[a-z0-9]{8}|' + DAUERTUERME.join('|') + ')$');

function antwort(daten, status) {
  return new Response(JSON.stringify(daten), { status: status || 200, headers: KOPF });
}

const NAME = /^[a-z0-9_-]{3,20}$/;
const enc = new TextEncoder();
const b64u = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const ausB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function zeichen(geheim) {
  const k = await crypto.subtle.importKey('raw', enc.encode(geheim), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
  return k;
}

async function pruefeSignatur(geheim, text, sigB64) {
  if (!geheim) return false;
  try {
    const k = await zeichen(geheim);
    return await crypto.subtle.verify('HMAC', k, ausB64u(sigB64), enc.encode(text));
  } catch { return false; }
}

async function signiere(geheim, text) {
  const k = await zeichen(geheim);
  return b64u(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(text))));
}

async function ticketLesen(env, roh) {
  const teile = String(roh || '').split('.');
  if (teile.length !== 2 || teile[0].length > 600) return null;
  if (!(await pruefeSignatur(env.SSO_STAPEL, teile[0], teile[1]))) return null;
  let t;
  try { t = JSON.parse(new TextDecoder().decode(ausB64u(teile[0]))); } catch { return null; }
  if (t.z !== 'stapel' || !(t.e > Date.now()) || !NAME.test(String(t.k)) || !/^[0-9a-f]{16}$/.test(String(t.n))) return null;
  const neu = await env.DB.prepare('insert or ignore into tickets (n, bis) values (?1, ?2)').bind(t.n, t.e).run();
  return neu.meta.changes ? t : null;
}

async function vomKontendienst(req, env) {
  const text = await req.text(), sig = req.headers.get('x-sig') || '';
  if (text.length > 200 || !/^[0-9a-f]{64}$/.test(sig)) return null;
  const roh = b64u(Uint8Array.from(sig.match(/../g), x => parseInt(x, 16)));
  if (!(await pruefeSignatur(env.SSO_STAPEL, text, roh))) return null;
  const daten = JSON.parse(text);
  return Math.abs(Date.now() - daten.t) < 300000 ? daten : null;
}

async function zahlen(env, { von, bis }) {
  if (![von, bis].every(Number.isFinite)) return antwort({ fehler: 'werte' }, 400);
  const r = await env.DB.batch([
    env.DB.prepare("select 'Wochenziel-Punkte' as de, 'Weekly goal dots' as en, count(*) as alle, coalesce(sum(t >= ?1 and t < ?2), 0) as neu from ziel").bind(von, bis),
    env.DB.prepare("select 'Körper gerade' as de, 'Bodies right now' as en, count(*) as alle, null as neu from koerper"),
    env.DB.prepare("select 'Bestzeiten' as de, 'Best runs' as en, count(*) as alle, null as neu from best"),
    env.DB.prepare("select 'Konten im Endlos-Turm' as de, 'Accounts in the endless tower' as en, count(*) as alle, null as neu from hoehe"),
    env.DB.prepare("select 'Höchster Endlos-Rekord (m)' as de, 'Highest endless record (m)' as en, coalesce(max(m), 0) as alle, null as neu from hoehe"),
  ]);
  return antwort({ zahlen: r.map(x => x.results[0]).map(z => [z.de, z.en, z.alle, z.neu]) });
}

async function kontoWeg(env, { k }) {
  if (!NAME.test(String(k))) return antwort({ fehler: 'werte' }, 400);
  await env.DB.batch([['koerper', 'wer'], ['ziel', 'konto'], ['lauf', 'wer'], ['best', 'wer'], ['hoehe', 'wer'], ['beweis', 'wer'], ['werte', 'wer'], ['abzeichen', 'konto'], ['ruhm', 'wer'], ['tritt', 'wer'], ['tritt', 'auf'], ['duell', 'wer'], ['geist', 'wer'], ['werk_gast', 'wer'], ['werk', 'wer'], ['dabei', 'wer']]
    .map(([tabelle, spalte]) => env.DB.prepare(`delete from ${tabelle} where ${spalte} = ?1`).bind(k))
    .concat(env.DB.prepare('insert or replace into gesperrt (konto, bis) values (?1, ?2)').bind(k, Date.now() + 12 * 3600e3)));
  return antwort({ weg: k });
}

async function ausweis(env, roh) {
  const teile = String(roh || '').split('.');
  if (teile.length !== 2 || !(await pruefeSignatur(env.SITZUNG_GEHEIM, teile[0], teile[1]))) return null;
  try {
    const s = JSON.parse(new TextDecoder().decode(ausB64u(teile[0])));
    if (!(s.e > Date.now()) || !NAME.test(String(s.k))) return null;
    const weg = await env.DB.prepare('select bis from gesperrt where konto = ?1').bind(s.k).first();
    return weg && s.e <= weg.bis ? null : s;
  } catch { return null; }
}

async function sitzungLesen(env, req) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('authorization') || '');
  return m ? ausweis(env, m[1]) : null;
}

export class Raum extends Zimmer {
  constructor(state, env) { super(state, env, ausweis); }

  async fetch(req) {
    if (new URL(req.url).pathname === '/pruefen') return antwort(await pruefung(req));
    return super.fetch(req);
  }
}

function lebenMs(env) {
  const v = env.KOERPER_LEBEN_MS === undefined ? 7200000 : +env.KOERPER_LEBEN_MS;
  return v >= 0 ? v : 7200000;
}

function regelnAusEnv(env) {
  try { return env.REGELN ? JSON.parse(env.REGELN) : {}; } catch { return {}; }
}

async function aufraeumen(env, jetzt) {
  const leben = lebenMs(env);
  if (leben > 0) await env.DB.prepare('delete from koerper where t < ?1').bind(jetzt - leben * 2).run();
  await env.DB.prepare('delete from ziel where t < ?1').bind(jetzt - 56 * 86400000).run();
  await env.DB.prepare('delete from live where t < ?1').bind(jetzt - 3600000).run();
  await env.DB.batch([
    env.DB.prepare('delete from tritt where t < ?1').bind(jetzt - 30 * 86400000),
    env.DB.prepare('delete from duell where t < ?1').bind(jetzt - 60 * 86400000),
    env.DB.prepare('delete from geist where t < ?1').bind(jetzt - 60 * 86400000),
    env.DB.prepare('delete from dabei where slot < ?1').bind(Math.floor(jetzt / 900000) - 200)
  ]);
  await env.DB.batch(['tickets', 'gesperrt'].map(t => env.DB.prepare(`delete from ${t} where bis < ?1`).bind(jetzt)));
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil(aufraeumen(env, Date.now()));
  },

  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: KOPF });
    const url = new URL(req.url);

    if (url.pathname === '/raum') {
      const tag = url.searchParams.get('tag') || '', nr = Math.min(4, Math.max(0, url.searchParams.get('nr') | 0));
      if (!TAGFORM.test(tag)) return antwort({ fehler: 'tag' }, 400);
      return env.RAUM.get(env.RAUM.idFromName(tag + '#' + nr)).fetch(req);
    }

    if (url.pathname === '/turm' && req.method === 'GET') {
      const tag = url.searchParams.get('tag') || '';
      if (!TAGFORM.test(tag)) return antwort({ fehler: 'tag' }, 400);
      const jetzt = Date.now(), leben = lebenMs(env);
      const grenze = leben > 0 ? jetzt - leben : 0;
      const seit = Math.max(grenze, +url.searchParams.get('seit') || 0);
      const felder = 'select k.x, k.y, k.n, k.h, k.t, k.s, r.zier, r.spruch from koerper k left join ruhm r on r.wer = k.wer';
      const frisch = await env.DB.prepare(felder + ' where k.tag = ?1 and k.t > ?2 order by k.t desc limit 400').bind(tag, seit).all();
      let liste = frisch.results;
      if (!+url.searchParams.get('seit')) {
        const quer = await env.DB.prepare(felder + ' where k.tag = ?1 and k.t > ?2 order by random() limit 800').bind(tag, grenze).all();
        const da = new Set(liste.map(k => k.t + ':' + k.n + ':' + k.x));
        liste = liste.concat(quer.results.filter(k => !da.has(k.t + ':' + k.n + ':' + k.x)));
      }
      return antwort({ koerper: liste, leben, jetzt, regeln: regelnAusEnv(env) });
    }

    if (url.pathname === '/rang' && req.method === 'GET') {
      const tag = url.searchParams.get('tag') || '';
      if (!DAUERTUERME.includes(tag)) return antwort({ fehler: 'tag' }, 400);
      return antwort(await ranglisten(env.DB, tag));
    }

    if (url.pathname === '/online' && req.method === 'GET') return antwort(await online(env.DB, Date.now()));
    if (url.pathname === '/statistik' && req.method === 'GET') return antwort(await statistik(env.DB, Date.now()));
    if (url.pathname === '/profil' && req.method === 'GET') {
      const n = url.searchParams.get('n') || '', p = NAME.test(n.toLowerCase()) && await profil(env.DB, n);
      return p ? antwort(p) : antwort({ fehler: 'unbekannt' }, 404);
    }

    if ((url.pathname === '/lauf' || url.pathname === '/oben') && req.method === 'POST') {
      const s = await sitzungLesen(env, req);
      if (!s) return antwort({ fehler: 'nicht_angemeldet' }, 401);
      const b = await req.json().catch(() => null);
      if (!b || !DAUERTUERME.includes(b.tag)) return antwort({ fehler: 'werte' }, 400);
      if (url.pathname === '/lauf') {
        await laufStart(env.DB, s.k, b.tag, Date.now());
        return antwort({ ok: true });
      }
      const wertung = await laufOben(env.DB, s, b.tag, Date.now());
      return antwort(wertung, wertung.fehler ? 409 : 200);
    }

    if (url.pathname === '/hoehe' && req.method === 'POST') {
      const s = await sitzungLesen(env, req);
      if (!s) return antwort({ fehler: 'nicht_angemeldet' }, 401);
      const b = await req.json().catch(() => null);
      if (!b || b.tag !== 'endlos' || !Number.isInteger(b.m) || b.m < 1 || b.m > 1e6) return antwort({ fehler: 'werte' }, 400);
      return antwort({ m: await hoeheMerken(env.DB, s, b.m) });
    }

    if (url.pathname === '/ziel' && req.method === 'GET') {
      const s = await sitzungLesen(env, req);
      return antwort(await zielStand(env, s ? s.k : null, Date.now()));
    }

    if (url.pathname === '/punkt' && req.method === 'POST') {
      const s = await sitzungLesen(env, req);
      if (!s) return antwort({ fehler: 'nicht_angemeldet' }, 401);
      await punktGeben(env, s.k, Date.now());
      return antwort(await zielStand(env, s.k, Date.now()));
    }

    const innen = req.method === 'POST' && { '/internal/konto-weg': kontoWeg, '/internal/zahlen': zahlen }[url.pathname];
    if (innen) {
      const daten = await vomKontendienst(req, env);
      return daten ? innen(env, daten) : antwort({ fehler: 'signatur' }, 401);
    }

    if (url.pathname === '/sso' && req.method === 'POST') {
      let b;
      try { b = await req.json(); } catch { return antwort({ fehler: 'json' }, 400); }
      if (!env.SSO_STAPEL || !env.SITZUNG_GEHEIM) return antwort({ fehler: 'nicht_verfuegbar' }, 503);
      const t = await ticketLesen(env, b.ticket);
      if (!t || t.c === 0) return antwort({ fehler: 'ticket_ungueltig' }, 401);
      const nutz = b64u(enc.encode(JSON.stringify({ k: t.k, u: String(t.u || t.k).slice(0, 20), w: t.w ? 1 : 0, e: Date.now() + 12 * 3600e3 })));
      return antwort({ sitzung: nutz + '.' + await signiere(env.SITZUNG_GEHEIM, nutz), name: String(t.u || t.k).slice(0, 20), supporter: !!t.w });
    }

    if (url.pathname === '/tod' && req.method === 'POST') {
      const s = await sitzungLesen(env, req);
      if (!s) return antwort({ fehler: 'nicht_angemeldet' }, 401);
      let k;
      try { k = await req.json(); } catch { return antwort({ fehler: 'json' }, 400); }
      if (!TAGFORM.test(k.tag || '') || !isFinite(k.x) || !isFinite(k.y) || k.x < 0 || k.x > 360 || k.y < -50 || k.y > (k.tag === 'endlos' ? 2e7 : 6000)) return antwort({ fehler: 'werte' }, 400);
      const jetzt = Date.now();
      await laufFail(env.DB, s.k, k.tag);
      const viele = await env.DB.prepare('select count(*) as c from koerper where wer = ?1 and t > ?2').bind(s.k, jetzt - 60000).first();
      if (viele && viele.c > 40) return antwort({ fehler: 'langsam' }, 429);
      await env.DB.prepare('insert into koerper (tag, x, y, n, h, t, wer, s) values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
        .bind(k.tag, Math.round(k.x * 10) / 10, Math.round(k.y * 10) / 10, s.u, Math.round(+k.h || 0) % 360, jetzt, s.k, s.w ? 1 : 0).run();
      await todZaehlen(env.DB, s, jetzt);
      await punktGeben(env, s.k, jetzt);
      const leben = lebenMs(env);
      if (leben > 0 && Math.random() < 0.05) await env.DB.prepare('delete from koerper where t < ?1').bind(jetzt - leben * 2).run();
      return antwort({ ok: true });
    }

    return await extra(req, url, env, { antwort, sitzungLesen, TAGFORM }) || antwort({ fehler: 'weg' }, 404);
  }
};
