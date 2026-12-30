var Werkstatt = (function () {
  var API = window.STAPEL_API || '', T_ = Sprache.t, c = null, art = 'neu';
  var $ = function (i) { return document.getElementById(i); };

  function zeichne(leib) {
    var kopf = Nachruhm.bau('div', undefined, 'raster drei'), liste = Nachruhm.bau('div');
    [['neu', 'Neu'], ['beliebt', 'Beliebt'], ['meine', 'Meine']].forEach(function (a) {
      kopf.append(Nachruhm.knopf(T_(a[1]), function () { art = a[0]; zeichne(leib); }, art === a[0]));
    });
    leib.replaceChildren(Nachruhm.knopf(T_('Selber bauen'), function () { location.href = 'bauen.html'; }, true), kopf, liste);
    if (!API) return;
    var gefragt = art;
    var holen = art === 'meine' ? Nachruhm.ruf('/werke?art=meine') : fetch(API + '/werke?art=' + art).then(function (a) { return a.json(); });
    holen.then(function (d) {
      if (gefragt !== art) return;
      if (!d.werke.length) liste.append(Nachruhm.bau('p', T_('Noch keine Türme.'), 'klein frei'));
      d.werke.forEach(function (w) {
        var zeile = Nachruhm.bau('div', undefined, 'reihe turm');
        var spiel = Nachruhm.knopf('', function () { location.search = '?werk=' + w.id; });
        spiel.append(Nachruhm.bau('b', w.name), Nachruhm.bau('span', T_('von {0} \u00b7 {1} Spieler \u00b7 {2} oben', w.n, w.spiele, w.kronen)));
        zeile.append(spiel);
        if (art === 'meine') zeile.append(Nachruhm.knopf('\u00d7', function () {
          if (confirm(T_('Turm "{0}" löschen?', w.name))) Nachruhm.ruf('/werk/weg', { id: w.id }).then(function () { zeichne(leib); });
        }));
        liste.append(zeile);
      });
    }).catch(function () { liste.append(Nachruhm.bau('p', T_(art === 'meine' && !c.konto() ? 'Nur mit Konto.' : 'Server gerade nicht erreichbar.'), 'klein frei')); });
  }

  function teilen(adresse, knopf, vorher) {
    var fertig = function () { knopf.textContent = T_('Kopiert'); setTimeout(function () { knopf.textContent = vorher; }, 2000); };
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) navigator.share({ url: adresse }).catch(function () {});
    else navigator.clipboard.writeText(adresse).then(fertig, function () { prompt(T_('Link kopieren'), adresse); });
  }

  function adresse(q) {
    return (location.protocol === 'file:' ? 'https://stapel-turm.kroxenstudios.workers.dev/' : location.origin + location.pathname) + q;
  }

  function hochladen(werk) {
    var leib = Nachruhm.deck('hoch', 'DU WARST OBEN'), name = document.createElement('input'), satz = Nachruhm.bau('p', '', 'regel');
    var roh = JSON.stringify(werk.bau), beleg = null;
    try { beleg = JSON.parse(localStorage.getItem('stapel:beweis')); } catch (e) {}
    name.maxLength = 28; name.placeholder = T_('Name des Turms'); name.value = werk.name || '';
    var los = Nachruhm.knopf(T_('Veröffentlichen'), function () {
      if (!c.konto()) { satz.textContent = T_('Zum Veröffentlichen bitte zuerst im Menü anmelden.'); return; }
      if (!beleg || beleg.bau !== roh) return;
      los.disabled = true;
      satz.textContent = T_('Der Server spielt deinen Lauf nach ...');
      Nachruhm.ruf('/werk', { name: name.value, bau: werk.bau, lauf: beleg.lauf }).then(function (d) {
        var link = adresse('?werk=' + d.id);
        satz.textContent = T_('Dein Turm ist online.');
        var k = Nachruhm.knopf(T_('Link kopieren'), function () { teilen(link, k, T_('Link kopieren')); }, true);
        leib.replaceChildren(satz, k, Nachruhm.knopf(T_('Zum Turm'), function () { location.search = '?werk=' + d.id; }));
      }).catch(function (grund) {
        los.disabled = false;
        satz.textContent = T_(grund === 'name' ? 'Der Name braucht mindestens 3 Zeichen.' : grund === 'voll' ? 'Du hast schon 30 Türme, lösch erst einen.' : grund === 'nicht_belegt' ? 'Der Server konnte den Lauf nicht nachvollziehen. Spiel ihn nochmal.' : 'Das hat nicht geklappt ({0}).', grund);
      });
    }, true);
    leib.append(name, los, satz, Nachruhm.knopf(T_('Weiter bauen'), function () { location.href = 'bauen.html'; }));
    leib.parentNode.lastChild.remove();
    $('hoch').hidden = false;
  }

  function start(o) {
    c = o;
    var leib = Nachruhm.deck('werkstatt', 'WERKSTATT');
    $('werkauf').onclick = function () { $('werkstatt').hidden = false; zeichne(leib); };
  }

  return { start: start, hochladen: hochladen, teilen: teilen, adresse: adresse };
})();
