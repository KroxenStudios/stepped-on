import { DAUERTUERME } from './rang.js';
import { beweisLaden, frischerBeweis, nachweis, standSchreiben, sturzSchreiben } from './beweis.js';
import { raumMelden } from './zahlen.js';

const PLAETZE = 40, LEBENSZEICHEN = 45000;
const LUECKE_P = 60, LUECKE_CHAT = 600;

const zahl = (v, von, bis) => Math.round(Math.min(bis, Math.max(von, +v || 0)) * 10) / 10;
const sauber = t => String(t || '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);

export class Raum {
  constructor(state, env, ausweis) {
    this.state = state;
    this.env = env;
    this.ausweis = ausweis;
  }

  async fetch(req) {
    if (req.headers.get('upgrade') !== 'websocket') return new Response('nur websocket', { status: 426 });
    const [aussen, innen] = Object.values(new WebSocketPair());
    const voll = this.state.getWebSockets().length >= PLAETZE;
    this.state.acceptWebSocket(innen);
    if (voll) {
      innen.send('{"t":"voll"}');
      innen.close(4001, 'voll');
    } else {
      const wo = new URL(req.url).searchParams;
      innen.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), rein: false, tag: wo.get('tag'), nr: Math.min(4, Math.max(0, wo.get('nr') | 0)) });
    }
    return new Response(null, { status: 101, webSocket: aussen });
  }

  wer(ws) { return ws.deserializeAttachment(); }

  andere(ws) { return this.state.getWebSockets().filter(x => x !== ws && this.wer(x)?.rein); }

  anAlle(ws, was) {
    const roh = JSON.stringify(was);
    for (const x of this.andere(ws)) try { x.send(roh); } catch {}
  }

  async stand(a, ohne) {
    this.gemeldet = Date.now();
    const drin = this.state.getWebSockets().filter(x => x !== ohne && x.readyState === 1).map(x => this.wer(x)).filter(x => x?.rein);
    const spielen = drin.filter(x => x.p).length;
    await raumMelden(this.env.DB, a.tag, a.nr, spielen, drin.length - spielen, this.gemeldet).catch(() => {});
  }

  async pruefen(ws, a, e) {
    if (e.verloren) ws.send('{"t":"unbelegt"}');
    if (e.stand) await standSchreiben(this.env.DB, a.k, a.tag, a.b.m, a.b.t);
    if (e.sturz && a.tag !== 'endlos') await sturzSchreiben(this.env.DB, a.k, a.tag, a.b.t);
  }

  bild(a) { return { id: a.id, n: a.n, h: a.h, s: a.s, p: a.p || null }; }

  async hallo(ws, a, m) {
    const s = m.s ? await this.ausweis(this.env, m.s) : null;
    if (s && DAUERTUERME.includes(a.tag)) a.b = await beweisLaden(this.env.DB, s.k, a.tag, Date.now());
    a.rein = true;
    a.k = s ? s.k : null;
    a.n = s ? s.u : 'gast ' + a.id.slice(0, 3);
    a.s = s && s.w ? 1 : 0;
    a.h = Math.round(zahl(m.h, 0, 359));
    if (a.k) for (const x of this.andere(ws)) if (this.wer(x).k === a.k) x.close(4002, 'doppelt');
    ws.serializeAttachment(a);
    const liste = this.andere(ws).map(x => this.bild(this.wer(x)));
    ws.send(JSON.stringify({ t: 'da', du: a.id, konto: !!a.k, liste }));
    this.anAlle(ws, { t: 'neu', wer: this.bild(a) });
    await this.stand(a);
  }

  async webSocketMessage(ws, roh) {
    if (typeof roh !== 'string' || roh.length > 900) return;
    let m;
    try { m = JSON.parse(roh); } catch { return; }
    const a = this.wer(ws);
    if (!a || !m) return;
    if (m.t === 'hallo') { if (!a.rein) await this.hallo(ws, a, m); return; }
    if (!a.rein) return;
    if (m.t === 'chat' && !a.k) { ws.send('{"t":"chatNurKonto"}'); return; }
    const jetzt = Date.now();
    if (jetzt - (this.gemeldet || 0) > LEBENSZEICHEN) this.state.waitUntil(this.stand(a));
    if (m.t === 'lauf' && a.b && a.tag !== 'endlos') {
      a.b = { ...frischerBeweis(jetzt), l: a.b.l };
      ws.serializeAttachment(a);
      return;
    }
    if (m.t === 'p') {
      if (jetzt - (a.pt || 0) < LUECKE_P && !m.d) return;
      a.pt = jetzt;
      const sass = !a.p;
      a.p = m.weg ? null : { x: zahl(m.x, -10, 370), y: zahl(m.y, -60, 2e7), a: zahl(m.a, -100, 100), k: Array.isArray(m.k) ? [zahl(m.k[0], -10, 370), zahl(m.k[1], -60, 2e7)] : null, d: m.d ? 1 : 0, f: Math.round(zahl(m.f, 0, 3)) };
      const e = a.b && a.p ? nachweis(a.b, a.tag, a.p, jetzt) : {};
      ws.serializeAttachment(a);
      this.anAlle(ws, { t: 'p', id: a.id, p: a.p });
      if (sass !== !a.p) await this.stand(a);
      await this.pruefen(ws, a, e);
    } else if (m.t === 'chat') {
      const text = sauber(m.text);
      if (!text || jetzt - (a.ct || 0) < LUECKE_CHAT) return;
      a.ct = jetzt;
      ws.serializeAttachment(a);
      const raus = JSON.stringify({ t: 'chat', id: a.id, n: a.n, h: a.h, text });
      ws.send(raus);
      for (const x of this.andere(ws)) try { x.send(raus); } catch {}
    }
  }

  async webSocketClose(ws) { await this.fort(ws); }
  async webSocketError(ws) { await this.fort(ws); }

  async fort(ws) {
    const a = this.wer(ws);
    if (a?.rein) this.anAlle(ws, { t: 'weg', id: a.id });
    try { ws.close(1000); } catch {}
    if (!a?.rein) return;
    if (a.b && a.b.m > a.b.w) await standSchreiben(this.env.DB, a.k, a.tag, a.b.m, Date.now());
    await this.stand(a, ws);
  }
}
