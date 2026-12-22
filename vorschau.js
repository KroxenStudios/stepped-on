var Vorschau = (function () {
  var W = Stapel.W, lager = {}, gross = null, klein = [], uhr = 0, vorher = 0;

  function holeTurm(tag) { return lager[tag] || (lager[tag] = Stapel.baueTurm(tag)); }

  function passend(c) {
    var dpr = Math.min(2, window.devicePixelRatio || 1), b = Math.round(c.clientWidth * dpr), h = Math.round(c.clientHeight * dpr);
    if (!b || !h) return false;
    if (c.width !== b || c.height !== h) { c.width = b; c.height = h; }
    return true;
  }

  function massstab(c, weit) { return weit === false ? c.width / W : Math.min(c.width / W, c.height / 640); }

  function male(c, turm, ab, marken) {
    var g = c.getContext('2d'), B = c.width, H = c.height, s = massstab(c, marken), sicht = H / s, rand = (B - W * s) / 2;
    var t = turm.farbeBei ? turm.farbeBei(ab + sicht / 2) : turm.farbe || [218, 40, 16];
    var himmel = g.createLinearGradient(0, 0, 0, H);
    himmel.addColorStop(0, 'hsl(' + t[0] + ',' + t[1] + '%,' + (t[2] + 14) + '%)');
    himmel.addColorStop(1, 'hsl(' + t[0] + ',' + t[1] + '%,' + (t[2] + 3) + '%)');
    g.fillStyle = himmel;
    g.fillRect(0, 0, B, H);
    g.fillStyle = 'rgba(4,4,12,0.45)';
    g.fillRect(0, 0, rand, H); g.fillRect(B - rand, 0, rand, H);
    g.save();
    g.translate(rand, 0);
    var Y = function (y) { return H - (y - ab) * s; };
    var drin = function (lo, hi) { return hi >= ab - 30 && lo <= ab + sicht + 30; };
    turm.feste.forEach(function (b) {
      if (b.weg || !drin(b.y0, b.y1)) return;
      g.fillStyle = b.art === 'krone' ? '#ffd34d' : b.art === 'broesel' ? '#c29a68' : b.art === 'boden' ? '#2b2b3a' : b.heim ? '#7fd6e0' : '#dfe2f4';
      if (b.wahr) g.fillStyle = '#ffd34d';
      g.fillRect(b.x0 * s, Y(b.y1), (b.x1 - b.x0) * s, Math.max(2, (b.y1 - b.y0) * s));
      if (b.art === 'fahne') {
        var mx = (b.x0 + b.x1) / 2 * s;
        g.fillStyle = '#ff5a5a';
        g.beginPath(); g.moveTo(mx, Y(b.y1 + 34)); g.lineTo(mx + 18 * s, Y(b.y1 + 27)); g.lineTo(mx, Y(b.y1 + 20)); g.fill();
        g.fillRect(mx - 1, Y(b.y1 + 34), 2, 34 * s);
      }
    });
    g.fillStyle = '#ff8f7a';
    turm.dornen.forEach(function (d) {
      if (d.wand || !drin(d.y0, d.y1)) return;
      g.beginPath();
      for (var x = d.x0; x < d.x1 - 1; x += 12) {
        g.moveTo(x * s, Y(d.y0)); g.lineTo((x + 6) * s, Y(d.y1 + 4)); g.lineTo(Math.min(x + 12, d.x1) * s, Y(d.y0));
      }
      g.fill();
    });
    (turm.dinge || []).forEach(function (d) {
      if (!drin(d.y, d.y)) return;
      g.fillStyle = d.art === 'pilz' ? '#e8439b' : d.art === 'kanone' ? '#8a8fb0' : '#ffe066';
      g.beginPath(); g.arc(d.x * s, Y(d.y), Math.max(2, d.r * s), 0, Math.PI * 2); g.fill();
    });
    turm.koerper.forEach(function (k) {
      if (!drin(k.y, k.y)) return;
      g.fillStyle = 'hsl(' + k.h + ',70%,58%)';
      g.fillRect((k.x - 11) * s, Y(k.y + 6), 22 * s, 12 * s);
    });
    g.restore();
    if (!marken) return;
    var fein = H / c.clientHeight;
    g.font = 'bold ' + (10 * fein) + 'px ui-sans-serif, system-ui, sans-serif';
    g.textAlign = 'right';
    var zuvor = 1e9;
    marken.slice().reverse().forEach(function (z) {
      var y = Wahrzeichen.ort(z.m);
      if (!drin(y, y) || zuvor - y < 14 / s * fein) return;
      zuvor = y;
      g.fillStyle = 'rgba(169,204,255,0.5)';
      g.fillRect(0, Y(y), B, fein);
      g.fillStyle = '#cfe0ff';
      g.fillText(Sprache.wer(z.n) + ' ' + z.m + ' m', B - 6 * fein, Y(y) - 3 * fein);
    });
    g.textAlign = 'left';
  }

  function kacheln() {
    klein = klein.filter(function (k) {
      if (!passend(k.c)) return true;
      var turm = holeTurm(k.tag), ab = turm.kopf === Infinity ? 560 : Math.min(620, turm.kopf * 0.3);
      male(k.c, turm, ab, false);
      return false;
    });
  }

  function takt(jetzt) {
    requestAnimationFrame(takt);
    if (!gross || jetzt - vorher < 32) return;
    var dt = Math.min(0.1, (jetzt - vorher) / 1000);
    vorher = jetzt;
    if (klein.length) kacheln();
    if (!passend(gross.c)) return;
    uhr += dt;
    var turm = gross.turm, sicht = gross.c.height / massstab(gross.c), dach = turm.kopf;
    if (dach === Infinity) dach = Math.max(2400, Math.min(4800, gross.hoch() * 20 + 500));
    if (turm.weiter) turm.weiter(dach + 800);
    var weg = Math.max(0, dach - sicht + 80), dauer = Math.max(8, weg / 85);
    var p = (uhr % (dauer * 2)) / dauer;
    if (p > 1) p = 2 - p;
    var sanft = p * p * (3 - 2 * p) * 0.55 + p * 0.45;
    male(gross.c, turm, -40 + sanft * weg, gross.marken());
  }

  return {
    buehne: function (o) { gross = o; uhr = 0; requestAnimationFrame(takt); },
    kachel: function (c, tag) { klein.push({ c: c, tag: tag }); }
  };
})();
