const PLAETZE = 40;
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
    } else innen.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), rein: false });
    return new Response(null, { status: 101, webSocket: aussen });
  }

  wer(ws) { return ws.deserializeAttachment(); }

  andere(ws) { return this.state.getWebSockets().filter(x => x !== ws && this.wer(x)?.rein); }

  anAlle(ws, was) {
    const roh = JSON.stringify(was);
    for (const x of this.andere(ws)) try { x.send(roh); } catch {}
  }

  bild(a) { return { id: a.id, n: a.n, h: a.h, s: a.s, p: a.p || null }; }

  async hallo(ws, a, m) {
    const s = m.s ? await this.ausweis(this.env, m.s) : null;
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
    if (m.t === 'p') {
      if (jetzt - (a.pt || 0) < LUECKE_P && !m.d) return;
      a.pt = jetzt;
      a.p = m.weg ? null : { x: zahl(m.x, -10, 370), y: zahl(m.y, -60, 6000), a: zahl(m.a, -100, 100), k: Array.isArray(m.k) ? [zahl(m.k[0], -10, 370), zahl(m.k[1], -60, 6000)] : null, d: m.d ? 1 : 0, f: Math.round(zahl(m.f, 0, 3)) };
      ws.serializeAttachment(a);
      this.anAlle(ws, { t: 'p', id: a.id, p: a.p });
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

  async webSocketClose(ws) { this.fort(ws); }
  async webSocketError(ws) { this.fort(ws); }

  fort(ws) {
    const a = this.wer(ws);
    if (a?.rein) this.anAlle(ws, { t: 'weg', id: a.id });
    try { ws.close(1000); } catch {}
  }
}
