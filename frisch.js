var Frisch = (function () {
  var HALTBAR = 6 * 3600e3, GNADE = 60e3, SPUR = 'stapel:rueckweg';

  function erreichbar() {
    return fetch(location.pathname, { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok; }, function () { return false; });
  }

  function halte(o) {
    var geboren = Date.now(), frist = 0, unterwegs = false, wecker = 0, schild = document.getElementById('frisch');

    function spaeter(ms) { clearTimeout(wecker); wecker = setTimeout(schau, ms); }

    function schau() {
      if (unterwegs || Date.now() - geboren < HALTBAR) return;
      if (!document.hidden) {
        if (!frist) {
          frist = Date.now() + GNADE;
          schild.hidden = false;
          spaeter(GNADE);
        }
        if (Date.now() < frist) return;
      }
      if (!o.ruhig()) { if (!document.hidden) spaeter(700); return; }
      unterwegs = true;
      erreichbar().then(function (da) {
        unterwegs = false;
        if (!da || !o.ruhig()) return;
        unterwegs = true;
        try { sessionStorage.setItem(SPUR, JSON.stringify(o.packe())); } catch (e) {}
        location.reload();
      });
    }

    schild.addEventListener('click', function () { frist = 1; schau(); });
    document.addEventListener('visibilitychange', schau);
    setInterval(schau, 30e3);
  }

  function spur() {
    try {
      var roh = sessionStorage.getItem(SPUR);
      sessionStorage.removeItem(SPUR);
      return JSON.parse(roh);
    } catch (e) { return null; }
  }

  return { halte: halte, spur: spur };
})();
