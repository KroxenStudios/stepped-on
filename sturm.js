var Sturm = (function () {
  var STEIGEN = 17, ABSTAND = 300, NEBELWEITE = 88;
  var lage = null, glut = null, mit = null, offen = null;

  function ruhe(turm, grund) {
    turm.wind = 0;
    turm.schwer = grund;
    glut = null;
  }

  function takt(c) {
    if (turm_grund === null) turm_grund = c.turm.schwer;
    lage = c.an ? Ereignis.lage(c.ms) : null;
    ruhe(c.turm, turm_grund);
    if (offen && (!lage || !lage.an || lage.slot !== offen)) {
      c.ueberstanden(offen);
      offen = null;
    }
    if (!lage || !lage.an) { mit = null; return false; }
    if (lage.art === 'wind') c.turm.wind = Ereignis.boe(lage.seit);
    else if (lage.art === 'mond') c.turm.schwer = turm_grund * 0.55;
    else if (lage.art === 'lava') {
      if (!mit || mit.slot !== lage.slot) mit = { slot: lage.slot, y: c.fahne - ABSTAND };
      mit.y = Math.max(mit.y + STEIGEN * c.dt, c.fahne - ABSTAND - 200);
      glut = mit.y;
      return !c.f.tot && !c.f.flug && c.f.y - 9 < glut;
    }
    return false;
  }
  var turm_grund = null;

  function gesprungen() { if (lage && lage.an) offen = lage.slot; }
  function verbrannt(fahne) { if (mit) mit.y = fahne - ABSTAND; }

  function text(t) {
    if (!lage) return '';
    var s = Math.ceil(lage.rest / 1000), uhrzeit = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    if (lage.an) return t(lage.info.name) + ' ' + uhrzeit + (lage.art === 'wind' ? (Ereignis.boe(lage.seit) > 0 ? '  \u00bb' : '  \u00ab') : '');
    return s <= 240 ? t('{0} in {1}', t(lage.info.name), uhrzeit) : '';
  }

  function male(z, f) {
    if (!lage || !lage.an) return;
    var g = z.g;
    if (glut !== null) {
      var oben = z.welt(0, glut)[1];
      if (oben < z.hoehe) {
        g.fillStyle = 'rgba(255,96,32,0.82)';
        g.beginPath(); g.moveTo(0, z.hoehe);
        for (var x = 0; x <= 360; x += 12) g.lineTo(x * z.px, oben + Math.sin(x / 26 + lage.seit * 4) * 3 * z.px);
        g.lineTo(z.breite, z.hoehe); g.fill();
      }
    } else if (lage.art === 'nebel') {
      var p = z.welt(f.x, f.y), dick = g.createRadialGradient(p[0], p[1], NEBELWEITE * 0.6 * z.px, p[0], p[1], NEBELWEITE * 1.9 * z.px);
      dick.addColorStop(0, 'rgba(178,184,204,0)');
      dick.addColorStop(1, 'rgba(178,184,204,0.96)');
      g.fillStyle = dick;
      g.fillRect(0, 0, z.breite, z.hoehe);
    } else if (lage.art === 'wind') {
      var w = Ereignis.boe(lage.seit);
      g.strokeStyle = 'rgba(190,225,255,' + Math.min(0.5, Math.abs(w) / 380) + ')';
      g.lineWidth = z.dpr;
      g.beginPath();
      for (var i = 0; i < 22; i++) {
        var sx = ((i * 137 + lage.seit * w * 2.4) % 360 + 360) % 360, sy = (i * 211 % 97) / 97 * z.hoehe;
        g.moveTo(sx * z.px, sy); g.lineTo((sx - w / 9) * z.px, sy);
      }
      g.stroke();
    }
  }

  return { takt: takt, text: text, male: male, gesprungen: gesprungen, verbrannt: verbrannt, info: function () { return lage; } };
})();
