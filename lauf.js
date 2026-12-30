var Lauf = (function () {
  var TAKT = 1 / 120, LIEGEZEIT = 0.6, SPIEL = 14, SCHRITTE_MAX = 120 * 1800, ARBEIT_MAX = 90000;
  var SPRUNG = 0, DOPPEL = 1, SEIL = 2, LOS = 3, BREMSE = 4, ZURUECK = 5, ROLLSTOPP = 6;

  function beiFahne(turm, fa, x, y) {
    return turm.fahnen.some(function (q) { return Math.abs(q.x - x) < 34 && y > q.y - 14 && y < q.y + 44; });
  }

  function nachspiel(S, turm, ereignisse) {
    if (!Array.isArray(ereignisse) || !ereignisse.length || ereignisse.length > 6000) return { gut: false, grund: 'form' };
    var f = S.figur(S.W / 2, S.R), fahne = turm.fahnen[0], n = 0, i = 0, tot = -1, arbeit = 0, bremse = false;

    var liegen = function (y) { S.neuerKoerper(turm, f.x, y, 'du', 0, 1); };
    var aufstehen = function () {
      var warten = f.doppelAb;
      f = S.figur(fahne.x, fahne.y + S.R + 1);
      f.doppelAb = warten;
      tot = -1;
    };
    var nahebei = function (e) { return Math.hypot(f.x - e[2], f.y - e[3]) < SPIEL; };

    var tu = function (e) {
      var art = e[1];
      if (art === SPRUNG) {
        if (!f.steht || f.roll || !nahebei(e)) return false;
        f.x = e[2]; f.y = e[3];
        var v = Math.hypot(e[4], e[5]);
        if (v > S.VMAX + 1) return false;
        f.vx = e[4]; f.vy = e[5]; f.steht = null; f.luft = 0;
      } else if (art === DOPPEL) {
        if (!nahebei(e) || Math.hypot(e[4], e[5]) > S.VMAX + 1) return false;
        if (!S.doppelsprung(f, { vx: e[4], vy: e[5] }, n * TAKT)) return false;
        f.x = e[2]; f.y = e[3];
      } else if (art === SEIL) S.seilWerfen(turm, f, e[2], e[3], n * TAKT);
      else if (art === LOS) S.seilLoesen(f, n * TAKT);
      else if (art === BREMSE) bremse = !!e[2];
      else if (art === ZURUECK) {
        if (f.tot || f.flug) return true;
        if (!beiFahne(turm, fahne, f.x, f.y)) liegen(f.steht ? f.y - 3 : f.y);
        aufstehen();
      } else if (art === ROLLSTOPP) { if (f.roll) f.roll.n = 1; }
      return true;
    };

    while (n < SCHRITTE_MAX) {
      while (i < ereignisse.length && ereignisse[i][0] <= n) {
        var e = ereignisse[i++];
        if (!Array.isArray(e) || !e.every(Number.isFinite)) return { gut: false, grund: 'form' };
        if (!tu(e)) return { gut: false, grund: 'abweichung', bei: i - 1 };
      }
      var sb = f.steht;
      if (sb && !f.roll && !f.tot && !sb.heim && sb.art !== 'broesel' && !turm.feste.some(function (b) { return b.ab; })) {
        if (i >= ereignisse.length) break;
        if (ereignisse[i][0] > n + 1) { n = ereignisse[i][0]; continue; }
      }
      n++;
      var uhr = n * TAKT;
      S.bewege(turm, uhr);
      S.broeselUhr(turm, uhr);
      if (f.tot) {
        if (uhr - tot > LIEGEZEIT) aufstehen();
        continue;
      }
      if (++arbeit > ARBEIT_MAX) return { gut: false, grund: 'zu_lang' };
      f.bremse = bremse;
      var was = S.schritt(turm, f, TAKT, uhr);
      if (!was) continue;
      if (was.tod) { liegen(f.y); tot = uhr; continue; }
      if (was.landung !== undefined && f.steht) {
        if (f.steht.art === 'krone') return { gut: true, schritte: n };
        if (f.steht.art === 'fahne') {
          var deck = f.steht.y1;
          turm.fahnen.forEach(function (q) { if (Math.abs(q.y - deck) < 1.5 && q.y > fahne.y) fahne = q; });
        }
      }
    }
    return { gut: false, grund: 'nicht_oben' };
  }

  return { TAKT: TAKT, SPRUNG: SPRUNG, DOPPEL: DOPPEL, SEIL: SEIL, LOS: LOS, BREMSE: BREMSE, ZURUECK: ZURUECK, ROLLSTOPP: ROLLSTOPP, nachspiel: nachspiel };
})();
if (typeof module !== 'undefined') module.exports = Lauf;
