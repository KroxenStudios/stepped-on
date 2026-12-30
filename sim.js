var Stapel = (function () {
  var W = 360, HOCH = 4800, R = 9, T = 1.25, KIPP = 0.12, G = 900 * T * T, VMAX = 560 * T, ZUG = 120;

  var regeln = {
    seil: { an: true, reichweite: 170, ladungen: 3, abkling: 0.35, einholen: 20, minHoehe: 0 },
    doppel: { an: true, abkling: 10 },
    koerperLeben: 2 * 3600e3
  };

  function regelnSetzen(neu) {
    if (!neu || typeof neu !== 'object') return regeln;
    if (neu.seil && typeof neu.seil === 'object') {
      Object.keys(regeln.seil).forEach(function (k) {
        if (neu.seil[k] !== undefined && neu.seil[k] !== null && typeof neu.seil[k] === typeof regeln.seil[k]) regeln.seil[k] = neu.seil[k];
      });
    } else if (typeof neu.seil === 'boolean') regeln.seil.an = neu.seil;
    if (typeof neu.koerperLeben === 'number' && neu.koerperLeben >= 0) regeln.koerperLeben = neu.koerperLeben;
    return regeln;
  }

  function zufall(saat) {
    var s = saat >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function tagesSaat(tag) {
    var h = 2166136261;
    for (var i = 0; i < tag.length; i++) h = Math.imul(h ^ tag.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  function deckelfrei(feste, x0, x1, y) {
    for (var i = feste.length - 1; i >= 0; i--) {
      var b = feste[i];
      if (b.art === 'boden' || b.art === 'start' || b.y1 >= y + 40 || b.y1 <= y - 135) continue;
      if (Math.min(x1, b.x1) - Math.max(x0, b.x0) > 6) return false;
    }
    return true;
  }

  function zoneVon(y) { return Math.min(3, Math.floor(y / 1200)); }

  var tagesform = { hoch: HOCH, luft: 1, schmal: 1, stachel: 0, abBreite: 52, kekszone: 2, keks: 0.3, keksAb: 0, fahrt: 0.45, fahrtAb: 450, wand: 0, schwer: 1 };
  var tuerme = {
    keks: { name: 'Keksfabrik', farbe: [28, 42, 15], hoch: 2600, kekszone: 0, keks: 0.72, keksAb: 260, stachel: -0.15 },
    uhrwerk: { name: 'Uhrwerk', farbe: [184, 36, 13], hoch: 2800, fahrt: 0.95, fahrtAb: 220, keks: 0 },
    nadel: { name: 'Nadelöhr', farbe: [344, 40, 13], hoch: 2400, schmal: 0.82, stachel: 0.3, abBreite: 44, wand: 0.4 },
    mond: { name: 'Mondbasis', farbe: [236, 30, 9], hoch: 4200, luft: 1.55, schwer: 0.55, schmal: 0.9 },
    endlos: { name: 'Endlos', endlos: true }
  };
  function profil(tag) { return Object.assign({}, tagesform, tuerme[tag]); }

  var launen = [
    { farbe: [218, 40, 16] },
    { farbe: [28, 42, 15], keks: 0.6, stachel: -0.2 },
    { farbe: [184, 36, 13], fahrt: 0.85 },
    { farbe: [344, 40, 13], stachel: 0.25, schmal: 0.86 },
    { farbe: [262, 38, 15], keks: 0.25, fahrt: 0.4, stachel: 0.1 }
  ];
  var BAND = 1200;

  function springbar(von, nach, feste, dornen) {
    var kopie = function (b) { return Object.assign({}, b); };
    var start = kopie(von), ziel = kopie(nach), welt = { feste: feste.filter(function (b) { return b !== von; }).map(kopie).concat(start, ziel), dornen: dornen, faecher: {}, dinge: [], schwer: 1 };
    var hin = Math.atan2(ziel.y1 - start.y1 + 60, (ziel.x0 + ziel.x1 - start.x0 - start.x1) / 2) * 180 / Math.PI;
    for (var n = 0; n < 33; n++) {
      var grad = hin + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 5;
      if (grad < 15 || grad > 165) continue;
      for (var k = 0; k < 20; k++) {
        var f = figur(start.x0 + (start.x1 - start.x0) * [0.5, 0.2, 0.8, 0.1, 0.9][k % 5], start.y1 + R);
        var a = abschuss(Math.cos(grad * Math.PI / 180) * ZUG * [0.75, 0.87, 0.62, 1][k / 5 | 0], Math.sin(grad * Math.PI / 180) * ZUG * [0.75, 0.87, 0.62, 1][k / 5 | 0]);
        if (dornen.some(function (d) { return trifft(f, d); })) continue;
        f.vx = a.vx; f.vy = a.vy;
        for (var i = 0; i < 240; i++) {
          schritt(welt, f, 1 / 120, i / 120);
          if (f.tot || (i > 3 && f.steht && !f.roll) || (f.vy < 0 && f.y < start.y1 - 20)) break;
        }
        if (!f.tot && f.steht === ziel) return true;
      }
    }
    return false;
  }

  function endlosTurm(tag) {
    var feste = [], dornen = [], fahnen = [{ x: W / 2, y: 0 }], wandernd = [], dinge = [], gemischt = [];
    feste.push({ x0: 0, y0: -40, x1: W / 2 - 60, y1: 0, art: 'boden' }, { x0: W / 2 + 60, y0: -40, x1: W, y1: 0, art: 'boden' }, { x0: W / 2 - 60, y0: -40, x1: W / 2 + 60, y1: 0, art: 'start' });
    dornen.push({ x0: 0, y0: 0, x1: W / 2 - 60, y1: 7 }, { x0: W / 2 + 60, y0: 0, x1: W, y1: 7 });
    var y = 0, mitte = W / 2, seite = 1, flagge = 140, band = 0, klemmt = 0, zuletzt = feste[2];

    function launeVon(n) {
      while (gemischt.length <= n) {
        var i = gemischt.length, w = i ? 1 + Math.floor(zufall(tagesSaat(tag + '~' + i))() * (launen.length - 1)) : 0;
        if (i && w === gemischt[i - 1]) w = 1 + w % (launen.length - 1);
        gemischt.push(w);
      }
      return launen[gemischt[n]];
    }

    function abschnitt() {
      var r = zufall(tagesSaat(tag + ':' + band)), L = launeVon(band), haerte = Math.min(1, band / 9);
      var spanne = function (a, b) { return a + (b - a) * r(); };
      var decke = (band + 1) * BAND, neue = [], spitzen = [];
      while (y < decke) {
        var luecke = klemmt > 6 ? 52 : spanne(52, 74 + haerte * 28);
        var ziel = typeof Wahrzeichen === 'undefined' ? null : Wahrzeichen.naechstes(y), rest = ziel ? ziel.geo * 20 - y : Infinity;
        if (rest <= 100) luecke = rest;
        else if (rest - luecke < 55) luecke = rest - 65;
        y += luecke;
        var sockel = luecke === rest ? ziel : null, rast = !!sockel || y >= flagge;
        var breit = rast ? (klemmt > 12 ? 70 : 120) : spanne(64 - haerte * 22, 108 - haerte * 40) * (L.schmal || 1);
        if (r() < 0.28) seite = -seite;
        var alt = mitte, nah = feste.slice(-14);
        for (var v = 0, passt = false; v < 14 && !passt; v++) {
          if (v === 7) seite = -seite;
          mitte = Math.max(breit / 2 + 6, Math.min(W - breit / 2 - 6, alt + seite * spanne(40, Math.max(70, 205 - luecke))));
          passt = deckelfrei(nah, mitte - breit / 2, mitte + breit / 2, y);
        }
                if (sockel && klemmt > 8) { mitte = breit / 2 + 6 + r() * (W - breit - 12); passt = true; }
        var p = { x0: mitte - breit / 2, y0: y - 12, x1: mitte + breit / 2, y1: y, art: 'stein' };
        var dorn = null;
        if (rast) p.art = 'fahne';
        if (sockel) p.wahr = sockel;
        else if (y > 500 && r() < (L.keks || 0.08 * haerte)) {
          p.art = 'broesel';
        } else if (y > 320 && breit > 50 && r() < 0.14 + haerte * 0.3 + (L.stachel || 0) && klemmt < 4) {
          var frei = Math.max(28, breit * spanne(0.35, 0.55));
          dorn = alt > mitte ? { x0: p.x0, y0: y, x1: p.x1 - frei, y1: y + 7 } : { x0: p.x0 + frei, y0: y, x1: p.x1, y1: y + 7 };
        }
        var drumrum = dornen.slice(-10).concat(spitzen.slice(-10), dorn ? [dorn] : []);
        if ((!passt || !springbar(zuletzt, p, feste.slice(-10), drumrum)) && ++klemmt < 40) { y -= luecke; mitte = alt; continue; }
        klemmt = 0;
        zuletzt = p;
        if (dorn) spitzen.push(dorn);
        if (rast) {
          fahnen.push({ x: mitte, y: y, wahr: sockel });
          flagge = y + spanne(280, 360) + haerte * 120;
        }
        feste.push(p);
        neue.push(p);
      }
      dornen.push.apply(dornen, spitzen);
      if (L.fahrt) wandernd.push.apply(wandernd, inBewegung(neue, spitzen, null, r, { fahrtAb: 450, fahrt: L.fahrt * 0.8 }));
      for (var n = 0; n < 30; n++) {
        var dx = 40 + r() * (W - 80), dy = decke - BAND + 200 + r() * (BAND - 300);
        if (!luftig(neue, spitzen, dx, dy, 34)) continue;
        dinge.push(r() < 0.75 ? { art: 'pilz', x: dx, y: dy, r: 11, ab: 0 } : { art: 'stern', x: dx, y: dy, r: 9, ab: 0 });
        break;
      }
      band++;
    }

    var turm = { tag: tag, feste: feste, dornen: dornen, fahnen: fahnen, koerper: [], kopf: Infinity, schwer: 1, wandernd: wandernd, dinge: dinge };
    turm.weiter = function (bis) { while (band * BAND < bis) abschnitt(); };
    turm.farbeBei = function (h) { return launeVon(Math.max(0, Math.floor(h / BAND))).farbe; };
    turm.weiter(BAND * 3);
    return turm;
  }

  function baueTurm(tag) {
    if (tuerme[tag] && tuerme[tag].endlos) return endlosTurm(tag);
    var P = profil(tag), HOCH = P.hoch;
    var r = zufall(tagesSaat(tag));
    var spanne = function (a, b) { return a + (b - a) * r(); };
    var feste = [], dornen = [], fahnen = [];
    feste.push({ x0: 0, y0: -40, x1: W / 2 - 60, y1: 0, art: 'boden' });
    feste.push({ x0: W / 2 + 60, y0: -40, x1: W, y1: 0, art: 'boden' });
    feste.push({ x0: W / 2 - 60, y0: -40, x1: W / 2 + 60, y1: 0, art: 'start' });
    dornen.push({ x0: 0, y0: 0, x1: W / 2 - 60, y1: 7 }, { x0: W / 2 + 60, y0: 0, x1: W, y1: 7 });
    fahnen.push({ x: W / 2, y: 0 });

    var y = 0, mitte = W / 2, seite = r() < 0.5 ? -1 : 1, naechsteFahne = 130, fehl = 0, letzte = feste[0];
    while (y < HOCH - 160) {
      var z = zoneVon(y);
      var sanft = Math.max(0, 1 - y / 600);
      var luecke = (spanne(52, 78 + z * 9) - sanft * 12) * P.luft;
      y += luecke;
      var fahne = y >= naechsteFahne;
      var breit = fahne ? 120 : spanne(64 - z * 8, 104 - z * 14) * P.schmal + sanft * 34;
      if (r() < 0.28) seite = -seite;
      var alt = mitte, gefunden = false;
      for (var versuch = 0; versuch < 14 && !gefunden; versuch++) {
        if (versuch === 7) seite = -seite;
        var schub = spanne(40, Math.max(70, 205 - luecke / P.luft));
        mitte = Math.max(breit / 2 + 6, Math.min(W - breit / 2 - 6, alt + seite * schub));
        gefunden = deckelfrei(feste, mitte - breit / 2, mitte + breit / 2, y);
      }
      if (!gefunden && ++fehl < 6) { y -= luecke; continue; }
      fehl = 0;
      var p = { x0: mitte - breit / 2, y0: y - 12, x1: mitte + breit / 2, y1: y, art: 'stein' };
      if (fahne) {
        p.art = 'fahne';
        fahnen.push({ x: mitte, y: y });
        naechsteFahne = y + (y < 500 ? spanne(150, 190) : y < 1500 ? spanne(250, 310) : spanne(380, 470));
      } else if (z >= P.kekszone && y > P.keksAb && r() < P.keks) {
        p.art = 'broesel';
      } else if (y > 320 && r() < 0.22 + z * 0.12 + P.stachel && breit > P.abBreite) {
        var frei = Math.max(28, breit * spanne(0.35, 0.55));
        if (r() < 0.5) dornen.push({ x0: p.x0, y0: y, x1: p.x1 - frei, y1: y + 7 });
        else dornen.push({ x0: p.x0 + frei, y0: y, x1: p.x1, y1: y + 7 });
      }
      feste.push(p);
      letzte = p;

      if (y > 320 && r() < 0.18 + z * 0.1 && !fahne) {
        var gb = spanne(30, 46);
        var gx = mitte > W / 2 ? spanne(gb / 2 + 4, W / 2 - 60) : spanne(W / 2 + 60, W - gb / 2 - 4);
        var gy = y + spanne(-30, 30);
        if (deckelfrei(feste, gx - gb / 2, gx + gb / 2, gy)) {
          feste.push({ x0: gx - gb / 2, y0: gy - 10, x1: gx + gb / 2, y1: gy, art: 'stein' });
          dornen.push({ x0: gx - gb / 2, y0: gy, x1: gx + gb / 2, y1: gy + 7 });
        }
      }
    }

    var kopf = letzte.y1 + 72, km = (letzte.x0 + letzte.x1) / 2 > W / 2 ? 92 : W - 92;
    var raus = feste.filter(function (b) { return b !== letzte && b.y1 >= letzte.y1 - 20 && b.x1 >= km - 80 && b.x0 <= km + 80; });
    feste = feste.filter(function (b) { return raus.indexOf(b) < 0; });
    dornen = dornen.filter(function (d) { return !raus.some(function (b) { return d.y0 === b.y1 && d.x0 >= b.x0 - 0.1 && d.x1 <= b.x1 + 0.1; }); });
    feste.push({ x0: km - 80, y0: kopf - 14, x1: km + 80, y1: kopf, art: 'krone' });

    for (var wy = 700; wy < HOCH - 300; wy += spanne(160, 420)) {
      var zz = zoneVon(wy);
      if (r() > 0.35 + zz * 0.18 + P.wand) continue;
      var lang = spanne(70, 150 + zz * 40);
      var nahFahne = fahnen.some(function (f) { return Math.abs(f.y - wy - lang / 2) < lang / 2 + 40; });
      if (nahFahne) continue;
      if (r() < 0.5) dornen.push({ x0: 0, y0: wy, x1: 7, y1: wy + lang, wand: -1 });
      else dornen.push({ x0: W - 7, y0: wy, x1: W, y1: wy + lang, wand: 1 });
      wy += lang;
    }

    var wandernd = inBewegung(feste, dornen, letzte, zufall(tagesSaat(tag) ^ 0x5eed), P);

    var dinge = seltenes(feste, dornen, kopf, zufall(tagesSaat(tag) ^ 0xf11be4));

    return { tag: tag, feste: feste, dornen: dornen, fahnen: fahnen, koerper: [], kopf: kopf, schwer: P.schwer, farbe: P.farbe, wandernd: wandernd, dinge: dinge };
  }

  function inBewegung(feste, dornen, letzte, r, P) {
    var liste = [], quer = r() < 0.5;
    feste.forEach(function (b) {
      if (b.art !== 'stein' || b === letzte || b.y1 < P.fahrtAb || r() > P.fahrt) return;
      if (dornen.some(function (d) { return !d.wand && d.y0 === b.y1 && d.x0 >= b.x0 - 0.1 && d.x1 <= b.x1 + 0.1; })) return;
      var platz = Math.min(b.x0 - 22, W - 22 - b.x1);
      if (platz < 0) return;
      var senkrecht = !quer, weit;
      quer = !quer;
      if (senkrecht) weit = 18 + r() * 14;
      else {
        feste.forEach(function (o) {
          if (o === b || o.art === 'boden' || o.art === 'start' || Math.abs(o.y1 - b.y1) >= 44) return;
          platz = Math.min(platz, Math.max(o.x0 - b.x1, b.x0 - o.x1) - 6);
        });
        weit = Math.min(platz, 34 + r() * 36);
        if (weit < 16) return;
      }
      b.weg_x = senkrecht ? 0 : weit;
      b.weg_y = senkrecht ? weit : 0;
      b.takt = 3.6 + r() * 2.8;
      b.versatz = r() * Math.PI * 2;
      b.heim = { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1 };
      b.art = senkrecht ? 'lift' : 'gleiter';
      b.dx = b.dy = 0;
      liste.push(b);
    });
    return liste;
  }

  function ruhig(b, dornen) {
    return (b.art === 'stein' || b.art === 'fahne') && !dornen.some(function (d) { return !d.wand && d.y0 === b.y1 && d.x0 >= b.x0 - 0.1 && d.x1 <= b.x1 + 0.1; });
  }

  function luftig(feste, dornen, x, y, rand) {
    var frei = function (b) {
      var h = b.heim || b, qx = b.weg_x || 0, qy = b.weg_y || 0;
      var nx = Math.max(h.x0 - qx, Math.min(x, h.x1 + qx)), ny = Math.max(h.y0 - qy, Math.min(y, h.y1 + qy));
      return Math.hypot(x - nx, y - ny) > rand;
    };
    return feste.every(frei) && dornen.every(frei);
  }

  function seltenes(feste, dornen, kopf, r) {
    var liste = [], sockel = feste.filter(function (b) { return ruhig(b, dornen); });
    var aus = function (l) { return l[Math.floor(r() * l.length)]; };
    var zwischen = function (von, bis) { return sockel.filter(function (b) { return b.y1 >= von && b.y1 < bis; }); };

    [[380, 900], [1600, 2400], [2900, 3600]].forEach(function (band) {
      var start = zwischen(band[0], band[1]);
      for (var n = 0; n < 12 && start.length; n++) {
        var besetzt = function (q) { return liste.some(function (k) { return k.ziel === q || k.sockel === q; }); };
        var p = aus(start), hin = zwischen(p.y1 + 500, Math.min(p.y1 + 1400, kopf - 300)).filter(function (q) { return !besetzt(q); });
        if (besetzt(p)) continue;
        if (!hin.length) continue;
        var x = p.x0 + 14 + r() * Math.max(0, p.x1 - p.x0 - 28);
        liste.push({ art: 'kanone', x: x, y: p.y1 + 11, r: 12, ziel: aus(hin), sockel: p, ab: 0 });
        return;
      }
    });

    var haufen = function (art, von, bis, anzahl, radius, rand) {
      for (var n = 0; n < 60; n++) {
        var mx = 70 + r() * (W - 140), my = von + r() * (bis - von), teile = [];
        for (var i = 0; i < anzahl * 3 && teile.length < anzahl; i++) {
          var x = mx + (r() - 0.5) * 130, y = my + (r() - 0.5) * 90;
          if (x < 30 || x > W - 30 || !luftig(feste, dornen, x, y, rand)) continue;
          if (teile.concat(liste).some(function (o) { return Math.hypot(o.x - x, o.y - y) < 46; })) continue;
          teile.push({ art: art, x: x, y: y, r: radius, ab: 0 });
        }
        if (teile.length === anzahl) { liste.push.apply(liste, teile); return; }
      }
    };
    haufen('pilz', 500, 1500, 3, 11, 34);
    haufen('pilz', 2000, 3000, 3, 11, 34);
    haufen('pilz', 3300, 4300, 3, 11, 34);
    haufen('stern', 700, 1900, 1, 9, 30);
    haufen('stern', 2600, 4200, 1, 9, 30);
    return liste;
  }

  function fliegt(f, dt, uhr) {
    var fl = f.flug;
    fl.t += dt;
    if (fl.t < fl.zuend) return { flug: 'laedt' };
    var erst = !fl.los;
    fl.los = true;
    var p = Math.min(1, (fl.t - fl.zuend) / fl.dauer), s = p * p * (3 - 2 * p), z = fl.ziel;
    var tx = (z.x0 + z.x1) / 2, ty = z.y1 + R + 34;
    f.x = fl.x0 + (tx - fl.x0) * s;
    f.y = fl.y0 + (ty - fl.y0) * (1 - (1 - p) * (1 - p));
    f.ang += dt * 14;
    if (p >= 1) { f.flug = null; f.vx = 0; f.vy = 0; f.luft = 0; return { flug: 'aus', hoch: ty - fl.y0 }; }
    return { flug: erst ? 'knall' : 'fliegt' };
  }

  function beruehrt(turm, f, uhr, ergebnis) {
    for (var i = 0; i < turm.dinge.length; i++) {
      var d = turm.dinge[i];
      if (uhr < d.ab) continue;
      var dx = f.x - d.x, dy = f.y - d.y, nah = R + d.r;
      if (dx * dx + dy * dy >= nah * nah) continue;
      if (d.art === 'kanone') {
        d.ab = uhr + 8;
        f.steht = null; f.roll = null; f.seil = null; f.vx = f.vy = 0;
        f.x = d.x; f.y = d.y;
        f.flug = { t: 0, zuend: 0.7, dauer: 0.9 + (d.ziel.y1 - d.y) / 1700, x0: d.x, y0: d.y, ziel: d.ziel };
      } else if (d.art === 'pilz') {
        var l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
        d.ab = uhr + 0.18;
        f.x = d.x + ux * nah; f.y = d.y + uy * nah;
        f.vx = ux * 340 * T;
        f.vy = Math.max(uy * 340 * T, 250 * T);
        f.steht = null; f.roll = null; f.seil = null;
      } else {
        d.ab = uhr + 30;
        f.mond = uhr + 12;
        f.doppelAb = uhr;
      }
      ergebnis.ding = d;
      return;
    }
  }

  function bewege(turm, sek) {
    for (var i = 0; i < turm.wandernd.length; i++) {
      var b = turm.wandernd[i], w = Math.sin(sek / b.takt * Math.PI * 2 + b.versatz);
      var x = b.heim.x0 + b.weg_x * w, y = b.heim.y0 + b.weg_y * w;
      b.dx = x - b.x0; b.dy = y - b.y0;
      b.x0 = x; b.y0 = y;
      b.x1 = b.heim.x1 + b.weg_x * w; b.y1 = b.heim.y1 + b.weg_y * w;
    }
  }

  function mitnehmen(f) {
    var s = f.steht;
    if (s && s.heim) {
      f.x = Math.max(R, Math.min(W - R, f.x + s.dx));
      f.y += s.dy;
      if (f.roll) f.roll.x0 += s.dx;
    }
    if (f.seil && f.seil.box.heim) { f.seil.ax += f.seil.box.dx; f.seil.ay += f.seil.box.dy; }
  }

  function doppelsprung(f, a, uhr) {
    var r = regeln.doppel;
    if (!r.an || f.tot || f.steht || uhr < f.doppelAb) return false;
    f.seil = null;
    f.vx = a.vx; f.vy = a.vy; f.luft = 0;
    f.doppelAb = uhr + r.abkling;
    return true;
  }

  function koerperRechteck(k) {
    return { x0: k.x - 11, y0: k.y - 6, x1: k.x + 11, y1: k.y + 6, art: 'koerper', ref: k };
  }

  function neuerKoerper(turm, x, y, name, farbe, zeit, supporter) {
    var k = { x: Math.max(4, Math.min(W - 4, x)), y: y, n: name || '?', h: farbe || 0, t: zeit || Date.now(), s: supporter ? 1 : 0 };
    k.box = koerperRechteck(k);
    turm.koerper.push(k);
    var f = Math.floor(k.y / 100);
    (turm.faecher[f] || (turm.faecher[f] = [])).push(k);
    return k;
  }

  function sortiere(turm) {
    turm.faecher = {};
    var alt = turm.koerper;
    turm.koerper = [];
    alt.forEach(function (k) { neuerKoerper(turm, k.x, k.y, k.n, k.h, k.t, k.s); });
  }

  function figur(x, y) {
    return { x: x, y: y, vx: 0, vy: 0, steht: null, tot: false, luft: 0, broesel: null, seil: null, ladungen: regeln.seil.ladungen, bereit: 0, roll: null, ang: 0, doppelAb: 0, flug: null, mond: 0, bremse: false };
  }

  function stoss(f, b, ergebnis) {
    var nx = Math.max(b.x0, Math.min(f.x, b.x1)), ny = Math.max(b.y0, Math.min(f.y, b.y1));
    var dx = f.x - nx, dy = f.y - ny, d2 = dx * dx + dy * dy;
    if (d2 >= R * R) return;
    var d = Math.sqrt(d2), ux, uy;
    if (d < 1e-4) {
      var oben = b.y1 - f.y, unten = f.y - b.y0, li = f.x - b.x0, re = b.x1 - f.x;
      var m = Math.min(oben, unten, li, re);
      ux = m === li ? -1 : m === re ? 1 : 0;
      uy = m === oben ? 1 : m === unten ? -1 : 0;
      d = 0;
    } else { ux = dx / d; uy = dy / d; }
    f.x += ux * (R - d);
    f.y += uy * (R - d);
    var vn = f.vx * ux + f.vy * uy;
    if (uy > 0.72 && f.vy <= 20 * T) {
      f.vy = 0;
      ergebnis.boden = b;
    } else if (vn < 0) {
      var prall = 1.5;
      f.vx -= ux * vn * prall;
      f.vy -= uy * vn * prall;
      ergebnis.prall = Math.max(ergebnis.prall || 0, -vn);
    }
  }

  function nahsteBox(turm, x, y, toleranz) {
    var best = null, bd = toleranz * toleranz;
    var pruefe = function (b) {
      if (b.weg || b.art === 'boden') return;
      var nx = Math.max(b.x0, Math.min(x, b.x1)), ny = Math.max(b.y0, Math.min(y, b.y1));
      var d = (x - nx) * (x - nx) + (y - ny) * (y - ny);
      if (d <= bd) { bd = d; best = { box: b, x: nx, y: ny }; }
    };
    turm.feste.forEach(function (b) { if (b.y1 > y - 60 && b.y0 < y + 60) pruefe(b); });
    var fa = Math.floor(y / 100);
    for (var j = fa - 1; j <= fa + 1; j++) (turm.faecher[j] || []).forEach(function (k) { pruefe(k.box); });
    return best;
  }

  function seilWerfen(turm, f, x, y, uhr) {
    var r = regeln.seil;
    if (!r.an) return { ok: false, grund: 'aus' };
    if (f.tot || f.steht) return { ok: false, grund: 'boden' };
    if (f.seil) return { ok: false, grund: 'schon' };
    if (f.ladungen <= 0) return { ok: false, grund: 'leer' };
    if (uhr < f.bereit) return { ok: false, grund: 'pause' };
    if (f.y < r.minHoehe) return { ok: false, grund: 'zu_tief' };
    var z = nahsteBox(turm, x, y, 18);
    if (!z) return { ok: false, grund: 'kein_ziel' };
    if (z.y < f.y - 4) return { ok: false, grund: 'unten' };
    var d = Math.hypot(f.x - z.x, f.y - z.y);
    if (d > r.reichweite) return { ok: false, grund: 'weit' };
    f.seil = { ax: z.x, ay: z.y, l: Math.max(26, d), box: z.box };
    f.ladungen--;
    return { ok: true, ax: z.x, ay: z.y };
  }

  function seilLoesen(f, uhr) {
    if (!f.seil) return false;
    f.seil = null;
    f.bereit = (uhr || 0) + regeln.seil.abkling;
    return true;
  }

  function aufraeumen(turm, jetzt) {
    var leben = regeln.koerperLeben;
    if (!(leben > 0)) return 0;
    var bleibt = [], weg = 0;
    turm.koerper.forEach(function (k) {
      if (jetzt - k.t > leben) { k.box.weg = true; weg++; } else bleibt.push(k);
    });
    if (!weg) return 0;
    turm.koerper = bleibt;
    turm.faecher = {};
    bleibt.forEach(function (k) { var i = Math.floor(k.y / 100); (turm.faecher[i] || (turm.faecher[i] = [])).push(k); });
    return weg;
  }

  function restzeit(k, jetzt) {
    return regeln.koerperLeben > 0 ? k.t + regeln.koerperLeben - jetzt : Infinity;
  }

  function trifft(f, d) {
    var nx = Math.max(d.x0 + 1.5, Math.min(f.x, d.x1 - 1.5)), ny = Math.max(d.y0, Math.min(f.y, d.y1 - 1.5));
    var dx = f.x - nx, dy = f.y - ny;
    return dx * dx + dy * dy < (R - 1.5) * (R - 1.5);
  }

  function schritt(turm, f, dt, uhr) {
    if (f.tot) return null;
    if (f.flug) return fliegt(f, dt, uhr);
    var ergebnis = {};
    mitnehmen(f);
    if (f.roll && !f.steht) f.roll = null;
    if (f.roll) {
      var ro = f.roll, sb = f.steht;
      if (sb.weg) { f.roll = null; f.steht = null; }
      else {
        ro.t += dt;
        var th = Math.min(1, ro.t / KIPP) * Math.PI / 2, c = Math.cos(th), sn = Math.sin(th);
        f.x = ro.x0 + ro.dir * (R + R * (sn - c));
        f.y = sb.y1 + R * (sn + c);
        f.ang = ro.ang0 + ro.dir * th;
        if (f.x < sb.x0 || f.x > sb.x1) {
          f.roll = null; f.steht = null;
          f.vx = ro.dir * 70 * T; f.vy = 0;
        } else if (ro.t >= KIPP) {
          f.x = ro.x0 + ro.dir * 2 * R;
          f.y = sb.y1 + R;
          f.ang = ro.ang0 + ro.dir * Math.PI / 2;
          if (--ro.n <= 0) f.roll = null;
          else { ro.t = 0; ro.x0 = f.x; ro.ang0 = f.ang; }
        }
        if (f.roll) {
          for (var q = 0; q < turm.dornen.length; q++) {
            var dd = turm.dornen[q];
            if (dd.y1 < f.y - 20 || dd.y0 > f.y + 20 || !trifft(f, dd) || sb.art === 'koerper') continue;
            f.tot = true; ergebnis.tod = dd; f.roll = null;
            return ergebnis;
          }
          return ergebnis;
        }
      }
    }
    if (!f.steht) {
      f.vy -= G * dt * turm.schwer * (uhr < f.mond ? 0.45 : 1);
      if (turm.wind) f.vx += turm.wind * dt;
      f.luft += dt;
    }
    f.x += f.vx * dt;
    f.y += f.vy * dt;

    if (f.x < R) { f.x = R; if (f.vx < 0) { ergebnis.prall = -f.vx; f.vx = -f.vx * 0.55; } }
    if (f.x > W - R) { f.x = W - R; if (f.vx > 0) { ergebnis.prall = f.vx; f.vx = -f.vx * 0.55; } }

    if (f.seil) {
      var sl = f.seil;
      if (sl.box.weg) { f.seil = null; f.bereit = uhr + regeln.seil.abkling; ergebnis.seilab = true; }
      else {
        sl.l = Math.max(26, sl.l - regeln.seil.einholen * dt);
        var sx = f.x - sl.ax, sy = f.y - sl.ay, sd = Math.sqrt(sx * sx + sy * sy);
        if (sd > sl.l && sd > 1e-4) {
          var ux = sx / sd, uy = sy / sd;
          f.x = sl.ax + ux * sl.l;
          f.y = sl.ay + uy * sl.l;
          var vr = f.vx * ux + f.vy * uy;
          if (vr > 0) { f.vx -= vr * ux; f.vy -= vr * uy; }
        }
      }
    }

    var lo = f.y - 60, hi = f.y + 60;
    for (var i = 0; i < turm.feste.length; i++) {
      var b = turm.feste[i];
      if (b.y1 < lo || b.y0 > hi || b.weg) continue;
      stoss(f, b, ergebnis);
    }
    var fa = Math.floor(f.y / 100);
    for (var j = fa - 1; j <= fa + 1; j++) {
      var fach = turm.faecher[j];
      if (!fach) continue;
      for (var q = 0; q < fach.length; q++) stoss(f, fach[q].box, ergebnis);
    }

    if (ergebnis.boden) {
      if (f.seil) { f.seil = null; f.bereit = uhr + regeln.seil.abkling; ergebnis.seilab = true; }
      var neu = !f.steht;
      f.steht = ergebnis.boden;
      var vh = f.vx;
      f.vx = 0;
      if (neu) {
        ergebnis.landung = f.luft; f.luft = 0;
        var av = Math.abs(vh);
        if (av >= 60 && !f.bremse) {
          var viertel = Math.PI / 2;
          f.roll = { dir: vh > 0 ? 1 : -1, n: av < 200 ? 1 : av < 400 ? 2 : 3, t: 0, x0: f.x, ang0: Math.round(f.ang / viertel) * viertel };
          f.ang = f.roll.ang0;
        }
      }
      if (f.steht.art === 'broesel' && !f.steht.ab) f.steht.ab = uhr + 1.55;
    } else if (f.steht) {
      var s = f.steht;
      var drauf = !s.weg && f.x + R * 0.6 > s.x0 && f.x - R * 0.6 < s.x1 && Math.abs(f.y - R - s.y1) < 1.5;
      if (!drauf) f.steht = null;
      else f.y = s.y1 + R;
    }

    beruehrt(turm, f, uhr, ergebnis);
    if (f.flug) return ergebnis;

    for (var k = 0; k < turm.dornen.length; k++) {
      var d = turm.dornen[k];
      if (d.y1 < f.y - 20 || d.y0 > f.y + 20) continue;
      if (!trifft(f, d) || (f.steht && f.steht.art === 'koerper')) continue;
      f.tot = true;
      ergebnis.tod = d;
      break;
    }
    return ergebnis;
  }

  function broeselUhr(turm, uhr) {
    for (var i = 0; i < turm.feste.length; i++) {
      var b = turm.feste[i];
      if (b.art !== 'broesel' || !b.ab) continue;
      if (!b.weg && uhr >= b.ab) { b.weg = true; b.zurueck = uhr + 3; }
      else if (b.weg && uhr >= b.zurueck) { b.weg = false; b.ab = 0; }
    }
  }

  function abschuss(dx, dy) {
    var l = Math.sqrt(dx * dx + dy * dy);
    if (l < 10) return null;
    var k = Math.min(l, ZUG) / ZUG;
    return { vx: dx / l * k * VMAX, vy: dy / l * k * VMAX, kraft: k };
  }

  function fahneUnter(turm, y) {
    var best = turm.fahnen[0];
    for (var i = 0; i < turm.fahnen.length; i++) if (turm.fahnen[i].y <= y + 4 && turm.fahnen[i].y > best.y) best = turm.fahnen[i];
    return best;
  }

  function bots(turm, anzahl, saat) {
    var r = zufall(saat || 7);
    var dt = 1 / 120, tote = 0, oben = 0;
    for (var b = 0; b < anzahl; b++) {
      var fa = turm.fahnen[Math.floor(Math.pow(r(), 1.6) * turm.fahnen.length)];
      var f = figur(fa.x + (r() - 0.5) * 60, fa.y + R);
      f.steht = null;
      for (var spr = 0; spr < 14 && !f.tot; spr++) {
        var ziel = null;
        for (var n = 0; n < 6 && !ziel; n++) {
          var t = turm.feste[Math.floor(r() * turm.feste.length)];
          if (t.y1 > f.y + 15 && t.y1 < f.y + 170 && !t.weg) ziel = t;
        }
        var zx = ziel ? (ziel.x0 + ziel.x1) / 2 - f.x : (r() - 0.5) * 300;
        var w = Math.atan2(150, zx * 1.15) + (r() - 0.5) * 0.5;
        var a = abschuss(Math.cos(w) * 120, Math.sin(w) * 120 * (0.75 + r() * 0.3));
        f.vx = a.vx; f.vy = a.vy; f.steht = null;
        for (var s = 0; s < 600; s++) {
          var e = schritt(turm, f, dt, 0);
          if (f.tot || (f.steht && s > 2)) break;
        }
        if (f.y > oben) oben = f.y;
      }
      if (f.tot) { neuerKoerper(turm, f.x, f.y, 'bot', Math.floor(r() * 360), Date.now() - Math.floor(r() * 3600e3)); tote++; }
    }
    return { tote: tote, oben: oben };
  }

  return {
    tuerme: tuerme,
    W: W, HOCH: HOCH, R: R, T: T, G: G, VMAX: VMAX, ZUG: ZUG,
    baueTurm: function (tag) { var t = baueTurm(tag); t.faecher = {}; return t; },
    neuerKoerper: neuerKoerper, sortiere: sortiere, figur: figur, schritt: schritt,
    regeln: regeln, regelnSetzen: regelnSetzen, seilWerfen: seilWerfen, seilLoesen: seilLoesen, aufraeumen: aufraeumen, restzeit: restzeit,
    broeselUhr: broeselUhr, bewege: bewege, doppelsprung: doppelsprung, abschuss: abschuss, fahneUnter: fahneUnter, bots: bots, zoneVon: zoneVon, zufall: zufall
  };
})();
if (typeof module !== 'undefined') module.exports = Stapel;
