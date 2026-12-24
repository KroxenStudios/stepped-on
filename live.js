var Live = (function () {
  var opt = null, ws = null, nr = 0, warte = 3000, wecker = 0, ich = '', leute = {}, blasen = {}, verlauf = [];
  var zuletzt = '', sendUhr = 0, blick = '';

  function adresse() { return opt.api.replace(/^http/, 'ws') + '/raum?tag=' + opt.tag + '&nr=' + nr; }

  function an() {
    if (!opt || !opt.api || ws || typeof WebSocket === 'undefined') return;
    clearTimeout(wecker);
    var w = ws = new WebSocket(adresse());
    w.onopen = function () {
      opt.sitzung().then(function (s) {
        if (ws === w && w.readyState === 1) w.send(JSON.stringify({ t: 'hallo', s: s, h: opt.farbe() }));
      });
    };
    w.onmessage = function (e) {
      var m;
      try { m = JSON.parse(e.data); } catch (x) { return; }
      lies(m);
    };
    w.onclose = function (e) {
      if (ws !== w) return;
      ws = null; leute = {}; zuletzt = ''; ich = '';
      if (e.code === 4002) return;
      if (e.code === 4001 && nr < 4) { nr++; an(); return; }
      wecker = setTimeout(an, warte);
      warte = Math.min(30000, warte * 1.7);
    };
  }

  function ab() {
    clearTimeout(wecker);
    var w = ws;
    ws = null; leute = {}; zuletzt = ''; ich = '';
    if (w) w.close(1000);
  }

  function setzen(b) {
    var alt = leute[b.id] || {};
    leute[b.id] = { id: b.id, n: b.n, h: b.h, s: b.s, p: b.p, x: b.p ? b.p.x : alt.x, y: b.p ? b.p.y : alt.y, a: b.p ? b.p.a : 0 };
  }

  function lies(m) {
    if (m.t === 'da') {
      ich = m.du; warte = 3000; leute = {};
      m.liste.forEach(setzen);
    } else if (m.t === 'neu') setzen(m.wer);
    else if (m.t === 'weg') { delete leute[m.id]; delete blasen[m.id]; }
    else if (m.t === 'p') {
      var l = leute[m.id];
      if (!l) return;
      var frischTot = m.p && m.p.d && !(l.p && l.p.d);
      if (m.p && (!l.p || Math.hypot(m.p.x - l.x, m.p.y - l.y) > 220)) { l.x = m.p.x; l.y = m.p.y; }
      l.p = m.p;
      if (frischTot) opt.tod();
    } else if (m.t === 'chat') {
      blasen[m.id] = { text: m.text, bis: Date.now() + 4500 + m.text.length * 60 };
      verlauf.push({ n: m.n, h: m.h, text: m.text, t: Date.now() });
      if (verlauf.length > 30) verlauf.shift();
      opt.zeile(verlauf);
    } else if (m.t === 'unbelegt') opt.melde(Sprache.t('höhe zählt nicht für die rangliste: run neu starten (Menü, Mehr)'));
    else if (m.t === 'chatNurKonto') opt.melde(Sprache.t('chatten geht nur mit konto'));
  }

  function schick(was) {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(was));
  }

  setInterval(function () { schick({ t: 'da' }); }, 40000);

  function takt(dt) {
    Object.keys(leute).forEach(function (id) {
      var l = leute[id];
      if (!l.p) return;
      var zug = Math.min(1, dt * 14);
      l.x += (l.p.x - l.x) * zug;
      l.y += (l.p.y - l.y) * zug;
      l.a += (l.p.a - l.a) * zug;
    });
    sendUhr += dt;
    if (sendUhr < 0.09 || !ich || !opt.darfSenden()) return;
    var f = opt.figur(), m;
    if (!f) m = { t: 'p', weg: 1 };
    else m = { t: 'p', x: Math.round(f.x * 10) / 10, y: Math.round(f.y * 10) / 10, a: Math.round((f.ang || 0) * 10) / 10, k: f.seil ? [Math.round(f.seil.ax), Math.round(f.seil.ay)] : null, d: f.tot ? 1 : 0, f: opt.feuer() };
    var roh = JSON.stringify(m);
    if (roh === zuletzt) return;
    zuletzt = roh; sendUhr = 0;
    schick(m);
  }

  function sichtbare() {
    return Object.keys(leute).map(function (id) { return leute[id]; }).filter(function (l) { return l.p; });
  }

  function ziel() {
    var s = sichtbare();
    if (!s.length) return null;
    var da = s.filter(function (l) { return l.id === blick; })[0];
    if (!da) { da = s.sort(function (a, b) { return b.y - a.y; })[0]; blick = da.id; }
    return da;
  }

  function weiter(richtung) {
    var s = sichtbare().sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    if (!s.length) return;
    var i = s.map(function (l) { return l.id; }).indexOf(blick);
    blick = s[(i + richtung + s.length) % s.length].id;
  }

  function blase(z, text, p) {
    var g = z.g;
    g.font = (8 * z.px) + 'px ui-sans-serif, system-ui, sans-serif';
    var zeilen = [''], breit = 130 * z.px;
    text.split(' ').forEach(function (wort) {
      var voll = zeilen[zeilen.length - 1] ? zeilen[zeilen.length - 1] + ' ' + wort : wort;
      if (g.measureText(voll).width <= breit) zeilen[zeilen.length - 1] = voll;
      else if (zeilen[zeilen.length - 1]) zeilen.push(wort);
      else zeilen[zeilen.length - 1] = wort;
    });
    zeilen = zeilen.slice(0, 4);
    var w = Math.min(breit, Math.max.apply(null, zeilen.map(function (q) { return g.measureText(q).width; }))) + 10 * z.px;
    var h = zeilen.length * 10 * z.px + 6 * z.px, x = Math.max(2, Math.min(z.breite - w - 2, p[0] - w / 2)), y = p[1] - h - 24 * z.px;
    g.fillStyle = 'rgba(245,245,255,0.93)';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#14141c';
    zeilen.forEach(function (q, i) { g.fillText(q, x + w / 2, y + 11 * z.px + i * 10 * z.px, w - 6 * z.px); });
  }

  function male(z, eigene) {
    var g = z.g, jetzt = Date.now();
    g.textAlign = 'center';
    var oben = 0, unten = 0;
    sichtbare().forEach(function (l) {
      var p = z.welt(l.x, l.y);
      if (p[1] < 0 || p[1] > z.hoehe) {
        var hoch = p[1] < 0, stapel = hoch ? oben++ : unten++;
        if (stapel > 2) return;
        g.font = (8 * z.px) + 'px ui-sans-serif, system-ui, sans-serif';
        g.fillStyle = 'hsl(' + l.h + ',80%,70%)';
        var rx = Math.max(40 * z.px, Math.min(z.breite - 40 * z.px, p[0]));
        var ry = hoch ? (150 + stapel * 11) * z.px : z.hoehe - (48 + stapel * 11) * z.px;
        g.fillText((hoch ? '\u25b2 ' : '\u25bc ') + Sprache.wer(l.n) + ' ' + Math.max(0, Math.floor(z.meter(l.y))) + ' m', rx, ry);
        return;
      }
      if (l.p.k && !l.p.d) {
        var k = z.welt(l.p.k[0], l.p.k[1]);
        g.strokeStyle = 'rgba(217,199,160,0.55)'; g.lineWidth = 1.5 * z.dpr;
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(k[0], k[1]); g.stroke();
      }
      if (!l.p.d && l.p.f) z.flamme(l);
      if (!l.p.d) z.block(l.x, l.y, l.h, 1, 1, false, 0.72, l.a, l.s);
      if (l.n) {
        g.font = (7 * z.px) + 'px ui-sans-serif, system-ui, sans-serif';
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.fillText(Sprache.wer(l.n), p[0], p[1] - 14 * z.px);
      }
      if (blasen[l.id] && blasen[l.id].bis > jetzt) blase(z, blasen[l.id].text, p);
    });
    if (eigene && blasen[ich] && blasen[ich].bis > jetzt) blase(z, blasen[ich].text, z.welt(eigene.x, eigene.y));
    g.textAlign = 'left';
  }

  return {
    start: function (o, raum) {
      opt = o;
      if (raum !== undefined && raum !== nr) { ab(); nr = raum; }
      an();
    },
    neu: function () { if (opt) { ab(); an(); } },
    lauf: function () { schick({ t: 'lauf' }); },
    nr: function () { return nr; },
    takt: takt, male: male, ziel: ziel, weiter: weiter,
    hoehen: function () { return sichtbare().map(function (l) { return { m: Wahrzeichen.meter(l.y), h: l.h }; }); },
    chat: function (text) { schick({ t: 'chat', text: text }); },
    zahlen: function () {
      var alle = Object.keys(leute).length, s = sichtbare().length;
      return { spielen: s, schauen: alle - s };
    }
  };
})();
