var Bauplan = (function () {
  var W = 360, DECKE = 5800, HOECHSTENS = 220, KLEINKRAM = 60;
  var ART = ['stein', 'broesel', 'gleiter', 'lift', 'fahne', 'krone'];
  var DING = ['pilz', 'stern', 'wandlinks', 'wandrechts'];

  var ganz = function (v, von, bis) { return Number.isInteger(v) && v >= von && v <= bis; };

  function pruefe(bau) {
    if (!bau || bau.v !== 1 || !Array.isArray(bau.teile) || !Array.isArray(bau.dinge)) return 'form';
    if (bau.teile.length < 2 || bau.teile.length > HOECHSTENS || bau.dinge.length > KLEINKRAM) return 'menge';
    var kronen = 0;
    for (var i = 0; i < bau.teile.length; i++) {
      var t = bau.teile[i];
      if (!Array.isArray(t) || t.length !== 5) return 'form';
      if (!ganz(t[0], 0, 5) || !ganz(t[3], 24, 180) || !ganz(t[1], 0, W - t[3]) || !ganz(t[2], 30, DECKE) || !ganz(t[4], 0, 2)) return 'werte';
      if (t[0] === 5) kronen++;
    }
    for (var j = 0; j < bau.dinge.length; j++) {
      var d = bau.dinge[j];
      if (!Array.isArray(d) || d.length !== 3 || !ganz(d[0], 0, 3) || !ganz(d[1], 0, W) || !ganz(d[2], 40, DECKE)) return 'werte';
    }
    return kronen === 1 ? '' : 'krone';
  }

  function baue(bau, kennung) {
    var feste = [
      { x0: 0, y0: -40, x1: W / 2 - 60, y1: 0, art: 'boden' },
      { x0: W / 2 + 60, y0: -40, x1: W, y1: 0, art: 'boden' },
      { x0: W / 2 - 60, y0: -40, x1: W / 2 + 60, y1: 0, art: 'start' }
    ];
    var dornen = [{ x0: 0, y0: 0, x1: W / 2 - 60, y1: 7 }, { x0: W / 2 + 60, y0: 0, x1: W, y1: 7 }];
    var fahnen = [{ x: W / 2, y: 0 }], wandernd = [], dinge = [], kopf = 300;

    bau.teile.forEach(function (t, nr) {
      var art = ART[t[0]], x = t[1], y = t[2], breit = t[3];
      var b = { x0: x, y0: y - 12, x1: x + breit, y1: y, art: art };
      if (art === 'krone') { b.y0 = y - 14; kopf = y; }
      if (art === 'fahne') fahnen.push({ x: x + breit / 2, y: y });
      if (art === 'gleiter' || art === 'lift') {
        b.weg_x = art === 'gleiter' ? Math.max(0, Math.min(56, x, W - x - breit)) : 0;
        b.weg_y = art === 'lift' ? 26 : 0;
        b.takt = 3.6 + (nr % 5) * 0.55;
        b.versatz = (nr % 7) * 0.9;
        b.heim = { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1 };
        b.dx = b.dy = 0;
        wandernd.push(b);
      }
      if (t[4] && (art === 'stein' || art === 'fahne')) {
        var halb = Math.round(breit * 0.45);
        dornen.push(t[4] === 1 ? { x0: x, y0: y, x1: x + halb, y1: y + 7 } : { x0: x + breit - halb, y0: y, x1: x + breit, y1: y + 7 });
      }
      feste.push(b);
    });

    bau.dinge.forEach(function (d) {
      var art = DING[d[0]], x = d[1], y = d[2];
      if (art === 'wandlinks') dornen.push({ x0: 0, y0: y, x1: 7, y1: y + 90, wand: -1 });
      else if (art === 'wandrechts') dornen.push({ x0: W - 7, y0: y, x1: W, y1: y + 90, wand: 1 });
      else dinge.push({ art: art, x: x, y: y, r: art === 'pilz' ? 11 : 9, ab: 0 });
    });

    fahnen.sort(function (a, b) { return a.y - b.y; });
    return { tag: kennung, feste: feste, dornen: dornen, fahnen: fahnen, koerper: [], faecher: {}, kopf: kopf, schwer: 1, farbe: [262, 34, 14], wandernd: wandernd, dinge: dinge };
  }

  return { W: W, DECKE: DECKE, HOECHSTENS: HOECHSTENS, ART: ART, DING: DING, pruefe: pruefe, baue: baue };
})();
if (typeof module !== 'undefined') module.exports = Bauplan;
