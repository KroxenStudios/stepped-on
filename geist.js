var Geist = (function () {
  var JEDER = 12, HOECHSTENS = 36000;
  var spur = null, fremd = null, platz = '', gemeldet = 0;

  function start(schluessel, gegner) {
    platz = schluessel;
    fremd = gegner;
    if (fremd) fremd.punkte = JSON.parse(fremd.spur);
    else try { spur = JSON.parse(localStorage.getItem(platz)); } catch (e) {}
  }

  function los(wanduhr, farbe) {
    if (spur) return;
    spur = { z: 0, uhr: wanduhr, h: farbe, p: [], best: null };
  }

  function takt(x, y, meter) {
    if (!spur) return;
    if (spur.z % JEDER === 0 && spur.p.length < HOECHSTENS) spur.p.push(Math.round(x), Math.round(y));
    spur.z++;
    if (spur.p.length < HOECHSTENS && (!spur.best || (!spur.best.oben && meter > spur.best.m))) spur.best = { ms: Math.round(spur.z / 0.12), m: Math.floor(meter), bis: spur.p.length, oben: 0 };
  }

  function oben(meter) {
    if (spur) spur.best = { ms: Math.round(spur.z / 0.12), m: Math.floor(meter), bis: spur.p.length, oben: 1 };
  }

  function sichern() {
    if (fremd || !spur) return;
    try { localStorage.setItem(platz, JSON.stringify(spur)); } catch (e) {}
  }

  function weg() {
    spur = null;
    gemeldet = 0;
    if (!fremd) localStorage.removeItem(platz);
  }

  function paket(tag) {
    if (!spur || !spur.best || spur.best.bis < 4) return null;
    var b = spur.best;
    return { tag: tag, h: spur.h, ms: b.ms, m: b.m, oben: b.oben, uhr: spur.uhr, spur: JSON.stringify(spur.p.slice(0, b.bis)) };
  }

  function stelle() {
    if (!fremd) return null;
    var p = fremd.punkte, z = spur ? spur.z / JEDER : 0, i = Math.min(p.length / 2 - 1, Math.floor(z)), j = Math.min(p.length / 2 - 1, i + 1), t = z - Math.floor(z);
    var x = p[i * 2], y = p[i * 2 + 1], nx = p[j * 2], ny = p[j * 2 + 1];
    if (Math.abs(ny - y) > 120) t = 0;
    return { x: x + (nx - x) * t, y: y + (ny - y) * t, fertig: z >= p.length / 2 - 1 };
  }

  function abrechnen(erzwungen) {
    if (!fremd || !spur || !spur.best || gemeldet > (erzwungen ? 1 : 0)) return null;
    var b = spur.best, s = stelle();
    if (!erzwungen && !s.fertig && !(!fremd.oben && b.m > fremd.m)) return null;
    gemeldet = erzwungen ? 2 : 1;
    return { id: fremd.id, ms: b.ms, m: b.m, oben: b.oben, besser: b.oben ? !fremd.oben || b.ms < fremd.ms : !fremd.oben && b.m > fremd.m };
  }

  function male(z) {
    var s = stelle();
    if (!s) return;
    var p = z.welt(s.x, s.y);
    z.block(s.x, s.y, fremd.h, 1, 1, false, 0.45, 0, 0);
    z.g.textAlign = 'center';
    z.g.font = (7 * z.px) + 'px ui-sans-serif, system-ui, sans-serif';
    z.g.fillStyle = 'rgba(200,230,255,0.9)';
    if (p[1] > 0 && p[1] < z.hoehe) z.g.fillText(fremd.n, p[0], p[1] - 14 * z.px);
    else z.g.fillText((p[1] < 0 ? '\u25b2 ' : '\u25bc ') + fremd.n, p[0], p[1] < 0 ? 170 * z.px : z.hoehe - 80 * z.px);
    z.g.textAlign = 'left';
  }

  return {
    start: start, los: los, takt: takt, oben: oben, sichern: sichern, weg: weg, paket: paket, male: male, abrechnen: abrechnen,
    gegner: function () { return fremd; },
    wanduhr: function () { return fremd ? fremd.uhr + (spur ? spur.z / 120 : 0) : null; }
  };
})();
