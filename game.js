(function () {
  var S = Stapel, W = S.W, R = S.R, T_ = Sprache.t, zuschauen = false;
  var leinwand = document.getElementById('welt'), g = leinwand.getContext('2d');
  var suche = new URLSearchParams(location.search);
  var DEV = suche.has('dev');
  var API = window.STAPEL_API || '';
  var gast = false;

  var heute = new Date();
  var LEVEL = S.tuerme[suche.get('level')] ? suche.get('level') : '';
  var DATUM = suche.get('tag') || [heute.getFullYear(), String(heute.getMonth() + 1).padStart(2, '0'), String(heute.getDate()).padStart(2, '0')].join('-');
  var vorab = window.VORAB || {}, werk = vorab.werk, gegner = vorab.geist, ENTWURF = !!werk && werk.id === 'entwurf', FLUECHTIG = ENTWURF || !!gegner;
  if (gegner) { LEVEL = S.tuerme[gegner.tag] ? gegner.tag : ''; if (/^\d/.test(gegner.tag)) DATUM = gegner.tag; }
  var TAG = werk ? werk.id : LEVEL || DATUM, ENDLOS = TAG === 'endlos';
  if (werk) LEVEL = '';
  var schluessel = 'stapel:' + TAG;
  var lauf = [], schritte = 0, warBremse = false;
  function notiere(art) { if (ENTWURF && lauf.length < 6000) lauf.push([schritte, art].concat([].slice.call(arguments, 1))); }

  var ich = {
    name: '',
    farbe: +(localStorage.getItem('stapel:farbe') || Math.floor(Math.random() * 360))
  };
  localStorage.setItem('stapel:farbe', ich.farbe);

  var turm = werk ? Bauplan.baue(werk.bau, TAG) : S.baueTurm(TAG);
  var stand = !FLUECHTIG && JSON.parse(localStorage.getItem(schluessel) || 'null') || { koerper: [], rekord: 0, fails: 0, benutzt: 0, oben: null, ms: 0 };
  if (suche.get('seil') === '0') S.regelnSetzen({ seil: false });
  if (suche.has('leben')) S.regelnSetzen({ koerperLeben: +suche.get('leben') * 1000 });
  function ablegen(k) {
    var neu = S.neuerKoerper(turm, k.x, k.y, k.n, k.h, k.t, k.s);
    neu.z = k.z || k.zier || '';
    neu.sp = k.sp || k.spruch || 0;
  }
  stand.koerper.forEach(ablegen);
  Geist.start('stapel:spur:' + TAG, gegner);
  S.aufraeumen(turm, Date.now());
  var bekannt = {};
  turm.koerper.forEach(function (k) { bekannt[k.t + ':' + k.n + ':' + Math.round(k.x)] = 1; });

  function sichern() {
    if (FLUECHTIG) return;
    Geist.sichern();
    stand.koerper = turm.koerper.slice(-1500).map(function (k) { return { x: Math.round(k.x * 10) / 10, y: Math.round(k.y * 10) / 10, n: k.n, h: k.h, t: k.t, s: k.s, z: k.z, sp: k.sp }; });
    try { localStorage.setItem(schluessel, JSON.stringify(stand)); } catch (e) {}
  }

  if (turm.weiter) while (turm.fahnen.length <= (stand.fahne | 0)) turm.weiter(turm.feste[turm.feste.length - 1].y1 + 1200);
  var f = S.figur(W / 2, R), uhr = 0, kamY = 0, wackel = 0, letzteFahne = turm.fahnen[Math.min(stand.fahne | 0, turm.fahnen.length - 1)] || turm.fahnen[0], spielt = false, laeuft = 0;
  var spur = FLUECHTIG ? null : Frisch.spur();
  if (spur && spur.k !== schluessel) spur = null;
  if (spur) {
    if (turm.weiter) turm.weiter(spur.y + 2400);
    f = S.figur(spur.x, spur.y + 1);
    f.doppelAb = spur.doppel;
    kamY = spur.kam;
  }
  var zieh = null, splitter = [], meldungen = [], totSeit = -1;
  var px = 1, sichtH = 600, dpr = 1;

  function groesse() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    var b = leinwand.clientWidth, h = leinwand.clientHeight;
    leinwand.width = Math.round(b * dpr);
    leinwand.height = Math.round(h * dpr);
    px = leinwand.width / W;
    sichtH = leinwand.height / px;
  }
  window.addEventListener('resize', groesse);
  groesse();

  var ton = null;
  function piep(freq, dauer, art, laut, gleit) {
    if (!ton) return;
    var o = ton.createOscillator(), v = ton.createGain(), t = ton.currentTime;
    o.type = art || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (gleit) o.frequency.exponentialRampToValueAtTime(gleit, t + dauer);
    v.gain.setValueAtTime(laut || 0.08, t);
    v.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(v); v.connect(ton.destination);
    o.start(t); o.stop(t + dauer);
  }
  function knall() {
    if (!ton) return;
    var n = ton.sampleRate * 0.25, puf = ton.createBuffer(1, n, ton.sampleRate), d = puf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
    var q = ton.createBufferSource(), fl = ton.createBiquadFilter(), v = ton.createGain();
    q.buffer = puf; fl.type = 'lowpass'; fl.frequency.value = 900; v.gain.value = 0.35;
    q.connect(fl); fl.connect(v); v.connect(ton.destination); q.start();
    piep(220, 0.3, 'sawtooth', 0.06, 60);
  }

  function melde(text, farbe) { meldungen.push({ text: text, t: uhr, farbe: farbe || '#fff' }); if (meldungen.length > 4) meldungen.shift(); }

  function welt2bild(x, y) { return [x * px, leinwand.height - (y - kamY) * px]; }

  function weltPunkt(e) {
    var r = leinwand.getBoundingClientRect(), k = W / r.width;
    return [(e.clientX - r.left) * k, kamY + (r.bottom - e.clientY) * k];
  }

  var BREMSZEIT = 0.25, druck = { an: false, los: -9, landung: -9 };
  function gebremst() { return druck.an || uhr - druck.los <= BREMSZEIT; }
  function druckEnde() { if (druck.an) { druck.an = false; druck.los = uhr; } }
  function rollStopp() { if (f.roll && uhr - druck.landung <= BREMSZEIT) { f.roll.n = 1; notiere(Lauf.ROLLSTOPP); } }
  window.addEventListener('pointerup', druckEnde);
  window.addEventListener('pointerup', function () { if (ton && ton.state !== 'running') ton.resume().catch(function () {}); });
  window.addEventListener('pointercancel', druckEnde);
  window.addEventListener('blur', druckEnde);
  leinwand.addEventListener('pointerdown', function (e) {
    druck.an = true;
    rollStopp();
    if (!ton) { try { ton = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {} }
    if (!spielt || f.tot || f.flug || zuschauen) return;
    leinwand.setPointerCapture(e.pointerId);
    zieh = { ax: e.clientX, ay: e.clientY, bx: e.clientX, by: e.clientY, t: performance.now(), sprung: !!f.steht };
  });
  leinwand.addEventListener('pointermove', function (e) { if (zieh) { zieh.bx = e.clientX; zieh.by = e.clientY; } });

  var seilHinweis = false;
  function seilTippen(e) {
    if (f.seil) {
      S.seilLoesen(f, uhr);
      notiere(Lauf.LOS);
      piep(300, 0.08, 'triangle', 0.05, 200);
      return;
    }
    var p = weltPunkt(e), r = S.seilWerfen(turm, f, p[0], p[1], uhr);
    if (r.ok) notiere(Lauf.SEIL, p[0], p[1]);
    if (r.ok) { piep(420, 0.1, 'sawtooth', 0.04, 700); return; }
    if (r.grund === 'leer') melde(T_('seil leer, erst wieder landen'), '#ffb08a');
    else if (r.grund === 'weit') melde(T_('zu weit weg'), '#ffb08a');
    else if (r.grund === 'zu_tief') melde(T_('hier geht noch kein seil'), '#ffb08a');
  }

  function loslassen(e) {
    if (!zieh) return;
    var z = zieh; zieh = null;
    if (f.tot) return;
    if (!z.sprung) {
      var kurz = Math.hypot(z.bx - z.ax, z.by - z.ay) < 12 && performance.now() - z.t < 450;
      if (kurz) seilTippen(e);
      else nochmalSpringen(z);
      return;
    }
    if (!f.steht || f.roll) return;
    var s = W / leinwand.clientWidth;
    var a = S.abschuss((z.ax - z.bx) * s, (z.by - z.ay) * s);
    if (!a) return;
    notiere(Lauf.SPRUNG, f.x, f.y, a.vx, a.vy);
    f.vx = a.vx; f.vy = a.vy; f.steht = null; f.luft = 0;
    if (!stand.ms && !stand.fails && !stand.oben) Geist.los(wandUhr, ich.farbe);
    Sturm.gesprungen();
    piep(260 + a.kraft * 420, 0.12, 'square', 0.05, 520 + a.kraft * 500);
    if (!laeuft) {
      if (LEVEL && !turm.weiter && !stand.ms && !stand.oben && !gast) Rang.start(LEVEL);
      laeuft = performance.now() - stand.ms;
    }
    netz.punkt();
  }
  function nochmalSpringen(z) {
    var s = W / leinwand.clientWidth;
    var a = S.abschuss((z.ax - z.bx) * s, (z.by - z.ay) * s);
    if (!a || f.steht) return;
    if (!S.doppelsprung(f, a, uhr)) { melde(T_('doppelsprung in {0} s', Math.ceil(f.doppelAb - uhr)), '#ffb08a'); return; }
    notiere(Lauf.DOPPEL, f.x, f.y, a.vx, a.vy);
    piep(520, 0.14, 'square', 0.05, 1100);
    for (var i = 0; i < 10; i++) splitter.push({ x: f.x + (Math.random() - 0.5) * 16, y: f.y - R, vx: (Math.random() - 0.5) * 120, vy: -40 - Math.random() * 60, t: uhr, h: -1, gr: 2.5 });
  }
  leinwand.addEventListener('pointerup', loslassen);
  leinwand.addEventListener('pointercancel', function () { zieh = null; });

  function vorschau() {
    if (!zieh || (!f.steht && (zieh.sprung || uhr < f.doppelAb))) return null;
    var s = W / leinwand.clientWidth;
    var a = S.abschuss((zieh.ax - zieh.bx) * s, (zieh.by - zieh.ay) * s);
    if (!a) return null;
    var pkt = [], x = f.x, y = f.y, vx = a.vx, vy = a.vy;
    for (var i = 1; i <= 9; i++) {
      var t = i * 0.028 / S.T;
      pkt.push([x + vx * t, y + vy * t - S.G * turm.schwer * t * t / 2]);
    }
    return { pkt: pkt, a: a };
  }

  function sterben(e) {
    knall();
    Effekte.aus();
    wackel = 9;
    totSeit = uhr;
    for (var i = 0; i < 26; i++) {
      var w = Math.random() * Math.PI * 2, v = 60 + Math.random() * 260;
      splitter.push({ x: f.x, y: f.y, vx: Math.cos(w) * v, vy: Math.sin(w) * v + 120, t: uhr, h: ich.farbe, gr: 2 + Math.random() * 3 });
    }
    hinterlassen(f.y);
    if (navigator.vibrate) navigator.vibrate(40);
  }

  function hinterlassen(y) {
    var k = S.neuerKoerper(turm, f.x, y, ich.name || 'du', ich.farbe, Date.now(), ich.supporter);
    var ruhm = Nachruhm.meins();
    k.z = ruhm.zier; k.sp = ruhm.spruch;
    bekannt[k.t + ':' + k.n + ':' + Math.round(k.x)] = 1;
    stand.fails++;
    sichern();
    netz.melden(k);
    hoeheMelden();
  }
  function fahnenplatz() {
    return turm.fahnen.some(function (q) { return Math.abs(q.x - f.x) < 34 && f.y > q.y - 14 && f.y < q.y + 44; });
  }

  function hoeheMelden() {
    if (turm.weiter && !gast && !DEV) Rang.hoehe(LEVEL, Math.floor(stand.rekord));
  }

  function aufstehen() {
    var fa = letzteFahne, warten = f.doppelAb;
    f = S.figur(fa.x, fa.y + R + 1);
    f.doppelAb = warten;
    serie = 0;
    gipfel = fa.y;
    totSeit = -1;
  }

  var serie = 0, gipfel = spur ? spur.y : 0, klingel = 0, klingelBis = 0;
  function funken(x, y, farbton, n, tempo) {
    for (var i = 0; i < n; i++) {
      var w = Math.random() * Math.PI * 2, v = tempo * (0.4 + Math.random());
      splitter.push({ x: x, y: y, vx: Math.cos(w) * v, vy: Math.sin(w) * v, t: uhr, h: farbton, gr: 2 + Math.random() * 3 });
    }
  }
  var feuerText = ['Feuer!', 'Doppelfeuer!', 'INFERNO!'];
  function kettenTreffer(was) {
    var neu = Effekte.treffer(was, uhr);
    if (!neu) return;
    melde(T_(feuerText[neu - 1]), neu === 3 ? '#7fd8ff' : '#ff9f43');
    piep(180 * neu, 0.35, 'sawtooth', 0.06, 420 * neu);
    wackel = Math.max(wackel, 2 + neu * 2);
  }
  function sonderbar(d) {
    if (d.art === 'pilz') kettenTreffer(d);
    if (d.art === 'kanone') {
      melde(T_('KANONE!'), '#ff9f43');
      [0, 1, 2, 3, 4].forEach(function (i) { setTimeout(function () { piep(300 + i * 140, 0.09, 'square', 0.06); }, i * 130); });
    } else if (d.art === 'pilz') {
      klingel = uhr < klingelBis ? klingel + 1 : 1;
      klingelBis = uhr + 2.5;
      wackel = Math.min(9, 3 + klingel);
      var hz = 880 * Math.pow(2, Math.min(klingel, 14) / 12);
      piep(hz, 0.16, 'square', 0.06, hz * 1.02);
      piep(hz * 1.5, 0.22, 'sine', 0.05);
      funken(d.x, d.y, 320, 12, 110);
      if (klingel > 1) melde('x' + klingel, '#ff7ad9');
    } else {
      melde(T_('Mondschwerkraft!'), '#bfe3ff');
      funken(d.x, d.y, 52, 18, 90);
      [784, 988, 1175, 1568].forEach(function (q, i) { setTimeout(function () { piep(q, 0.25, 'sine', 0.06); }, i * 90); });
    }
  }
  function flugStand(e) {
    if (e.flug === 'knall') { knall(); wackel = 14; funken(f.x, f.y, 30, 30, 220); }
    else if (e.flug === 'fliegt' && Math.random() < 0.5) splitter.push({ x: f.x + (Math.random() - 0.5) * 8, y: f.y - 8, vx: (Math.random() - 0.5) * 40, vy: -60, t: uhr, h: 20 + Math.random() * 30, gr: 3 });
    else if (e.flug === 'aus') {
      Effekte.feier(f.x, f.y, uhr, 50, '255,170,60');
      melde(T_('+{0} m', Math.round(e.hoch / 20)), '#ffe066');
      piep(1320, 0.4, 'triangle', 0.08, 1760);
    }
  }
  function dingeMalen(unten, oben) {
    turm.dinge.forEach(function (d) {
      if (d.y < unten || d.y > oben) return;
      var p = welt2bild(d.x, d.y), rad = d.r * px, da = uhr >= d.ab;
      g.save();
      g.translate(p[0], p[1]);
      if (d.art === 'kanone') {
        var voll = f.flug && !f.flug.los && Math.abs(f.x - d.x) < 1;
        if (voll) g.translate((Math.random() - 0.5) * 3 * dpr, (Math.random() - 0.5) * 3 * dpr);
        var z = d.ziel, w = Math.atan2((z.x0 + z.x1) / 2 - d.x, Math.max(120, z.y1 - d.y));
        g.rotate(w);
        g.fillStyle = voll && Math.floor(uhr * 12) % 2 ? '#ff6b3d' : '#4a4d63';
        rundeck(-rad * 0.75, -rad * 1.5, rad * 1.5, rad * 2.2, rad * 0.35);
        g.fill();
        g.fillStyle = '#ffd34d';
        g.fillRect(-rad * 0.9, -rad * 1.6, rad * 1.8, rad * 0.35);
        g.rotate(-w);
        g.fillStyle = '#2b2b3a';
        g.beginPath(); g.arc(0, rad * 0.55, rad * 0.62, 0, Math.PI * 2); g.fill();
      } else if (d.art === 'pilz') {
        var puls = da ? 1 : 1.35;
        g.fillStyle = da ? '#e8439b' : '#fff';
        g.beginPath(); g.arc(0, 0, rad * puls, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#ffd34d'; g.lineWidth = 2.5 * dpr; g.stroke();
        g.fillStyle = da ? '#fff' : '#e8439b';
        g.beginPath(); g.arc(0, 0, rad * 0.4, 0, Math.PI * 2); g.fill();
      } else if (da) {
        g.rotate(uhr * 1.6);
        g.fillStyle = '#ffe066';
        g.beginPath();
        for (var i = 0; i < 10; i++) {
          var a = i * Math.PI / 5, q = i % 2 ? rad * 0.5 : rad * 1.25;
          g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
        }
        g.fill();
      }
      g.restore();
    });
  }
  function hochgekommen(s) {
    if (s.y1 > gipfel + 8) {
      serie++;
      gipfel = s.y1;
      var ton_ = 440 * Math.pow(2, Math.min(serie, 24) / 12);
      piep(ton_, 0.1, 'triangle', 0.07, ton_ * 1.5);
      if (serie >= 3) melde(T_('{0}er Serie', serie), 'hsl(' + (40 + serie * 23) % 360 + ',90%,70%)');
    } else if (s.y1 < gipfel - 40) { serie = 0; gipfel = s.y1; }
  }
  var marke = Math.floor(stand.rekord / 10);
  function neueMarke() {
    var n = Math.floor(stand.rekord / 10);
    if (n <= marke) return;
    marke = n;
    melde(T_('{0} m, neuer Rekord', n * 10), '#9ef7b0');
    [660, 990].forEach(function (q, i) { setTimeout(function () { piep(q, 0.14, 'square', 0.05); }, i * 80); });
  }
  function nochmalVonFahne() {
    if (!spielt || zuschauen || f.tot || f.flug) return;
    notiere(Lauf.ZURUECK);
    if (!fahnenplatz()) {
      funken(f.x, f.y, ich.farbe, 14, 90);
      hinterlassen(f.steht ? f.y - 3 : f.y);
    }
    aufstehen();
    zieh = null;
    Effekte.aus();
    piep(500, 0.09, 'triangle', 0.06, 250);
  }
  document.getElementById('retry').addEventListener('click', function (e) { e.currentTarget.blur(); nochmalVonFahne(); });
  window.addEventListener('keydown', function (e) {
    if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.metaKey && e.target.tagName !== 'INPUT' && el('vorhang').hidden) nochmalVonFahne();
  });
  function nachLandung(e) {
    var s = f.steht;
    druck.landung = uhr;
    if (zieh && !zieh.sprung) {
      zieh.sprung = true;
      if (Math.hypot(zieh.bx - zieh.ax, zieh.by - zieh.ay) < 12) { zieh.ax = zieh.bx; zieh.ay = zieh.by; }
    }
    if (f.bremse && e.landung > 0.12) {
      for (var n = 0; n < 8; n++) splitter.push({ x: f.x + (n - 3.5) * 3, y: f.y - R, vx: (n - 3.5) * 28, vy: 25, t: uhr, h: -1, gr: 2.5 });
      piep(190, 0.06, 'square', 0.05, 120);
    }
    if (s.art !== 'boden' && s.art !== 'start') { hochgekommen(s); neueMarke(); kettenTreffer(s); }
    Effekte.landen(uhr, e.landung);
    if (e.landung > 0.24) {
      piep(140, 0.07, 'triangle', 0.09);
      for (var i = 0; i < 6; i++) splitter.push({ x: f.x + (Math.random() - 0.5) * 14, y: f.y - R, vx: (Math.random() - 0.5) * 80, vy: 30 + Math.random() * 40, t: uhr, h: -1, gr: 2 });
    }
    if (s.art === 'koerper' && e.landung > 0.12) {
      var k = s.ref;
      stand.benutzt++;
      if (!ENTWURF) Nachruhm.getreten(TAG, k);
      melde(k.n === (ich.name || 'du') ? T_('auf dir selbst gelandet') : T_('danke {0}', Sprache.wer(k.n)), 'hsl(' + k.h + ',80%,70%)');
      piep(660, 0.09, 'sine', 0.06, 880);
    }
    if (s.art === 'fahne' || s.art === 'krone') {
      var fa = null;
      turm.fahnen.forEach(function (q) { if (Math.abs(q.y - s.y1) < 1.5) fa = q; });
      if (fa && fa.y > letzteFahne.y) {
        letzteFahne = fa;
        var nr = turm.fahnen.indexOf(fa);
        stand.fahne = nr;
        sichern();
        Effekte.feier(fa.x, fa.y + 30, uhr, 40);
        melde(turm.weiter ? T_('Fahne {0}', nr) : T_('Fahne {0} von {1}', nr, turm.fahnen.length - 1), '#ffe066');
        hoeheMelden();
        [523, 659, 784].forEach(function (q, i) { setTimeout(function () { piep(q, 0.18, 'triangle', 0.07); }, i * 70); });
      }
    }
    var fund = ENDLOS && Wahrzeichen.zwischen((stand.gesehen || 0) * 20, s.y1);
    if (fund) {
      stand.gesehen = fund.geo;
      sichern();
      wissen(fund);
    }
    if (s.art === 'krone' && !stand.oben) {
      stand.oben = { ms: performance.now() - laeuft, fails: stand.fails, benutzt: stand.benutzt };
      sichern();
      if (LEVEL && !gast && !DEV) Rang.oben(LEVEL, function () { melde(T_('run nicht gewertet, die verbindung hat gefehlt'), '#ffb08a'); });
      Geist.oben(hoeheBei(f.y));
      abrechnen(true);
      if (!ENTWURF) Nachruhm.still('/gekroent', { tag: TAG });
      if (werk && !ENTWURF) Nachruhm.still('/werk/gespielt', { id: TAG, oben: 1 });
      if (ENTWURF) {
        try { localStorage.setItem('stapel:beweis', JSON.stringify({ bau: JSON.stringify(werk.bau), lauf: lauf })); } catch (x) {}
        spielt = false;
        setTimeout(function () { Werkstatt.hochladen(werk); }, 700);
        return;
      }
      Effekte.feier(f.x, f.y + 10, uhr, 120);
      [523, 659, 784, 1046, 1318].forEach(function (q, i) { setTimeout(function () { piep(q, 0.3, 'square', 0.05); }, i * 110); });
      setTimeout(zielBild, 900);
    }
  }

  function wissen(w) {
    zieh = null;
    druckEnde();
    spielt = false;
    el('wahrhoehe').textContent = w.m + ' m';
    el('wahrname').textContent = w[Sprache.lang];
    el('wahrtext').textContent = w.wissen[Sprache.lang];
    el('wahr').hidden = false;
    el('wahrzu').focus();
  }
  function wissenZu() {
    el('wahr').hidden = true;
    spielt = true;
  }

  var versatz = 0;
  function jetztS() { return Date.now() + versatz; }
  var takt = 1 / 120, rest = 0, vorher = performance.now(), putzUhr = 0;
  var wandUhr = 0;
  function abrechnen(erzwungen) {
    var e = Geist.abrechnen(erzwungen);
    if (!e) return;
    melde(e.besser ? T_('geist geschlagen') : T_('der geist war besser'), e.besser ? '#9ef7b0' : '#9fd8ff');
    Nachruhm.still('/duell', e);
  }
  function stuermisch(dt) {
    var frei = !FLUECHTIG && !zuschauen && (!LEVEL || ENDLOS);
    var heiss = Sturm.takt({ an: frei, ms: jetztS(), dt: dt, turm: turm, f: f, fahne: letzteFahne.y, ueberstanden: function (slot) { Nachruhm.still('/dabei', { slot: slot }); } });
    if (!heiss) return;
    f.tot = true;
    sterben();
    Sturm.verbrannt(letzteFahne.y);
  }
  function rechne(dt) {
    schritte++;
    uhr = ENTWURF ? schritte * dt : uhr + dt;
    wandUhr += dt;
    var soll = jetztS() / 1000;
    if (Math.abs(soll - wandUhr) > 0.25) wandUhr = soll;
    var fest = ENTWURF ? uhr : Geist.wanduhr();
    if (fest !== null) wandUhr = fest;
    S.bewege(turm, wandUhr);
    S.broeselUhr(turm, uhr);
    if (zuschauen) return;
    Geist.takt(f.x, f.y, hoeheBei(f.y));
    abrechnen(false);
    stuermisch(dt);
    if (f.tot) {
      if (uhr - totSeit > 0.6) aufstehen();
      return;
    }
    f.bremse = gebremst();
    if (f.bremse !== warBremse) { warBremse = f.bremse; if (ENTWURF && lauf.length < 6000) lauf.push([schritte - 1, Lauf.BREMSE, warBremse ? 1 : 0]); }
    var e = S.schritt(turm, f, dt, uhr);
    if (!e) return;
    if (e.ding) sonderbar(e.ding);
    if (e.flug) { Effekte.halten(uhr); flugStand(e); hochMerken(); return; }
    if (e.tod) { sterben(e); return; }
    if (e.landung !== undefined && f.steht) nachLandung(e);
    if (e.prall > 120) piep(90 + Math.random() * 30, 0.05, 'square', 0.04);
    hochMerken();
  }
  function hoeheBei(y) { return ENDLOS ? Wahrzeichen.meter(y) : y / 20; }
  function ortVon(m) { return ENDLOS ? Wahrzeichen.ort(m) : m * 20; }
  function zuendung(mehr) {
    melde(T_('Rakete! +{0} m', Math.round(mehr)), '#ff9f43');
    wackel = 12;
    funken(f.x, f.y - R, 30, 34, 170);
    piep(90, 0.9, 'sawtooth', 0.09, 900);
  }
  function hochMerken() {
    var m = hoeheBei(f.y);
    if (m <= stand.rekord) return;
    if (m - stand.rekord > 100) zuendung(m - stand.rekord);
    if (ENDLOS) vorbeigezogen(stand.rekord, m);
    stand.rekord = m;
  }
  function vorbeigezogen(von, bis) {
    var wer = Marken.ueberholt(von, bis);
    if (!wer.length) return;
    var erster = Marken.platz(bis) === 1;
    melde(erster ? T_('du führst den endlosen turm an') : T_('{0} überholt, platz {1}', Sprache.wer(wer[0].n), Marken.platz(bis)), erster ? '#ffd34d' : '#a9ccff');
    funken(f.x, f.y, erster ? 48 : 215, erster ? 30 : 14, 130);
    [587, 880, 1175].forEach(function (q, i) { setTimeout(function () { piep(q, 0.16, 'triangle', 0.07); }, i * 65); });
  }

  function farbeZone(y) {
    var z = [[218, 40, 16], [262, 38, 15], [16, 44, 15], [190, 50, 10]];
    var q = Math.min(2.999, Math.max(0, y / 1200 - 0.5)), i = Math.floor(q), t = q - i;
    var a = z[i], b = z[i + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  var steine = (function () {
    var r = S.zufall(99), l = [];
    for (var i = 0; i < 260; i++) l.push({ x: r() * W, y: r() * 9000, b: 20 + r() * 50, h: 8 + r() * 14, a: 0.03 + r() * 0.05 });
    return l;
  })();

  function rundeck(x, y, b, h, rad) {
    g.beginPath();
    g.moveTo(x + rad, y);
    g.arcTo(x + b, y, x + b, y + h, rad);
    g.arcTo(x + b, y + h, x, y + h, rad);
    g.arcTo(x, y + h, x, y, rad);
    g.arcTo(x, y, x + b, y, rad);
    g.closePath();
  }

  function block(x, y, farbe, sx, sy, tot, alpha, rot, gold) {
    var p = welt2bild(x, y), h = R * px * 0.94;
    g.save();
    g.globalAlpha = alpha === undefined ? 1 : alpha;
    g.translate(p[0], p[1]);
    g.scale(sx, sy);
    g.save();
    if (rot) g.rotate(rot);
    rundeck(-h, -h, 2 * h, 2 * h, h * 0.3);
    g.fillStyle = 'hsl(' + farbe + ',68%,56%)';
    g.fill();
    g.save(); g.clip();
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-h, h * 0.4, 2 * h, h);
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(-h, -h, 2 * h, h * 0.3);
    g.restore();
    if (gold) { g.strokeStyle = '#ffd34d'; g.lineWidth = Math.max(1.5, h * 0.2); g.stroke(); }
    g.restore();
    var ex = h * 0.38, ey = -h * 0.1, er = h * 0.26;
    if (tot) {
      g.strokeStyle = '#1b1b25'; g.lineWidth = Math.max(1.5, h * 0.16);
      [-ex, ex].forEach(function (cx) {
        g.beginPath(); g.moveTo(cx - er, ey - er); g.lineTo(cx + er, ey + er); g.moveTo(cx + er, ey - er); g.lineTo(cx - er, ey + er); g.stroke();
      });
    } else {
      [-ex, ex].forEach(function (cx) {
        g.fillStyle = '#fff'; g.fillRect(cx - er, ey - er, er * 2, er * 2.2);
        g.fillStyle = '#1b1b25'; g.fillRect(cx - er * 0.45, ey - er * 0.1, er * 0.9, er * 1.3);
      });
    }
    g.restore();
  }

  function restText(ms) {
    if (!isFinite(ms)) return '';
    var m = Math.max(0, Math.ceil(ms / 60000));
    if (m >= 60) return Math.floor(m / 60) + (Sprache.lang === 'de' ? ' Std ' : ' h ') + (m % 60 ? (m % 60) + ' min' : '');
    if (m <= 1) return Math.max(1, Math.ceil(ms / 1000)) + ' s';
    return m + ' min';
  }

  function golden() { return !!zielDaten && zielDaten.goldBis > jetztS(); }

  function male() {
    var B = leinwand.width, H = leinwand.height;
    var z = turm.farbeBei ? turm.farbeBei(kamY + sichtH / 2) : turm.farbe || farbeZone(kamY + sichtH / 2);
    var verlauf = g.createLinearGradient(0, 0, 0, H);
    verlauf.addColorStop(0, 'hsl(' + z[0] + ',' + z[1] + '%,' + (z[2] + 8) + '%)');
    verlauf.addColorStop(1, 'hsl(' + z[0] + ',' + z[1] + '%,' + z[2] + '%)');
    g.fillStyle = verlauf;
    g.fillRect(0, 0, B, H);

    if (golden()) {
      var glanz = g.createLinearGradient(0, H, B, 0);
      glanz.addColorStop(0, 'rgba(255,190,60,0.05)');
      glanz.addColorStop(0.35 + 0.3 * Math.sin(uhr * 0.5), 'rgba(255,205,90,0.26)');
      glanz.addColorStop(1, 'rgba(255,170,40,0.08)');
      g.fillStyle = glanz;
      g.fillRect(0, 0, B, H);
    }

    var leer = ENDLOS ? Math.max(0, Math.min(1, Math.log(Math.max(1, hoeheBei(kamY + sichtH / 2)) / 4000) / Math.log(25))) : 0;
    if (leer) {
      g.fillStyle = 'rgba(0,0,6,' + leer * 0.88 + ')';
      g.fillRect(0, 0, B, H);
      g.fillStyle = 'rgba(255,255,255,' + Math.min(1, leer * 1.3) + ')';
      steine.forEach(function (s, i) {
        var sy = ((s.y * 7.3 - kamY * 0.08) % sichtH + sichtH) % sichtH;
        g.fillRect((s.x * 3.7 + i * 11) % W * px, H - sy * px, (i % 7 ? 1 : 2) * dpr, (i % 7 ? 1 : 2) * dpr);
      });
    }

    g.save();
    if (wackel > 0) g.translate((Math.random() - 0.5) * wackel * dpr, (Math.random() - 0.5) * wackel * dpr);

    steine.forEach(function (s) {
      var y = ((s.y - kamY * 0.45) % 9000 + 9000) % 9000;
      if (y > sichtH + 30) return;
      g.fillStyle = 'rgba(255,255,255,' + s.a + ')';
      g.fillRect(s.x * px, H - y * px, s.b * px, s.h * px);
    });

    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.font = (9 * px) + 'px ui-monospace, monospace';
    for (var m = Math.ceil(kamY / 200) * 200; m < kamY + sichtH; m += 200) {
      var q = welt2bild(0, m);
      g.fillRect(0, q[1], 6 * px, 1);
      g.fillText(Math.round(hoeheBei(m)) + ' m', 9 * px, q[1] + 3 * px);
    }

    if (stand.rekord > 1) {
      var rq = welt2bild(0, ortVon(stand.rekord));
      g.strokeStyle = 'rgba(255,224,102,0.5)'; g.setLineDash([6 * dpr, 6 * dpr]); g.lineWidth = dpr;
      g.beginPath(); g.moveTo(0, rq[1]); g.lineTo(B, rq[1]); g.stroke(); g.setLineDash([]);
      g.fillStyle = 'rgba(255,224,102,0.8)';
      g.fillText(T_('rekord'), B - 44 * px, rq[1] - 3 * px);
    }

    var unten = kamY - 40, oben = kamY + sichtH + 40;
    if (ENDLOS) Marken.linien({ g: g, px: px, dpr: dpr, breite: B, welt: welt2bild }, unten, oben);
    turm.feste.forEach(function (b) {
      if (b.y1 < unten || b.y0 > oben || b.weg) return;
      var a = welt2bild(b.x0, b.y1), bb = (b.x1 - b.x0) * px, hh = (b.y1 - b.y0) * px;
      var zx = 0;
      if (b.art === 'broesel' && b.ab) zx = (Math.random() - 0.5) * 2 * dpr;
      g.fillStyle = b.art === 'krone' || b.wahr ? '#ffd34d' : (b.art === 'fahne' || b.art === 'start') ? '#e8e2d0' : b.art === 'broesel' ? '#a5875f' : b.art === 'boden' ? '#2b2b3a' : b.heim ? '#7fd6e0' : golden() ? '#f0c850' : '#cfd3e6';
      rundeck(a[0] + zx, a[1], bb, hh, Math.min(4 * px, hh / 2));
      g.fill();
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(a[0] + zx, a[1] + hh * 0.6, bb, hh * 0.4);
      if (b.heim) {
        var cx = a[0] + bb / 2, cy = a[1] + hh / 2, q = 3 * px;
        g.fillStyle = 'rgba(10,40,60,0.7)';
        g.beginPath();
        if (b.art === 'lift') { g.moveTo(cx - q, cy - px); g.lineTo(cx, cy - q - px); g.lineTo(cx + q, cy - px); g.moveTo(cx - q, cy + px); g.lineTo(cx, cy + q + px); g.lineTo(cx + q, cy + px); }
        else { g.moveTo(cx - px, cy - q); g.lineTo(cx - q - 2 * px, cy); g.lineTo(cx - px, cy + q); g.moveTo(cx + px, cy - q); g.lineTo(cx + q + 2 * px, cy); g.lineTo(cx + px, cy + q); }
        g.fill();
      }
      if (b.art === 'broesel') {
        g.strokeStyle = 'rgba(60,40,20,0.6)'; g.lineWidth = dpr;
        g.beginPath(); g.moveTo(a[0] + bb * 0.3, a[1]); g.lineTo(a[0] + bb * 0.4, a[1] + hh); g.moveTo(a[0] + bb * 0.7, a[1]); g.lineTo(a[0] + bb * 0.62, a[1] + hh); g.stroke();
      }
      if (b.art === 'fahne' || b.art === 'start') {
        var mx = a[0] + bb / 2, erreicht = letzteFahne.y >= b.y1 - 1;
        g.fillStyle = '#555'; g.fillRect(mx - px, a[1] - 34 * px, 2 * px, 34 * px);
        g.fillStyle = erreicht ? '#ffe066' : '#ff5a5a';
        g.beginPath(); g.moveTo(mx + px, a[1] - 34 * px); g.lineTo(mx + 18 * px, a[1] - 28 * px); g.lineTo(mx + px, a[1] - 22 * px); g.fill();
      }
      if (b.wahr) {
        g.strokeStyle = 'rgba(255,211,77,0.55)'; g.lineWidth = dpr;
        g.beginPath(); g.moveTo(0, a[1]); g.lineTo(a[0], a[1]); g.moveTo(a[0] + bb, a[1]); g.lineTo(B, a[1]); g.stroke();
        g.fillStyle = '#ffd34d'; g.textAlign = 'center';
        g.font = 'bold ' + (10 * px) + 'px ui-sans-serif, system-ui, sans-serif';
        g.fillText(b.wahr[Sprache.lang] + '  ' + b.wahr.m + ' m', Math.max(90 * px, Math.min(B - 90 * px, a[0] + bb / 2)), a[1] + hh + 11 * px);
        g.textAlign = 'left';
        g.font = (9 * px) + 'px ui-monospace, monospace';
      }
      if (b.art === 'krone') {
        var kx = a[0] + bb / 2, ky = a[1] - 6 * px;
        g.fillStyle = '#ffd34d';
        g.beginPath(); g.moveTo(kx - 22 * px, ky); g.lineTo(kx - 22 * px, ky - 18 * px); g.lineTo(kx - 11 * px, ky - 8 * px); g.lineTo(kx, ky - 24 * px); g.lineTo(kx + 11 * px, ky - 8 * px); g.lineTo(kx + 22 * px, ky - 18 * px); g.lineTo(kx + 22 * px, ky); g.fill();
      }
    });

    g.fillStyle = '#e8eaf4';
    turm.dornen.forEach(function (d) {
      if (d.y1 < unten || d.y0 > oben) return;
      g.beginPath();
      if (d.wand) {
        var wx = d.wand < 0 ? 0 : W;
        for (var y = d.y0; y < d.y1 - 1; y += 8) {
          var a = welt2bild(wx, y), c = welt2bild(wx, y + 8), sp = welt2bild(wx - d.wand * 8, y + 4);
          g.moveTo(a[0], a[1]); g.lineTo(sp[0], sp[1]); g.lineTo(c[0], c[1]);
        }
      } else {
        for (var x = d.x0; x < d.x1 - 1; x += 7) {
          var l = welt2bild(x, d.y0), rr = welt2bild(Math.min(x + 7, d.x1), d.y0), sp2 = welt2bild(x + 3.5, d.y1);
          g.moveTo(l[0], l[1]); g.lineTo(sp2[0], sp2[1]); g.lineTo(rr[0], rr[1]);
        }
      }
      g.fill();
    });

    var fa = Math.floor(kamY / 100) - 1, fe = Math.ceil((kamY + sichtH) / 100) + 1;
    g.font = (7 * px) + 'px ui-sans-serif, system-ui, sans-serif';
    g.textAlign = 'center';
    for (var i = fa; i <= fe; i++) {
      (turm.faecher[i] || []).forEach(function (k) {
        var rz = S.restzeit(k, jetztS());
        var verblasst = rz < 600000 ? 0.35 + 0.65 * Math.max(0, rz) / 600000 : 1;
        block(k.x, k.y, k.h, 1.25, 0.66, true, verblasst, 0, k.s);
        if (k.z) Nachruhm.maleZier(g, welt2bild(k.x, k.y), R * px * 0.94, k, uhr);
        var dx = k.x - f.x, dy = k.y - f.y;
        if (dx * dx + dy * dy < 4900) {
          var p = welt2bild(k.x, k.y + 11);
          g.fillStyle = 'rgba(255,255,255,0.75)';
          g.fillText(Sprache.wer(k.n) + (k.s ? ' (Supporter)' : '') + (isFinite(rz) ? '  ' + restText(rz) : ''), p[0], p[1]);
          var satz = Zier.sprueche[k.sp];
          if (satz && satz.text) g.fillText('\u201e' + T_(satz.text) + '\u201c', p[0], p[1] - 9 * px);
        }
      });
    }
    g.textAlign = 'left';

    var v = vorschau();
    if (v) {
      v.pkt.forEach(function (q, i) {
        var p = welt2bild(q[0], q[1]);
        g.fillStyle = 'rgba(255,255,255,' + (0.85 - i * 0.08) + ')';
        g.beginPath(); g.arc(p[0], p[1], (3 - i * 0.2) * dpr, 0, Math.PI * 2); g.fill();
      });
    }

    dingeMalen(unten, oben);
    Geist.male({ g: g, px: px, hoehe: H, welt: welt2bild, block: block });

    var sr = S.regeln.seil;
    if (!zuschauen && !f.tot && sr.an && !f.steht && !f.seil && f.ladungen > 0 && uhr >= f.bereit && f.y >= sr.minHoehe) {
      var fp = welt2bild(f.x, f.y);
      g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = dpr; g.setLineDash([4 * dpr, 6 * dpr]);
      g.beginPath(); g.arc(fp[0], fp[1], sr.reichweite * px, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    }
    Live.male({ meter: hoeheBei, g: g, px: px, dpr: dpr, breite: B, hoehe: H, welt: welt2bild, block: block, flamme: function (l) { Effekte.flammen(g, welt2bild(l.x, l.y), R * px * 0.94, 0, 1, l.p.f, uhr); } }, zuschauen ? null : f);

    if (f.seil && !f.tot && !zuschauen) {
      var s1 = welt2bild(f.x, f.y), s2 = welt2bild(f.seil.ax, f.seil.ay);
      g.strokeStyle = '#d9c7a0'; g.lineWidth = 2 * dpr;
      g.beginPath(); g.moveTo(s1[0], s1[1]); g.lineTo(s2[0], s2[1]); g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(s2[0], s2[1], 3 * dpr, 0, Math.PI * 2); g.fill();
    }

    var buehne = { g: g, px: px, dpr: dpr, R: R, welt: welt2bild, block: block };
    if (!f.tot && !zuschauen && !(f.flug && !f.flug.los)) Effekte.figur(buehne, f, ich.farbe, ich.supporter, uhr);

    splitter = splitter.filter(function (s) { return uhr - s.t < 1.2; });
    splitter.forEach(function (s) {
      var t = uhr - s.t, p = welt2bild(s.x + s.vx * t, s.y + s.vy * t - 450 * S.T * S.T * t * t);
      g.fillStyle = s.h < 0 ? 'rgba(255,255,255,' + (1 - t / 1.2) * 0.6 + ')' : 'hsla(' + s.h + ',80%,60%,' + (1 - t / 1.2) + ')';
      g.fillRect(p[0], p[1], s.gr * dpr, s.gr * dpr);
    });

    Effekte.vorne(buehne, zuschauen ? null : f, uhr, B, H);
    Sturm.male({ g: g, px: px, dpr: dpr, breite: B, hoehe: H, welt: welt2bild }, f);
    g.restore();
    if (ENDLOS) {
      var wen = zuschauen ? Live.ziel() : f;
      Marken.leiste({ g: g, px: px, dpr: dpr, breite: B, hoehe: H }, wen ? hoeheBei(wen.y) : 0, stand.rekord, Live.hoehen());
    }

    g.textAlign = 'center';
    g.font = 'bold ' + (13 * dpr) + 'px ui-sans-serif, system-ui, sans-serif';
    meldungen = meldungen.filter(function (n) { return uhr - n.t < 1.8; });
    meldungen.forEach(function (n, i) {
      var t = uhr - n.t;
      g.globalAlpha = Math.min(1, (1.8 - t) * 2);
      g.fillStyle = n.farbe;
      g.fillText(n.text, B / 2, Math.max(H * 0.28, 212 * dpr) - t * 18 * dpr - (meldungen.length - 1 - i) * 18 * dpr);
    });
    g.globalAlpha = 1;
    g.textAlign = 'left';
  }

  var anzeige = { hoehe: document.getElementById('hoehe'), rekord: document.getElementById('rekord'), fails: document.getElementById('fails'), koerper: document.getElementById('koerper'), seil: document.getElementById('seil') };
  function hud() {
    var wen = zuschauen ? Live.ziel() : f;
    var nr = turm.fahnen.indexOf(letzteFahne) + 1;
    while (turm.fahnen[nr] && turm.fahnen[nr].y < f.y) nr++;
    var nah = turm.fahnen[nr];
    var bisher = nah && Math.max(1, Math.ceil((nah.y - f.y) / 20));
    el('naechste').textContent = zuschauen || !nah ? '' : nah.wahr ? T_('noch {0} m bis {1}', bisher, nah.wahr[Sprache.lang]) : T_('noch {0} m bis Fahne {1}', bisher, nr);
    if (ENDLOS) {
      Marken.frisch();
      var hier = wen ? hoeheBei(wen.y) : 0, vor = Marken.jagd(hier);
      el('jagd').textContent = vor ? T_('noch {0} m bis {1}', Math.max(1, Math.ceil(vor.m - hier)), Sprache.wer(vor.n)) : '';
    }
    anzeige.hoehe.textContent = Math.max(0, Math.floor(hoeheBei(wen ? wen.y : 0))) + ' m';
    var zl = Live.zahlen();
    var rest = Math.ceil(f.doppelAb - uhr);
    el('doppel').textContent = zuschauen || !S.regeln.doppel.an ? '' : rest > 0 ? T_('doppelsprung in {0} s', rest) : T_('doppelsprung bereit');
    el('liveleiste').textContent = [Treff.online() ? T_('{0} online', Treff.online()) : '', zl.spielen ? T_('{0} live', zl.spielen) : '', zl.schauen ? T_('{0} schauen zu', zl.schauen) : ''].filter(Boolean).join(' · ');
    el('zuname').textContent = !zuschauen ? '' : wen ? T_('Du schaust {0} zu', Sprache.wer(wen.n)) : T_('niemand da zum zuschauen');
    anzeige.rekord.textContent = Math.floor(stand.rekord) + (turm.weiter ? '' : ' / ' + Math.floor(turm.kopf / 20)) + ' m';
    anzeige.fails.textContent = stand.fails;
    anzeige.koerper.textContent = turm.koerper.length;
    var sg = S.regeln.seil;
    var wetter = Sturm.text(T_);
    el('wetter').textContent = wetter;
    el('wetter').hidden = !wetter;
    if (wetter) el('wetter').style.color = Sturm.info().info.farbe;
    anzeige.seil.textContent = sg.an && !zuschauen ? T_('seil') + ' ' + f.ladungen + '/' + sg.ladungen : '';
  }

  function bild(jetzt) {
    var dt = Math.min(0.05, (jetzt - vorher) / 1000);
    vorher = jetzt;
    if (spielt) {
      rest += dt;
      while (rest >= takt) { rechne(takt); rest -= takt; }
      if (laeuft && !stand.oben) stand.ms = performance.now() - laeuft;
    }
    Live.takt(dt);
    if (turm.weiter) turm.weiter(Math.max(f.y, kamY, zuschauen && Live.ziel() ? Live.ziel().y : 0) + 2400);
    var wem = zuschauen ? Live.ziel() : f;
    var ziel = wem ? wem.y - sichtH * 0.38 : kamY;
    kamY += (Math.max(-40, ziel) - kamY) * Math.min(1, dt * 7);
    wackel *= Math.pow(0.002, dt);
    if (!f.roll && f.ang) { var viertel = Math.PI / 2, ziel0 = Math.round(f.ang / viertel) * viertel; f.ang += (ziel0 - f.ang) * Math.min(1, dt * 12); }
    putzUhr += dt;
    if (putzUhr > 4) { putzUhr = 0; if (S.aufraeumen(turm, jetztS())) sichern(); }
    if (!seilHinweis && spielt && !zuschauen && !f.steht && !f.tot && S.regeln.seil.an && f.ladungen > 0) { seilHinweis = true; melde(T_('tippe auf einen block: seil'), '#d9c7a0'); }
    male();
    hud();
    requestAnimationFrame(bild);
  }

  function zeit(ms) {
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }

  function teiltext() {
    var o = stand.oben;
    var d = TAG.split('-');
    var tg = werk ? werk.name : LEVEL ? T_(S.tuerme[LEVEL].name) : Sprache.lang === 'de' ? d[2] + '.' + d[1] + '.' : d[1] + '-' + d[2];
    if (o) return T_('STEPPED ON {0} | oben in {1} | {2} Fails | {3}x auf anderen gelandet', tg, zeit(o.ms), o.fails, o.benutzt);
    return T_('STEPPED ON {0} | {1} m | {2} Fails', tg, Math.floor(stand.rekord), stand.fails);
  }

  function zielBild() {
    var o = stand.oben;
    document.getElementById('zielwerte').textContent = T_('Zeit {0} · {1} Fails · {2}x auf anderen gelandet', zeit(o.ms), o.fails, o.benutzt);
    el('nochmalrun').hidden = !(LEVEL || (werk && !ENTWURF));
    document.getElementById('ziel').hidden = false;
  }

  function frischerRun() {
    Object.assign(stand, { fails: 0, benutzt: 0, fahne: 0, gesehen: 0, oben: null, ms: 0 });
    Geist.weg();
    sichern();
    laeuft = 0;
    letzteFahne = turm.fahnen[0];
    f.doppelAb = 0;
    aufstehen();
    el('ziel').hidden = true;
    starten();
  }
  document.getElementById('nochmalrun').addEventListener('click', frischerRun);
  document.getElementById('runreset').addEventListener('click', function () {
    if (!gast && !Konto.name()) return;
    frischerRun();
  });

  function bildTeilen() {
    var wo = location.protocol === 'file:' ? 'https://stapel-turm.kroxenstudios.workers.dev/' : location.origin + location.pathname;
    Teilbild.teilen({ turm: turm, W: W, name: ich.name || 'du', rekord: stand.rekord, hoch: ortVon(stand.rekord), zeile: teiltext(), adresse: wo + (werk && !ENTWURF ? '?werk=' + TAG : '') }, function () { melde(T_('kopiert'), '#9ef'); });
  }
  document.getElementById('teilen').addEventListener('click', bildTeilen);
  document.getElementById('standteilen').addEventListener('click', bildTeilen);
  document.getElementById('weiter').addEventListener('click', function () { document.getElementById('ziel').hidden = true; });

  var el = function (id) { return document.getElementById(id); };
  function zeigeMeldung(t) { el('meldung').textContent = t || ''; el('meldung').hidden = !t; }
  function supporterZeigen() {
    ich.supporter = Konto.supporter() ? 1 : 0;
    el('supbadge').hidden = !ich.supporter;
  }
  var einladungsLink = '';
  function einladungLaden() {
    einladungsLink = '';
    el('einladung').hidden = true;
    if (gast || !Konto.name()) return;
    Konto.einladungsCode().then(function (c) {
      if (!c || gast) return;
      einladungsLink = location.origin + location.pathname + '?ref=' + c;
      if (location.protocol === 'file:') einladungsLink = 'https://stapel-turm.kroxenstudios.workers.dev/?ref=' + c;
      el('einladungslink').value = einladungsLink;
      el('einladung').hidden = false;
    });
  }
  el('linkkopieren').addEventListener('click', function () {
    var feld = el('einladungslink');
    feld.select();
    var fertig = function () { el('linkkopieren').textContent = T_('Kopiert'); setTimeout(function () { el('linkkopieren').textContent = T_('Link kopieren'); }, 1800); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(feld.value).then(fertig, function () { document.execCommand('copy'); fertig(); });
    else { document.execCommand('copy'); fertig(); }
  });
  var gestartet = false;
  function menue() {
    if (!gestartet) return;
    zieh = null;
    spielt = false;
    el('losknopf').textContent = T_('Weiterspielen');
    if (gast) el('gast').textContent = T_('Weiterspielen');
    schauInfo();
    el('standteilen').hidden = false;
    el('runreset').hidden = !(LEVEL || (werk && !ENTWURF));
    chatZu();
    el('vorhang').hidden = false;
  }
  function starten() {
    gestartet = true;
    zuschauModus(false);
    if (!ENTWURF) Live.start(liveAn);
    if (werk && !ENTWURF && !gast) Nachruhm.still('/werk/gespielt', { id: TAG, oben: 0 });
    el('mehr').hidden = true;
    el('vorhang').hidden = true;
    spielt = true;
    if (!ton) { try { ton = new (window.AudioContext || window.webkitAudioContext)(); } catch (x) {} }
  }
  function zuschauModus(an) {
    zuschauen = an;
    zieh = null;
    el('zuleiste').hidden = !an;
    el('retry').hidden = an;
    if (an) f.seil = null;
  }
  var liveAn = {
    api: API, tag: TAG,
    sitzung: function () { return gast || !Konto.name() ? Promise.resolve(null) : Konto.sitzung().catch(function () { return null; }); },
    farbe: function () { return ich.farbe; },
    darfSenden: function () { return gestartet || zuschauen; },
    figur: function () { return zuschauen ? null : f; },
    feuer: function () { return Effekte.stufe(uhr); },
    tod: function () { setTimeout(netz.holen, 1500); },
    melde: function (t) { melde(t, '#ffb08a'); },
    zeile: chatZeigen
  };
  var chatUhr = 0;
  function chatZeigen(verlauf) {
    var box = el('chatlog');
    box.replaceChildren();
    verlauf.slice(-5).forEach(function (z) {
      var p = document.createElement('p'), wer = document.createElement('b');
      wer.textContent = Sprache.wer(z.n) + ' ';
      wer.style.color = 'hsl(' + z.h + ',75%,70%)';
      p.appendChild(wer);
      p.appendChild(document.createTextNode(z.text));
      box.appendChild(p);
    });
    box.hidden = false;
    clearTimeout(chatUhr);
    chatUhr = setTimeout(function () { box.hidden = true; }, 12000);
  }
  function chatAuf() {
    if (gast || !Konto.name()) { melde(T_('chatten geht nur mit konto'), '#ffb08a'); return; }
    el('chatform').hidden = false;
    el('chattext').focus();
  }
  function chatZu() {
    el('chatform').hidden = true;
    el('chattext').blur();
  }
  el('chatknopf').addEventListener('click', function () { if (el('chatform').hidden) chatAuf(); else chatZu(); });
  el('chatform').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = el('chattext').value.trim();
    if (t) Live.chat(t);
    el('chattext').value = '';
    chatZu();
  });
  el('chattext').addEventListener('keydown', function (e) {
    e.stopPropagation();
    if (e.key === 'Escape') chatZu();
  });
  function schauLos(raum) {
    el('vorhang').hidden = true;
    spielt = true;
    zuschauModus(true);
    Live.start(liveAn, raum);
  }
  Treff.start({ tuerme: S.tuerme, tag: TAG, heute: DATUM, schau: schauLos });
  el('liveleiste').addEventListener('click', function () { if (!zuschauen) menue(); el('zuschauen').click(); });
  el('zurueckblaettern').addEventListener('click', function () { Live.weiter(-1); });
  el('vorblaettern').addEventListener('click', function () { Live.weiter(1); });
  el('zuende').addEventListener('click', function () { zuschauModus(false); spielt = false; el('vorhang').hidden = false; });
  function eingeloggt(name) {
    ich.name = name;
    gast = false;
    el('kontoname').textContent = name;
    el('angemeldet').hidden = false;
    el('abmelden').hidden = el('kontoseite').hidden = false;
    el('anmeldung').hidden = true;
    el('refhinweis').hidden = true;
    Konto.sitzung().then(function () { supporterZeigen(); netz.holen(); Live.neu(); Nachruhm.frisch(); });
    punktGegeben = false;
    einladungLaden();
  }
  function einAus(an) { ['login', 'neukonto', 'gast'].forEach(function (i) { el(i).disabled = !an; }); }
  function mitKonto(eig) {
    zeigeMeldung(''); einAus(false);
    Konto.anmelden(eig).catch(function (e) { einAus(true); zeigeMeldung(Konto.fehlerText((e && e.code) || 'netz')); });
  }
  el('login').addEventListener('click', function () { mitKonto({}); });
  el('neukonto').addEventListener('click', function () { mitKonto({ neu: true }); });
  el('gast').addEventListener('click', function () {
    gast = true;
    Live.neu();
    ich.name = 'gast';
    ich.supporter = 0;
    el('einladung').hidden = true;
    starten();
  });
  el('kontoseite').addEventListener('click', Konto.einstellungen);
  el('abmelden').addEventListener('click', function () {
    Konto.abmelden();
    Live.neu();
    el('angemeldet').hidden = true;
    el('abmelden').hidden = el('kontoseite').hidden = true;
    el('mehr').hidden = true;
    el('anmeldung').hidden = false;
    ich.supporter = 0;
    el('supbadge').hidden = true;
    einladungLaden();
    el('refhinweis').hidden = !Konto.eingeladen();
  });
  el('menuknopf').addEventListener('click', menue);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && spielt && !zuschauen && el('vorhang').hidden && el('chatform').hidden && e.target === document.body) { e.preventDefault(); chatAuf(); return; }
    if (e.key !== 'Escape') return;
    if (!el('wahr').hidden) { wissenZu(); return; }
    if (zuschauen) { el('zuende').click(); return; }
    if (!el('zieldeck').hidden) { el('zieldeck').hidden = true; return; }
    if (!el('ziel').hidden) { el('ziel').hidden = true; return; }
    if (!el('statistik').hidden) { el('statistik').hidden = true; return; }
    if (!el('live').hidden) { el('live').hidden = true; return; }
    if (!el('rang').hidden) { el('rang').hidden = true; return; }
    if (!el('mehr').hidden) { el('mehr').hidden = true; return; }
    if (!el('vorhang').hidden) { if (gestartet && (!el('angemeldet').hidden || gast)) starten(); return; }
    menue();
  });
  el('vorhang').addEventListener('submit', function (e) { e.preventDefault(); if (!el('angemeldet').hidden) starten(); });
  Sprache.seite(document.body);
  el('sprachknopf').textContent = Sprache.lang === 'de' ? 'English' : 'Deutsch';
  el('wahrzu').addEventListener('click', wissenZu);
  el('mehrauf').addEventListener('click', function () { el('mehr').hidden = false; });
  el('mehrzu').addEventListener('click', function () { el('mehr').hidden = true; });
  el('sprachknopf').addEventListener('click', function () {
    var u = new URL(location.href);
    u.searchParams.set('lang', Sprache.lang === 'de' ? 'en' : 'de');
    location.href = u.href;
  });
  Rang.menue(S.tuerme, werk ? '-' : LEVEL, DATUM);
  function schauInfo() {
    var teile = [T_('rekord') + ' ' + Math.floor(stand.rekord) + ' m', T_('{0} körper', turm.koerper.length)];
    var spitze = ENDLOS && Marken.alle()[Marken.alle().length - 1];
    if (spitze) teile.push(T_('vorne: {0} mit {1} m', Sprache.wer(spitze.n), spitze.m));
    el('schauinfo').textContent = teile.join(' · ');
  }
  if (ENDLOS) Marken.frisch();
  schauInfo();
  setInterval(function () { if (!el('vorhang').hidden) schauInfo(); }, 1500);
  Vorschau.buehne({
    c: el('schaubild'), turm: turm,
    hoch: function () { var l = Marken.alle(); return Math.max(stand.rekord, ENDLOS && l.length ? l[l.length - 1].m : 0); },
    marken: function () { return ENDLOS ? Marken.alle() : null; }
  });
  el('refhinweis').hidden = !Konto.eingeladen();
  Konto.pruefen().then(function (n) {
    if (n) eingeloggt(n);
    if (gestartet || zuschauen) return;
    if (suche.has('schau') && !spur) schauLos(Math.min(4, Math.max(0, suche.get('schau') | 0)));
    if (!spur) return;
    if (spur.wo === 'schau') schauLos();
    else if (spur.wo === 'spiel' && spur.gast) el('gast').click();
    else if (spur.wo === 'spiel' && n) starten();
  });
  Frisch.halte({
    ruhig: function () {
      if (zieh || el('chattext').value) return false;
      if (!document.hidden && !(el('wahr').hidden && el('ziel').hidden)) return false;
      return !gestartet || !!(f.steht && !f.tot && !f.roll && !f.flug && !f.steht.heim && f.steht.art !== 'broesel');
    },
    packe: function () {
      sichern();
      return { k: schluessel, x: f.x, y: f.y, kam: kamY, doppel: Math.max(0, f.doppelAb - uhr), gast: gast, wo: zuschauen ? 'schau' : el('vorhang').hidden ? 'spiel' : 'menue' };
    }
  });
  var zusatz = { konto: function () { return !gast && !!Konto.name(); }, melde: melde };
  Nachruhm.start(zusatz);
  Werkstatt.start(zusatz);
  var verschickt = {};
  el('duellauf').addEventListener('click', function () {
    var knopf = el('duellauf'), vorher = T_('Geist teilen'), paket = !ENTWURF && Geist.paket(TAG);
    var sag = function (t) { knopf.textContent = t; setTimeout(function () { knopf.textContent = vorher; }, 2600); };
    if (!zusatz.konto()) { sag(T_('Nur mit Konto.')); return; }
    if (!paket || gegner) { sag(T_('Erst einen neuen Run springen.')); return; }
    if (verschickt.spur === paket.spur) { Werkstatt.teilen(verschickt.link, knopf, vorher); return; }
    knopf.textContent = '...';
    knopf.disabled = true;
    Nachruhm.ruf('/geist', paket).then(function (d) {
      var link = Werkstatt.adresse('?geist=' + d.id);
      verschickt = { spur: paket.spur, link: link };
      knopf.textContent = T_('Link kopieren');
      Werkstatt.teilen(link, knopf, T_('Link kopieren'));
    }).catch(function () { sag(T_('Server gerade nicht erreichbar.')); }).then(function () { knopf.disabled = false; });
  });
  if (vorab.fehlt) melde(T_('Den Link gibt es nicht mehr.'), '#ffb08a');
  if (gegner) el('schauduell').textContent = T_('Duell gegen {0}: {1} m in {2}', gegner.n, gegner.m, zeit(gegner.ms));
  el('schauduell').hidden = !gegner;
  if (werk) el('turmzeile').textContent = werk.name || T_('Entwurf');
  else if (LEVEL) el('turmzeile').textContent = T_(S.tuerme[LEVEL].name);
  else el('tagname').textContent = Sprache.lang === 'de' ? TAG.split('-').reverse().join('.') : TAG;

  function dauerText(ms) {
    var h = ms / 3600e3;
    if (h >= 48) return T_('{0} Tagen', Math.round(h / 24));
    if (h >= 1) return T_('{0} Std', (Math.round(h * 10) / 10 + '').replace('.', Sprache.lang === 'de' ? ',' : '.'));
    return Math.max(1, Math.round(ms / 60000)) + ' min';
  }
  function lebenAnzeigen() {
    var l = S.regeln.koerperLeben;
    el('lebenzeile').textContent = l > 0 ? T_('Körper verschwinden nach {0}.', dauerText(l)) : T_('Körper bleiben bis zum Tagesende liegen.');
  }
  lebenAnzeigen();

  var zielDaten = null, punktGegeben = false;
  function zielText() {
    if (!zielDaten) return '';
    var rest = zielDaten.ende - jetztS(), tage = Math.floor(rest / 864e5), std = Math.floor(rest % 864e5 / 36e5);
    return rest > 0 ? (tage ? T_('{0} Tage', tage) + ' ' : '') + T_('{0} Std', std) : T_('vorbei');
  }
  function zielZeichnen() {
    var z = zielDaten, knopf = el('zielhud');
    knopf.hidden = !z;
    el('zielaufzeile').hidden = !z;
    if (!z) return;
    var voll = Math.min(z.anzahl, z.ziel);
    var kurz = T_('Wochenziel {0} / {1}', z.anzahl, z.ziel);
    el('zielzahl').textContent = kurz;
    el('zielfuell').style.width = (voll / z.ziel * 100) + '%';
    el('zielaufzeile').textContent = kurz;
    var pu = el('punkte');
    if (pu.childElementCount !== z.ziel) {
      pu.replaceChildren();
      for (var i = 0; i < z.ziel; i++) pu.appendChild(document.createElement('i'));
    }
    var erreicht = z.anzahl >= z.ziel;
    pu.classList.toggle('gold', erreicht);
    for (var j = 0; j < z.ziel; j++) {
      var p = pu.children[j];
      p.className = (j < z.anzahl ? 'an' : '') + (z.platz && j === z.platz - 1 ? ' ich' : '');
    }
    var gold = golden(), orden = z.abzeichen && !gast && Konto.name();
    el('ziellohn').textContent = gold ? T_('Geschafft: alle Türme sind golden, noch {0}.', restText(z.goldBis - jetztS())) : T_('Wird das Ziel erreicht, sind alle Türme einen Tag lang golden. Wer als Punkt dabei ist, bekommt ein Abzeichen.');
    el('wochenbadge').hidden = !orden;
    el('wochenbadge').textContent = T_('Wochenziel x{0}', z.abzeichen);
    el('zieltitel').textContent = erreicht ? T_('ZIEL ERREICHT') : T_('WOCHENZIEL');
    el('zielinfo').textContent = T_('{0} von {1} Spielern in dieser Woche, noch {2}.', z.anzahl, z.ziel, zielText()) + (z.anzahl > z.ziel ? T_(' ({0} darüber)', z.anzahl - z.ziel) : '');
    el('zielich').textContent = z.platz ? T_('Du bist Punkt {0}.', z.platz) : (Konto.name() && !gast ? T_('Spring einmal, dann zählst du mit.') : T_('Mit KroxenStudios-Konto zählst du als Punkt. Gäste zählen nicht.'));
  }
  el('zielhud').addEventListener('click', function () { el('zieldeck').hidden = false; });
  el('zielaufzeile').addEventListener('click', function () { el('zieldeck').hidden = false; });
  el('zielzu').addEventListener('click', function () { el('zieldeck').hidden = true; });
  setInterval(zielZeichnen, 30000);

  var netz = {
    seit: 0,
    kopf: function (s) {
      var h = {};
      if (s) h.authorization = 'Bearer ' + s;
      return h;
    },
    melden: function (k, nochmal) {
      if (!API || gast || ENTWURF) return;
      Konto.sitzung(nochmal).then(function (s) {
        if (!s) return;
        return fetch(API + '/tod', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + s }, body: JSON.stringify({ tag: TAG, x: k.x, y: k.y, h: k.h }) }).then(function (r) {
          if (r.status === 401 && !nochmal) netz.melden(k, true);
          else if (r.ok) netz.ziel();
        });
      }).catch(function () {});
    },
    punkt: function () {
      if (!API || gast || ENTWURF || punktGegeben || !Konto.name()) return;
      punktGegeben = true;
      Konto.sitzung().then(function (s) {
        if (!s) { punktGegeben = false; return; }
        return fetch(API + '/punkt', { method: 'POST', headers: netz.kopf(s) }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
          if (!d) { punktGegeben = false; return; }
          var neu = !zielDaten || !zielDaten.platz;
          zielDaten = d; zielZeichnen();
          if (neu && d.platz) melde(T_('du bist Punkt {0} im Wochenziel', d.platz), '#ffe066');
        });
      }).catch(function () { punktGegeben = false; });
    },
    ziel: function () {
      if (!API) return;
      Konto.sitzung().then(function (s) {
        return fetch(API + '/ziel', { headers: netz.kopf(gast ? null : s) });
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (d && typeof d.anzahl === 'number') { zielDaten = d; zielZeichnen(); }
      }).catch(function () {});
    },
    holen: function () {
      if (!API || ENTWURF) return;
      fetch(API + '/turm?tag=' + TAG + '&seit=' + netz.seit).then(function (r) { return r.json(); }).then(function (d) {
        if (d.jetzt) versatz = d.jetzt - Date.now();
        if (d.regeln && !suche.has('seil')) S.regelnSetzen(d.regeln);
        if (typeof d.leben === 'number' && !suche.has('leben')) S.regelnSetzen({ koerperLeben: d.leben });
        lebenAnzeigen();
        var neu = 0;
        (d.koerper || []).forEach(function (k) {
          netz.seit = Math.max(netz.seit, k.t);
          var id = k.t + ':' + k.n + ':' + Math.round(k.x);
          if (bekannt[id]) return;
          bekannt[id] = 1;
          ablegen(k);
          neu++;
        });
        if (S.aufraeumen(turm, jetztS()) || neu) sichern();
      }).catch(function () {});
      netz.ziel();
    }
  };
  if (!API && DEV) { zielDaten = { anzahl: 37, ziel: 250, ende: Date.now() + 4 * 864e5 + 3 * 36e5, platz: 12 }; zielZeichnen(); }
  netz.holen();
  if (API) setInterval(netz.holen, 15000);

  if (DEV) {
    window.addEventListener('keydown', function (e) {
      if (e.key === 'b') {
        var r = S.bots(turm, 150, Math.floor(Math.random() * 1e9));
        sichern();
        melde(r.tote + ' bots gestorben', '#9ef');
      }
      if (e.key === 't') {
        var n = turm.fahnen.find(function (q) { return q.y > f.y + 5; });
        if (n) { f = S.figur(n.x, n.y + R + 1); }
      }
      if (e.key === 'x') { localStorage.removeItem(schluessel); location.reload(); }
    });
    window.stapelDev = { figur: function () { return f; }, turm: turm, uhr: function () { return uhr; }, kam: function (y) { kamY = y; }, ziel: function () { return zielDaten; } };
    document.getElementById('dev').hidden = false;
  }

  if (/^https?:$/.test(location.protocol) && ['localhost', '127.0.0.1'].indexOf(location.hostname) < 0) {
    var zaehl = new Image();
    zaehl.referrerPolicy = 'no-referrer';
    zaehl.src = 'https://kroxenstudios.goatcounter.com/count?p=' + encodeURIComponent('/stapel') + '&t=Stepped%20On&rnd=' + Math.random().toString(36).slice(2);
  }

  import('./kanal.js').then(function (k) {
    k.kanal({
      sprache: Sprache.lang, basis: Konto.wurzel,
      frei: function () { return !el('vorhang').hidden && !document.querySelector('.deck:not([hidden]):not(#vorhang)'); }
    });
  }).catch(function () {});

  requestAnimationFrame(bild);
})();
