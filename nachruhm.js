var Nachruhm = (function () {
  var API = window.STAPEL_API || '', T_ = Sprache.t, c = null, stand = null, gezeigt = -1;
  var $ = function (i) { return document.getElementById(i); };

  function ruf(pfad, koerper) {
    if (!API) return Promise.reject(0);
    return Konto.sitzung().then(function (s) {
      if (!s) throw 401;
      var o = { method: koerper ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + s } };
      if (koerper) { o.headers['content-type'] = 'application/json'; o.body = JSON.stringify(koerper); }
      return fetch(API + pfad, o);
    }).then(function (a) { return a.json().then(function (d) { if (!a.ok) throw d.fehler || a.status; return d; }); });
  }

  function bau(art, text, klasse) {
    var e = document.createElement(art);
    if (klasse) e.className = klasse;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function deck(id, titel) {
    var d = bau('div', undefined, 'deck liste'), k = bau('div', undefined, 'karte'), zu = bau('button', T_('Zurück'));
    d.id = id; d.hidden = true; zu.type = 'button';
    zu.onclick = function () { d.hidden = true; };
    k.append(bau('h1', T_(titel), 'name'), bau('div'), zu);
    d.appendChild(k);
    $('buehne').appendChild(d);
    return k.children[1];
  }

  function knopf(text, tun, an) {
    var k = bau('button', text, an ? '' : 'leise');
    k.type = 'button'; k.onclick = tun;
    return k;
  }

  function frisch(gelesen) {
    if (!c.konto()) return Promise.resolve();
    return ruf('/ruhm' + (gelesen ? '?gelesen=1' : '')).then(function (d) {
      stand = d;
      if (d.neu.tritte > Math.max(0, gezeigt)) {
        c.melde(T_('auf dir gelandet: {0}', d.neu.leute), '#ffe066');
        d.duelle.filter(function (x) { return x.besser; }).slice(0, 1).forEach(function (x) { c.melde(T_('{0} hat deinen geist geschlagen', x.n), '#9fd8ff'); });
      }
      gezeigt = d.neu.tritte;
      $('ruhmauf').textContent = T_('Nachruhm') + (d.neu.tritte ? ' (' + d.neu.tritte + ')' : '');
    }).catch(function () {});
  }

  function zeichne(leib) {
    leib.replaceChildren();
    if (!c.konto()) { leib.append(bau('p', T_('Nachruhm gibt es nur mit Konto.'), 'regel')); return; }
    if (!stand) { leib.append(bau('p', T_('Server gerade nicht erreichbar.'), 'regel')); return; }
    leib.append(bau('p', T_('Punkte: {0}', stand.punkte), 'gross'));
    leib.append(bau('p', T_('Heute auf dir gelandet: {0}, bis zur Krone gekommen: {1}', stand.heute.leute, stand.heute.kronen), 'regel'));
    stand.duelle.forEach(function (d) {
      leib.append(bau('p', T_(d.besser ? '{0} hat deinen geist geschlagen' : '{0} kam nicht an deinen geist ran', d.n), 'klein frei'));
    });
    var anziehen = function (zier, spruch) {
      ruf('/zier', { zier: zier, spruch: spruch }).then(function () { stand.zier = zier; stand.spruch = spruch; zeichne(leib); }).catch(function () {});
    };
    leib.append(bau('h2', T_('Zierde für deine Körper')));
    var raster = bau('div', undefined, 'raster');
    Zier.koerper.forEach(function (z) {
      var zu = stand.punkte < z.ab, k = knopf(zu ? T_(z.name) + ' \u00b7 ' + z.ab : T_(z.name), function () { anziehen(z.id, stand.spruch); }, stand.zier === z.id);
      k.disabled = zu;
      raster.append(k);
    });
    leib.append(raster, bau('h2', T_('Grabspruch')));
    Zier.sprueche.forEach(function (s) {
      var zu = stand.punkte < s.ab, name = s.text ? T_(s.text) : T_('keiner');
      var k = knopf(zu ? name + ' \u00b7 ' + s.ab : name, function () { anziehen(stand.zier, s.id); }, stand.spruch === s.id);
      k.disabled = zu;
      leib.append(k);
    });
  }

  function start(o) {
    c = o;
    var leib = deck('ruhm', 'NACHRUHM');
    $('ruhmauf').onclick = function () {
      $('ruhm').hidden = false;
      zeichne(leib);
      frisch(true).then(function () { zeichne(leib); $('ruhmauf').textContent = T_('Nachruhm'); });
    };
    setInterval(function () { if (!document.hidden) frisch(); }, 60000);
  }

  function getreten(tag, k) {
    if (c.konto()) ruf('/getreten', { tag: tag, t: k.t, x: k.x }).catch(function () {});
  }
  function still(pfad, was) { if (c.konto()) return ruf(pfad, was).catch(function () {}); }

  function maleZier(g, p, h, k, uhr) {
    if (k.z === 'rand') { g.strokeStyle = '#e4e9f5'; g.lineWidth = h * 0.18; g.strokeRect(p[0] - h * 1.2, p[1] - h * 0.66, h * 2.4, h * 1.32); }
    else if (k.z === 'streifen') { g.fillStyle = 'rgba(255,255,255,0.45)'; [-0.7, 0.1, 0.9].forEach(function (q) { g.fillRect(p[0] + h * q - h * 0.14, p[1] - h * 0.6, h * 0.28, h * 1.2); }); }
    else if (k.z === 'schein') { g.strokeStyle = '#ffe58a'; g.lineWidth = h * 0.2; g.beginPath(); g.ellipse(p[0], p[1] - h * 1.15, h * 0.7, h * 0.22, 0, 0, 7); g.stroke(); }
    else if (k.z === 'krone') {
      var y = p[1] - h * 0.66;
      g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(p[0] - h * 0.6, y); g.lineTo(p[0] - h * 0.6, y - h * 0.6); g.lineTo(p[0] - h * 0.25, y - h * 0.25); g.lineTo(p[0], y - h * 0.75); g.lineTo(p[0] + h * 0.25, y - h * 0.25); g.lineTo(p[0] + h * 0.6, y - h * 0.6); g.lineTo(p[0] + h * 0.6, y); g.fill();
    } else if (k.z === 'regen') {
      for (var i = 0; i < 5; i++) { g.fillStyle = 'hsla(' + ((i * 72 + uhr * 90) % 360) + ',90%,65%,0.7)'; g.fillRect(p[0] - h * 1.2 + i * h * 0.48, p[1] + h * 0.3, h * 0.5, h * 0.36); }
    }
  }

  function meins() { return stand && c.konto() ? { zier: stand.zier, spruch: stand.spruch } : { zier: '', spruch: 0 }; }

  return { meins: meins, start: start, frisch: frisch, getreten: getreten, still: still, ruf: ruf, deck: deck, knopf: knopf, bau: bau, maleZier: maleZier };
})();
