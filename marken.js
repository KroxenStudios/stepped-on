var Marken = (function () {
  var API = window.STAPEL_API || '', liste = [], wann = -1e9, ICH = function () { return String(Konto.name() || '').toLowerCase(); };
  var PROBE = [{ n: 'mira', m: 214 }, { n: 'tobi_k', m: 131 }, { n: 'xenon', m: 128 }, { n: 'pflaume', m: 62 }, { n: 'ole', m: 23 }];

  function frisch() {
    if (performance.now() - wann < 45000) return;
    wann = performance.now();
    if (!API) { if (/[?&]dev\b/.test(location.search)) liste = PROBE; return; }
    fetch(API + '/rang?tag=endlos').then(function (a) { return a.json(); }).then(function (d) {
      if (d && d.hoch) liste = d.hoch.slice().sort(function (a, b) { return a.m - b.m; });
    }).catch(function () { wann -= 30000; });
  }

  function fremde() {
    var ich = ICH();
    return liste.filter(function (z) { return z.n.toLowerCase() !== ich; });
  }

  function platz(m) {
    return 1 + fremde().filter(function (z) { return z.m > m; }).length;
  }

  function jagd(hier) {
    var drueber = null;
    fremde().forEach(function (z) { if (z.m > hier && (!drueber || z.m < drueber.m)) drueber = z; });
    return drueber;
  }

  function ueberholt(von, bis) {
    return fremde().filter(function (z) { return z.m > von && z.m <= bis; }).sort(function (a, b) { return b.m - a.m; });
  }

  function buendel(zeilen, abstand) {
    var haufen = [];
    zeilen.slice().sort(function (a, b) { return b.m - a.m; }).forEach(function (z) {
      var letzter = haufen[haufen.length - 1];
      if (letzter && letzter.m - z.m < abstand) letzter.mehr++;
      else haufen.push({ n: z.n, m: z.m, mehr: 0 });
    });
    return haufen;
  }

  function linien(z, unten, oben) {
    var g = z.g;
    g.save();
    g.textAlign = 'right';
    g.lineWidth = z.dpr;
    g.font = (8 * z.px) + 'px ui-sans-serif, system-ui, sans-serif';
    buendel(fremde(), 6).forEach(function (h) {
      var y = Wahrzeichen.ort(h.m);
      if (y < unten || y > oben) return;
      var p = z.welt(0, y), spitze = platz(h.m) === 1;
      g.strokeStyle = spitze ? 'rgba(255,211,77,0.65)' : 'rgba(160,205,255,0.32)';
      g.setLineDash([2 * z.dpr, 5 * z.dpr]);
      g.beginPath(); g.moveTo(0, p[1]); g.lineTo(z.breite, p[1]); g.stroke();
      g.fillStyle = spitze ? '#ffd34d' : '#a9ccff';
      g.fillText(Sprache.wer(h.n) + ' ' + h.m + ' m' + (h.mehr ? '  +' + h.mehr : ''), z.breite - 20 * z.px, p[1] - 3 * z.px);
    });
    g.restore();
  }

  function leiste(z, ich, rekord, andere) {
    var g = z.g, rek = fremde(), lage = function (m) { return Wahrzeichen.ort(Math.max(0, m)) / 20; };
    var dach = Math.max(50, lage(rekord), lage(ich));
    rek.concat(andere).forEach(function (q) { dach = Math.max(dach, lage(q.m)); });
    dach *= 1.06;
    var x = z.breite - 9 * z.px, fuss = z.hoehe - 70 * z.dpr, first = 125 * z.dpr;
    var stelle = function (u) { return fuss - (fuss - first) * u / dach; }, wo = function (m) { return stelle(lage(m)); };
    var punkt = function (m, rad, farbe) { g.fillStyle = farbe; g.beginPath(); g.arc(x, wo(m), rad * z.dpr, 0, Math.PI * 2); g.fill(); };
    g.save();
    g.fillStyle = 'rgba(8,8,16,0.45)';
    g.fillRect(x - 2 * z.dpr, first, 4 * z.dpr, fuss - first);
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.fillRect(x - 2 * z.dpr, wo(ich), 4 * z.dpr, fuss - wo(ich));
    g.fillStyle = 'rgba(255,211,77,0.75)';
    Wahrzeichen.alle.forEach(function (w) { if (w.geo <= dach) g.fillRect(x - 5 * z.dpr, stelle(w.geo), 6 * z.dpr, z.dpr); });
    rek.forEach(function (q) { punkt(q.m, 2.4, q.m > rekord ? '#a9ccff' : 'rgba(160,205,255,0.4)'); });
    if (rek.length) punkt(rek[rek.length - 1].m, 3.6, '#ffd34d');
    g.fillStyle = '#ffe066';
    g.fillRect(x - 6 * z.dpr, wo(rekord) - z.dpr, 12 * z.dpr, 2 * z.dpr);
    andere.forEach(function (q) { punkt(q.m, 4, 'hsl(' + q.h + ',80%,65%)'); });
    g.fillStyle = '#fff';
    g.beginPath(); g.moveTo(x - 3 * z.dpr, wo(ich)); g.lineTo(x - 12 * z.dpr, wo(ich) - 5 * z.dpr); g.lineTo(x - 12 * z.dpr, wo(ich) + 5 * z.dpr); g.fill();
    g.restore();
  }

  return { frisch: frisch, linien: linien, leiste: leiste, jagd: jagd, ueberholt: ueberholt, platz: platz, alle: function () { return liste; } };
})();
