var Rang = (function () {
  var API = window.STAPEL_API || '';
  var wahl = 'keks', art = 'schnell', daten = null, $ = function (i) { return document.getElementById(i); };

  function ruf(pfad, koerper) {
    if (!API) return Promise.reject();
    return Konto.sitzung().then(function (s) {
      var opt = { method: koerper ? 'POST' : 'GET', headers: {} };
      if (s) opt.headers.authorization = 'Bearer ' + s;
      if (koerper) { opt.headers['content-type'] = 'application/json'; opt.body = JSON.stringify(koerper); }
      return fetch(API + pfad, opt);
    }).then(function (a) { if (!a.ok) throw a.status; return a.json(); });
  }

  var wartet = Promise.resolve();
  function start(level) {
    Live.lauf();
    wartet = ruf('/lauf', { tag: level }).catch(function () {});
  }
  function oben(level, daneben, zweiter) {
    wartet.then(function () { return ruf('/oben', { tag: level }); }).catch(function () {
      if (zweiter) daneben(); else setTimeout(oben, 2500, level, daneben, true);
    });
  }

  var gemeldet = 0;
  function hoehe(level, m) {
    if (m <= gemeldet) return;
    ruf('/hoehe', { tag: level, m: m }).then(function () { gemeldet = m; }).catch(function () {});
  }

  function dauer(ms) {
    var z = Math.floor(ms / 100), m = Math.floor(z / 600), s = (z % 600) / 10;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  function zeichne() {
    var endlos = wahl === 'endlos', liste = $('rangliste'), reihen = (daten && daten[endlos ? 'hoch' : art]) || [], ich = (Konto.name() || '').toLowerCase();
    liste.replaceChildren.apply(liste, reihen.map(function (z) {
      var li = document.createElement('li'), wert = document.createElement('b');
      wert.textContent = endlos ? z.m + ' m' : art === 'schnell' ? dauer(z.ms) : z.fails + ' · ' + dauer(z.ms);
      li.append(z.n, wert);
      li.onclick = function () { Treff.statistik(z.n); };
      if (z.n.toLowerCase() === ich) li.className = 'ich';
      return li;
    }));
    $('rangart').hidden = endlos;
    var leer = endlos ? 'noch keine höhe eingetragen. hol dir Platz 1.' : 'noch niemand oben. hol dir Platz 1.';
    var regel = endlos ? 'Gewertet wird die grösste Höhe mit Konto im endlosen Turm.' : 'Gewertet werden Runs mit Konto auf den Dauertürmen, vom ersten Sprung bis zur Krone.';
    $('ranghinweis').textContent = Sprache.t(reihen.length ? regel : leer);
    document.querySelectorAll('#rangturm button, #rangart button').forEach(function (k) {
      k.classList.toggle('an', k.dataset.art === art || k.dataset.turm === wahl);
    });
  }

  function lade() {
    var gefragt = wahl;
    daten = null;
    zeichne();
    if (!API) return;
    fetch(API + '/rang?tag=' + gefragt).then(function (a) { return a.json(); }).then(function (d) {
      if (gefragt === wahl && !d.fehler) { daten = d; zeichne(); }
    }).catch(function () {});
  }

  function menue(tuerme, aktiv, heute) {
    [''].concat(Object.keys(tuerme)).forEach(function (id) {
      var a = document.createElement('a'), u = new URL(location.href);
      ['werk', 'geist', 'entwurf', 'schau'].forEach(function (q) { u.searchParams.delete(q); });
      if (id) u.searchParams.set('level', id); else u.searchParams.delete('level');
      a.href = u.href;
      var titel = Sprache.t(id ? tuerme[id].name : 'Heute'), bildchen = document.createElement('canvas'), schild = document.createElement('span');
      schild.textContent = titel;
      a.append(bildchen, schild);
      if (id === aktiv) a.className = 'an';
      $('turmwahl').appendChild(a);
      Vorschau.kachel(bildchen, id || heute);
      if (!id) return;
      var k = document.createElement('button');
      k.type = 'button'; k.dataset.turm = id; k.textContent = titel;
      k.onclick = function () { wahl = id; lade(); };
      $('rangturm').appendChild(k);
    });
    if (aktiv) wahl = aktiv;
    document.querySelectorAll('#rangart button').forEach(function (k) { k.onclick = function () { art = k.dataset.art; zeichne(); }; });
    $('rangauf').onclick = function () { $('rang').hidden = false; lade(); };
    $('rangzu').onclick = function () { $('rang').hidden = true; };
  }

  return { dauer: dauer, start: start, oben: oben, hoehe: hoehe, menue: menue };
})();
