var Ereignis = (function () {
  var TAKT = 900000, DAUER = 150000;
  var arten = {
    wind: { name: 'Sturm', farbe: '#9fd8ff' },
    nebel: { name: 'Nebel', farbe: '#d6d9e6' },
    lava: { name: 'Lava', farbe: '#ff8a4d' },
    mond: { name: 'Mondnacht', farbe: '#c9b8ff' }
  };
  var reihe = Object.keys(arten);

  function artVon(slot) {
    var h = Math.imul(slot ^ 0x2c1b3c6d, 0x297a2d39) >>> 0;
    var jetzt = ((h ^ (h >>> 15)) >>> 0) % reihe.length;
    var v = Math.imul((slot - 1) ^ 0x2c1b3c6d, 0x297a2d39) >>> 0;
    if (((v ^ (v >>> 15)) >>> 0) % reihe.length === jetzt) jetzt = (jetzt + 1) % reihe.length;
    return reihe[jetzt];
  }

  function lage(ms) {
    var slot = Math.floor(ms / TAKT), drin = ms - slot * TAKT, an = drin < DAUER;
    var welche = artVon(an ? slot : slot + 1);
    return { an: an, slot: slot, art: welche, info: arten[welche], seit: drin / 1000, rest: an ? DAUER - drin : TAKT - drin };
  }

  function boe(sek) {
    var takt = Math.floor(sek / 9), teil = sek / 9 - takt;
    var richtung = takt % 2 ? -1 : 1;
    return richtung * Math.sin(Math.min(1, teil) * Math.PI) * 230;
  }

  return { TAKT: TAKT, DAUER: DAUER, arten: arten, lage: lage, boe: boe };
})();
if (typeof module !== 'undefined') module.exports = Ereignis;
