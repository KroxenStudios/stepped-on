var Effekte = (function () {
  var FENSTER = 2.6, STUFEN = [3, 5, 8];
  var kette = 0, bis = 0, zuletzt = null, stauch = -9, wucht = 0, spur = [], bunt = [], blitz = -9, blitzFarbe = '255,224,102';
  var ruhig = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function stufe(uhr) {
    if (uhr > bis) return 0;
    return STUFEN.filter(function (s) { return kette >= s; }).length;
  }

  function treffer(was, uhr) {
    if (was === zuletzt && uhr <= bis) return 0;
    var vorher = stufe(uhr);
    kette = uhr <= bis ? kette + 1 : 1;
    zuletzt = was;
    bis = uhr + FENSTER;
    var jetzt = stufe(uhr);
    return jetzt > vorher ? jetzt : 0;
  }

  function aus() { kette = 0; bis = 0; zuletzt = null; spur = []; }

  function halten(uhr) { if (stufe(uhr) || kette && uhr <= bis) bis = uhr + FENSTER; }

  function landen(uhr, luft) {
    stauch = uhr;
    wucht = Math.min(0.42, 0.12 + luft * 0.3);
  }

  function form(uhr) {
    var t = (uhr - stauch) / 0.22;
    if (t < 0 || t >= 1) return [1, 1, 0];
    var w = wucht * Math.sin(Math.PI * t) * (1 - t * 0.5);
    return [1 + w, 1 - w, w];
  }

  function feier(x, y, uhr, menge, farbe) {
    blitz = uhr;
    blitzFarbe = farbe || '255,224,102';
    for (var i = 0; i < menge; i++) {
      var w = Math.PI * (0.15 + Math.random() * 0.7), v = 120 + Math.random() * 260;
      bunt.push({ x: x, y: y, vx: Math.cos(w) * v * (Math.random() < 0.5 ? -0.6 : 0.6), vy: Math.sin(w) * v, t: uhr, h: Math.floor(Math.random() * 360), dreh: Math.random() * 6 });
    }
  }

  function zunge(g, breit, lang, farbe, wehen) {
    g.fillStyle = farbe;
    g.beginPath();
    g.moveTo(-breit, 0);
    g.quadraticCurveTo(-breit * 0.9, -lang * 0.55, wehen, -lang);
    g.quadraticCurveTo(breit * 0.9, -lang * 0.55, breit, 0);
    g.quadraticCurveTo(0, breit * 0.8, -breit, 0);
    g.fill();
  }

  function flammen(g, p, h, vx, vy, grad, uhr) {
    if (!grad) return;
    var tempo = Math.hypot(vx, vy), dreh = tempo > 60 ? Math.atan2(-vx, -vy) : 0;
    var plaetze = [[0], [-0.45, 0.45], [-0.75, 0, 0.75]][grad - 1];
    var farben = grad === 3 ? ['rgba(120,90,255,0.75)', 'rgba(80,200,255,0.9)', '#fff'] : ['rgba(255,80,30,0.75)', 'rgba(255,160,40,0.9)', '#ffe066'];
    g.save();
    g.translate(p[0], p[1]);
    g.rotate(dreh);
    g.globalCompositeOperation = 'lighter';
    plaetze.forEach(function (q, i) {
      var zappel = Math.sin(uhr * 23 + i * 2.1) * 0.5 + Math.sin(uhr * 41 + i * 4.7) * 0.3;
      var lang = h * (2.7 + grad * 1.1 + zappel * 0.7 + (i === 1 && grad === 3 ? 0.7 : 0));
      g.save();
      g.translate(q * h, h * 0.2);
      [[1, 1], [0.68, 0.72], [0.34, 0.42]].forEach(function (s, n) { zunge(g, h * s[0], lang * s[1], farben[n], zappel * h * 0.5); });
      g.restore();
    });
    g.restore();
  }

  function figur(z, f, farbe, gold, uhr) {
    var grad = stufe(uhr), tempo = Math.hypot(f.vx, f.vy), h = z.R * z.px * 0.94;
    if (tempo > 420 || f.flug) spur.push({ x: f.x, y: f.y, a: f.ang, t: uhr });
    spur = spur.filter(function (s) { return uhr - s.t < 0.2; });
    spur.forEach(function (s) { z.block(s.x, s.y, grad === 3 ? 200 : farbe, 0.9, 0.9, false, 0.3 * (1 - (uhr - s.t) / 0.2), s.a); });
    var p = z.welt(f.x, f.y);
    flammen(z.g, p, h, f.flug ? 0 : f.vx, f.flug ? 900 : f.vy, grad, uhr);
    var fm = form(uhr);
    z.block(f.x, f.y - fm[2] * z.R, farbe, fm[0], fm[1], false, 1, f.ang, gold);
    if (kette >= 2 && uhr <= bis) {
      var g = z.g;
      g.strokeStyle = grad === 3 ? '#7fd8ff' : grad ? '#ff9f43' : 'rgba(255,255,255,0.5)';
      g.lineWidth = 2 * z.dpr;
      g.beginPath();
      g.arc(p[0], p[1], h * 1.9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (bis - uhr) / FENSTER);
      g.stroke();
    }
  }

  function vorne(z, f, uhr, breite, hoehe) {
    var g = z.g;
    bunt = bunt.filter(function (s) { return uhr - s.t < 1.6; });
    bunt.forEach(function (s) {
      var t = uhr - s.t, p = z.welt(s.x + s.vx * t * 0.7, s.y + s.vy * t - 260 * t * t);
      g.save();
      g.translate(p[0], p[1]);
      g.rotate(s.dreh + t * 9);
      g.globalAlpha = Math.min(1, (1.6 - t) * 2);
      g.fillStyle = 'hsl(' + s.h + ',90%,65%)';
      g.fillRect(-2.5 * z.dpr, -1.5 * z.dpr, 5 * z.dpr, 3 * z.dpr * Math.abs(Math.sin(t * 11 + s.dreh)));
      g.restore();
    });
    if (ruhig) return;
    if (f && f.flug && f.flug.los) {
      g.strokeStyle = 'rgba(255,255,255,0.28)';
      g.lineWidth = z.dpr * 1.5;
      for (var i = 0; i < 16; i++) {
        var x = Math.random() * breite, y = Math.random() * hoehe;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (30 + Math.random() * 70) * z.dpr); g.stroke();
      }
    }
    var a = 0.28 * (1 - (uhr - blitz) / 0.35);
    if (a > 0 && uhr >= blitz) { g.fillStyle = 'rgba(' + blitzFarbe + ',' + a + ')'; g.fillRect(0, 0, breite, hoehe); }
  }

  return { treffer: treffer, stufe: stufe, halten: halten, aus: aus, landen: landen, feier: feier, figur: figur, flammen: flammen, vorne: vorne };
})();
