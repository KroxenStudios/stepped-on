var Rang = (function () {
  var API = new URLSearchParams(location.search).get('api') || window.STAPEL_API || '';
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
  function start(level) { wartet = ruf('/lauf', { tag: level }).catch(function () {}); }
  function oben(level) { wartet.then(function () { return ruf('/oben', { tag: level }); }).catch(function () {}); }

  function dauer(ms) {
    var z = Math.floor(ms / 100), m = Math.floor(z / 600), s = (z % 600) / 10;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  }

  function zeichne() {
    var liste = $('rangliste'), reihen = daten ? daten[art] : [], ich = (Konto.name() || '').toLowerCase();
    liste.replaceChildren.apply(liste, reihen.map(function (z) {
      var li = document.createElement('li'), wert = document.createElement('b');
      wert.textContent = art === 'schnell' ? dauer(z.ms) : z.fails + ' · ' + dauer(z.ms);
      li.append(z.n, wert);
      if (z.n.toLowerCase() === ich) li.className = 'ich';
      return li;
    }));
    $('ranghinweis').textContent = Sprache.t(reihen.length ? 'Gewertet werden Runs mit Konto auf den Dauertürmen, vom ersten Sprung bis zur Krone.' : 'noch niemand oben. hol dir Platz 1.');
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
      if (gefragt === wahl && d.schnell) { daten = d; zeichne(); }
    }).catch(function () {});
  }

  function menue(tuerme, aktiv) {
    [''].concat(Object.keys(tuerme)).forEach(function (id) {
      var a = document.createElement('a'), u = new URL(location.href);
      if (id) u.searchParams.set('level', id); else u.searchParams.delete('level');
      a.href = u.href;
      a.textContent = Sprache.t(id ? tuerme[id].name : 'Heute');
      if (id === aktiv) a.className = 'an';
      $('turmwahl').appendChild(a);
      if (!id) return;
      var k = document.createElement('button');
      k.type = 'button'; k.dataset.turm = id; k.textContent = a.textContent;
      k.onclick = function () { wahl = id; lade(); };
      $('rangturm').appendChild(k);
    });
    if (aktiv) wahl = aktiv;
    document.querySelectorAll('#rangart button').forEach(function (k) { k.onclick = function () { art = k.dataset.art; zeichne(); }; });
    $('rangauf').onclick = function () { $('rang').hidden = false; lade(); };
    $('rangzu').onclick = function () { $('rang').hidden = true; };
  }

  return { start: start, oben: oben, menue: menue };
})();
