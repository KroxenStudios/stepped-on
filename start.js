(function () {
  var such = new URLSearchParams(location.search), API = window.STAPEL_API || '';
  var werk = such.get('werk'), geist = such.get('geist');

  function los() {
    var s = document.createElement('script');
    s.src = 'game.js';
    document.body.appendChild(s);
  }

  function hol(pfad) {
    return fetch(API + pfad).then(function (a) { if (!a.ok) throw a.status; return a.json(); });
  }

  var vorab = window.VORAB = { werk: null, geist: null, fehlt: false };
  if (such.has('entwurf')) {
    try {
      var e = JSON.parse(localStorage.getItem('stapel:entwurf'));
      if (e && !Bauplan.pruefe(e.bau)) vorab.werk = { id: 'entwurf', name: e.name, bau: e.bau };
    } catch (x) {}
    if (vorab.werk) los(); else location.replace('bauen.html');
    return;
  }
  if (!API || !(werk || geist)) { los(); return; }
  var kette = geist ? hol('/geist?id=' + encodeURIComponent(geist)).then(function (g) {
    vorab.geist = g;
    if (g.tag.slice(0, 2) !== 'u-') return;
    return hol('/werk?id=' + g.tag).then(function (w) { vorab.werk = w; });
  }) : hol('/werk?id=' + encodeURIComponent(werk)).then(function (w) { vorab.werk = w; });
  kette.catch(function () { vorab.geist = vorab.werk = null; vorab.fehlt = true; }).then(los);
})();
