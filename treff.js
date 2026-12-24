var Treff = (function () {
  var API = window.STAPEL_API || '', $ = function (i) { return document.getElementById(i); }, T_ = Sprache.t;
  var netz = null, opt = null, PROBE = { spielen: 7, schauen: 3, raeume: [{ tag: 'endlos', nr: 0, spielen: 4, schauen: 2 }, { tag: 'keks', nr: 0, spielen: 3, schauen: 1 }] };

  function hol(pfad) {
    if (!API) return Promise.reject(0);
    return fetch(API + pfad).then(function (a) { if (!a.ok) throw a.status; return a.json(); });
  }
  function bau(art, inhalt, klasse) {
    var e = document.createElement(art);
    if (klasse) e.className = klasse;
    [].concat(inhalt).forEach(function (i) { e.append(i); });
    return e;
  }
  function tausend(n) { return Number(n || 0).toLocaleString(Sprache.lang === 'de' ? 'de-CH' : 'en-GB'); }
  function turmName(id) { return T_(id && opt.tuerme[id] ? opt.tuerme[id].name : 'Heute'); }

  function raumlink(tag, nr) {
    var u = new URL(location.pathname, location.protocol === 'file:' ? 'https://stapel-turm.kroxenstudios.workers.dev' : location.origin);
    if (opt.tuerme[tag]) u.searchParams.set('level', tag);
    u.searchParams.set('schau', nr || 0);
    return u.href;
  }

  function zeichne() {
    var je = {};
    ((netz && netz.raeume) || []).forEach(function (r) {
      var q = je[r.tag] || (je[r.tag] = { spielen: 0, schauen: 0, nr: r.nr });
      q.spielen += r.spielen; q.schauen += r.schauen;
    });
    $('livesumme').textContent = netz ? T_('{0} online: {1} spielen, {2} schauen zu', netz.spielen + netz.schauen, netz.spielen, netz.schauen) : T_('Server gerade nicht erreichbar.');
    $('livetuerme').replaceChildren.apply($('livetuerme'), [opt.heute].concat(Object.keys(opt.tuerme)).map(function (tag) {
      var q = je[tag] || { spielen: 0, schauen: 0, nr: 0 }, zeile = bau('button', [bau('b', turmName(tag)), bau('span', q.spielen ? T_('{0} live', q.spielen) + (q.schauen ? ' · ' + T_('{0} schauen zu', q.schauen) : '') : T_('gerade leer'))], 'leise');
      zeile.type = 'button';
      zeile.disabled = !q.spielen;
      zeile.onclick = function () {
        $('live').hidden = true;
        if (tag === opt.tag) opt.schau(q.nr); else location.href = raumlink(tag, q.nr);
      };
      return zeile;
    }));
  }

  function frisch() {
    return hol('/online').then(function (d) { netz = d; }, function () { netz = !API && /[?&]dev\b/.test(location.search) ? PROBE : null; }).then(function () {
      if (!$('live').hidden) zeichne();
      $('zuschauen').textContent = T_('Zuschauen') + (netz && netz.spielen ? ' (' + netz.spielen + ')' : '');
    });
  }

  function kacheln(paare) {
    return bau('dl', paare.map(function (p) { return bau('div', [bau('dd', p[1]), bau('dt', T_(p[0]))]); }), 'kacheln');
  }
  function tagText(ms) { return new Date(ms).toLocaleDateString(Sprache.lang === 'de' ? 'de-CH' : 'en-GB'); }

  function person(name) {
    var platz = $('statperson');
    platz.replaceChildren();
    if (!name) return;
    hol('/profil?n=' + encodeURIComponent(name)).then(function (p) {
      platz.replaceChildren(bau('h2', p.n), kacheln([
        ['Fails', tausend(p.tode)], ['Kronen', tausend(p.oben)], ['Endlos', tausend(p.hoch) + ' m'], ['Wochenziele', p.abzeichen]
      ]));
      p.best.forEach(function (b) {
        platz.append(bau('p', [bau('span', turmName(b.tag)), bau('b', T_('{0}, wenigste Fails {1}', Rang.dauer(b.ms), b.wenig))], 'reihe'));
      });
    }).catch(function (s) { platz.replaceChildren(bau('p', T_(s === 404 ? 'Noch keine Werte zu {0}.' : 'Server gerade nicht erreichbar.', name), 'klein')); });
  }

  function statistik(name) {
    $('statistik').hidden = false;
    person(name || Konto.name());
    hol('/statistik').then(function (s) {
      $('statalle').replaceChildren(kacheln([
        ['Spieler', tausend(s.spieler)], ['Fails', tausend(s.tode)], ['Kronen', tausend(s.oben)], ['Körper gerade', tausend(s.liegt)]
      ]));
      if (s.hoch) $('statalle').append(bau('p', [bau('span', T_('Höchster im Endlos')), bau('b', s.hoch.n + ', ' + tausend(s.hoch.m) + ' m')], 'reihe'));
      $('stattop').replaceChildren.apply($('stattop'), s.top.map(function (z) {
        var li = bau('li', [z.n, bau('b', tausend(z.tode))]);
        li.onclick = function () { person(z.n); };
        return li;
      }));
      $('statseit').textContent = s.seit ? T_('Gezählt mit Konto seit {0}. Tippe auf einen Namen.', tagText(s.seit)) : T_('Noch nichts gezählt.');
    }).catch(function () { $('statseit').textContent = T_('Server gerade nicht erreichbar.'); });
  }

  function start(o) {
    opt = o;
    $('zuschauen').addEventListener('click', function () { $('live').hidden = false; zeichne(); frisch(); });
    $('livezu').addEventListener('click', function () { $('live').hidden = true; });
    $('stataufl').addEventListener('click', function () { statistik(); });
    $('statzu').addEventListener('click', function () { $('statistik').hidden = true; });
    $('livelink').addEventListener('click', function () {
      var knopf = $('livelink'), link = raumlink(opt.tag, Live.nr());
      navigator.clipboard.writeText(link).then(function () { knopf.textContent = T_('Kopiert'); }, function () { prompt(T_('Link kopieren'), link); });
      setTimeout(function () { knopf.textContent = T_('Zuschau-Link kopieren'); }, 1800);
    });
    frisch();
    setInterval(function () { if (!document.hidden) frisch(); }, 20000);
  }

  return { start: start, statistik: statistik, online: function () { return netz ? netz.spielen + netz.schauen : 0; } };
})();
