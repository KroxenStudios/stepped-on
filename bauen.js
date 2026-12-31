(function () {
  var W = Bauplan.W, T_ = Sprache.t, $ = function (i) { return document.getElementById(i); };
  var c = $('flaeche'), g = c.getContext('2d');
  var SORTEN = [
    ['stein', 'Block', 0, '#cfd3e6'], ['broesel', 'Brösel', 1, '#a5875f'], ['gleiter', 'Gleiter', 2, '#7fd6e0'], ['lift', 'Lift', 3, '#5fb8d6'],
    ['fahne', 'Fahne', 4, '#ff6b6b'], ['krone', 'Krone', 5, '#ffd34d'], ['pilz', 'Pilz', 0, '#e8439b'], ['stern', 'Mondstern', 1, '#ffe066'],
    ['wandlinks', 'Wand links', 2, '#e8eaf4'], ['wandrechts', 'Wand rechts', 3, '#e8eaf4']
  ];
  var frisch = function () { return { v: 1, teile: [[0, 36, 76, 96, 0], [4, 186, 156, 120, 0], [5, 48, 240, 160, 0]], dinge: [] }; };
  var entwurf = { name: '', bau: frisch() }, wahl = null, sorte = 'stein', boden = -60, verlauf = [], griff = null;

  try {
    var alt = JSON.parse(localStorage.getItem('stapel:entwurf'));
    if (alt && alt.bau && alt.bau.teile) entwurf = alt;
  } catch (e) {}

  var teil = function () { return wahl && !wahl.ding ? entwurf.bau.teile[wahl.i] : null; };
  var masse = function () { return c.width / W; };
  var raster = function (v) { return Math.round(v / 6) * 6; };
  var klemm = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  function merken() {
    verlauf.push(JSON.stringify(entwurf.bau));
    if (verlauf.length > 80) verlauf.shift();
  }

  function sichern() {
    entwurf.name = $('name').value;
    localStorage.setItem('stapel:entwurf', JSON.stringify(entwurf));
    var mangel = Bauplan.pruefe(entwurf.bau);
    $('test').disabled = !!mangel;
    var weiteste = 0, unten = 0;
    entwurf.bau.teile.slice().sort(function (a, b) { return a[2] - b[2]; }).forEach(function (t) { weiteste = Math.max(weiteste, t[2] - unten); unten = t[2]; });
    $('hinweis').textContent = mangel === 'krone' ? T_('Es braucht genau eine Krone.') : mangel ? T_('Zu viele Teile.')
      : weiteste > 110 ? T_('Achtung: eine Lücke ist {0} hoch, mehr als etwa 100 schafft kaum jemand.', weiteste)
      : T_('Tippen setzt, ziehen verschiebt, leere Fläche ziehen scrollt.');
  }

  function male() {
    var b = c.clientWidth * (window.devicePixelRatio || 1), h = c.clientHeight * (window.devicePixelRatio || 1);
    if (c.width !== Math.round(b) || c.height !== Math.round(h)) { c.width = Math.round(b); c.height = Math.round(h); }
    var s = masse(), Y = function (y) { return c.height - (y - boden) * s; };
    g.fillStyle = '#171427'; g.fillRect(0, 0, c.width, c.height);
    g.font = 10 * s + 'px ui-monospace, monospace';
    for (var y = 0; y <= Bauplan.DECKE; y += 100) {
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, Y(y), c.width, 1);
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillText(y / 20 + ' m', 4 * s, Y(y) - 3 * s);
    }
    g.fillStyle = '#e8e2d0'; g.fillRect((W / 2 - 60) * s, Y(0), 120 * s, 12 * s);
    entwurf.bau.teile.forEach(function (t, i) {
      var x = t[1] * s, oben = Y(t[2]), breit = t[3] * s;
      g.fillStyle = SORTEN.filter(function (q) { return q[2] === t[0]; })[0][3];
      g.fillRect(x, oben, breit, 12 * s);
      if (t[0] === 4) g.fillRect(x + breit / 2, oben - 22 * s, 14 * s, 9 * s);
      if (t[0] === 5) { g.beginPath(); g.moveTo(x + breit / 2 - 18 * s, oben); g.lineTo(x + breit / 2 - 18 * s, oben - 18 * s); g.lineTo(x + breit / 2, oben - 8 * s); g.lineTo(x + breit / 2 + 18 * s, oben - 18 * s); g.lineTo(x + breit / 2 + 18 * s, oben); g.fill(); }
      if (t[4]) {
        var halb = Math.round(t[3] * 0.45), ab = t[4] === 1 ? t[1] : t[1] + t[3] - halb;
        g.fillStyle = '#ff8f7a';
        for (var q = ab; q < ab + halb - 3; q += 7) { g.beginPath(); g.moveTo(q * s, oben); g.lineTo((q + 3.5) * s, oben - 7 * s); g.lineTo((q + 7) * s, oben); g.fill(); }
      }
      if (wahl && !wahl.ding && wahl.i === i) { g.strokeStyle = '#fff'; g.lineWidth = 2 * s; g.strokeRect(x - 2 * s, oben - 2 * s, breit + 4 * s, 16 * s); }
    });
    entwurf.bau.dinge.forEach(function (d, i) {
      var an = wahl && wahl.ding && wahl.i === i;
      g.fillStyle = SORTEN[6 + d[0]][3];
      if (d[0] >= 2) g.fillRect(d[0] === 2 ? 0 : c.width - 7 * s, Y(d[2] + 90), 7 * s, 90 * s);
      else { g.beginPath(); g.arc(d[1] * s, Y(d[2]), (d[0] ? 9 : 11) * s, 0, 7); g.fill(); }
      if (an) { g.strokeStyle = '#fff'; g.lineWidth = 2 * s; g.strokeRect(d[0] === 2 ? 0 : d[0] === 3 ? c.width - 10 * s : (d[1] - 14) * s, Y(d[2] + (d[0] >= 2 ? 90 : 14)), (d[0] >= 2 ? 10 : 28) * s, (d[0] >= 2 ? 90 : 28) * s); }
    });
    requestAnimationFrame(male);
  }

  function ort(e) {
    var r = c.getBoundingClientRect(), k = W / r.width;
    return [(e.clientX - r.left) * k, boden + (r.bottom - e.clientY) * k];
  }

  function treffer(p) {
    for (var j = entwurf.bau.dinge.length - 1; j >= 0; j--) {
      var d = entwurf.bau.dinge[j];
      if (d[0] >= 2 ? (d[0] === 2 ? p[0] < 18 : p[0] > W - 18) && p[1] > d[2] && p[1] < d[2] + 90 : Math.hypot(p[0] - d[1], p[1] - d[2]) < 18) return { ding: true, i: j };
    }
    for (var i = entwurf.bau.teile.length - 1; i >= 0; i--) {
      var t = entwurf.bau.teile[i];
      if (p[0] > t[1] - 4 && p[0] < t[1] + t[3] + 4 && p[1] < t[2] + 9 && p[1] > t[2] - 21) return { ding: false, i: i };
    }
    return null;
  }

  function setzen(p) {
    var nr = SORTEN.map(function (q) { return q[0]; }).indexOf(sorte);
    merken();
    if (nr >= 6) {
      entwurf.bau.dinge.push([SORTEN[nr][2], Math.round(klemm(p[0], 0, W)), Math.round(klemm(p[1], 40, Bauplan.DECKE))]);
      wahl = { ding: true, i: entwurf.bau.dinge.length - 1 };
    } else {
      var breit = sorte === 'fahne' ? 120 : sorte === 'krone' ? 160 : 72, art = SORTEN[nr][2];
      var neu = [art, klemm(raster(p[0] - breit / 2), 0, W - breit), klemm(raster(p[1]), 30, Bauplan.DECKE), breit, 0];
      var da = art === 5 ? entwurf.bau.teile.map(function (t) { return t[0]; }).indexOf(5) : -1;
      if (da >= 0) entwurf.bau.teile[da] = neu;
      else entwurf.bau.teile.push(neu);
      wahl = { ding: false, i: da >= 0 ? da : entwurf.bau.teile.length - 1 };
    }
    sichern();
  }

  c.addEventListener('pointerdown', function (e) {
    var p = ort(e), t = treffer(p);
    c.setPointerCapture(e.pointerId);
    wahl = t;
    var ziel = t && (t.ding ? entwurf.bau.dinge : entwurf.bau.teile)[t.i];
    griff = { p: p, y: e.clientY, boden: boden, ziel: ziel, dx: ziel ? p[0] - ziel[1] : 0, dy: ziel ? p[1] - ziel[2] : 0, weit: false };
  });
  c.addEventListener('pointermove', function (e) {
    if (!griff) return;
    var p = ort(e);
    if (!griff.weit && Math.abs(e.clientY - griff.y) < 6 && Math.abs(p[0] - griff.p[0]) < 6) return;
    if (griff.ziel) {
      if (!griff.weit) merken();
      var breit = wahl.ding ? 0 : griff.ziel[3];
      griff.ziel[1] = klemm(raster(p[0] - griff.dx), 0, W - breit);
      griff.ziel[2] = klemm(raster(p[1] - griff.dy), wahl.ding ? 40 : 30, Bauplan.DECKE);
    } else boden = klemm(griff.boden + (e.clientY - griff.y) / c.getBoundingClientRect().width * W, -60, Bauplan.DECKE - 200);
    griff.weit = true;
  });
  c.addEventListener('pointerup', function (e) {
    if (griff && !griff.weit && !griff.ziel) setzen(ort(e));
    else sichern();
    griff = null;
  });
  c.addEventListener('pointercancel', function () { griff = null; sichern(); });
  c.addEventListener('wheel', function (e) { e.preventDefault(); boden = klemm(boden - e.deltaY * 0.6, -60, Bauplan.DECKE - 200); }, { passive: false });

  function aendern(tun) {
    if (!wahl) return;
    merken();
    tun();
    sichern();
  }
  function breiter(um) {
    aendern(function () {
      var t = teil();
      if (!t) return;
      t[3] = klemm(t[3] + um, 24, 180);
      t[1] = klemm(t[1], 0, W - t[3]);
    });
  }
  $('kurz').onclick = function () { breiter(-12); };
  $('lang').onclick = function () { breiter(12); };
  $('dorn').onclick = function () { aendern(function () { var t = teil(); if (t && (t[0] === 0 || t[0] === 4)) t[4] = (t[4] + 1) % 3; }); };
  $('weg').onclick = function () { aendern(function () { (wahl.ding ? entwurf.bau.dinge : entwurf.bau.teile).splice(wahl.i, 1); wahl = null; }); };
  $('undo').onclick = function () {
    if (!verlauf.length) return;
    entwurf.bau = JSON.parse(verlauf.pop());
    wahl = null;
    sichern();
  };
  $('leer').onclick = function () {
    if (!confirm(T_('Alles verwerfen?'))) return;
    merken();
    entwurf.bau = frisch();
    wahl = null; boden = -60;
    sichern();
  };
  $('test').onclick = function () { sichern(); location.href = './?entwurf=1'; };
  $('zurueck').onclick = function () { location.href = './'; };
  window.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'Delete' || e.key === 'Backspace') $('weg').onclick();
    if (e.key === 'z' && (e.ctrlKey || e.metaKey)) $('undo').onclick();
  });

  SORTEN.forEach(function (q) {
    var k = document.createElement('button');
    k.type = 'button';
    k.textContent = T_(q[1]);
    k.className = q[0] === sorte ? 'an' : '';
    k.onclick = function () {
      sorte = q[0]; wahl = null;
      [].forEach.call($('werkzeuge').children, function (x) { x.className = x === k ? 'an' : ''; });
    };
    $('werkzeuge').appendChild(k);
  });
  Sprache.seite(document.body);
  $('name').value = entwurf.name;
  $('name').oninput = sichern;
  sichern();
  male();
})();
