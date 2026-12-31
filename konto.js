var Konto = (function () {
  var such = new URLSearchParams(location.search);
  var hier = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var KONTEN = hier ? 'http://' + location.hostname + ':8799' : 'https://krox-accounts.kroxenstudios.workers.dev';
  var API = window.STAPEL_API || '';
  var TOK = 'krox-token', USR = 'krox-user';
  var sitzung = null, supporter = false;
  var REF = 'krox-ref';
  (function () {
    var r = String(such.get('ref') || '').toUpperCase().replace(/[^A-Z2-9]/g, '');
    if (r.length === 8) { try { localStorage.setItem(REF, r); } catch (e) {} }
  })();

  function lies(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function setz(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function weg(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var TEXTE = {
    netz: 'Server gerade nicht erreichbar.'
  };
  function fehlerText(code) { return TEXTE[code] ? Sprache.t(TEXTE[code]) : Sprache.t('Das hat nicht geklappt ({0}).', code); }

  function anfrage(basis, methode, pfad, body, token) {
    var h = {};
    if (body) h['content-type'] = 'application/json';
    if (token) h.authorization = 'Bearer ' + token;
    return fetch(basis + pfad, { method: methode, headers: h, body: body ? JSON.stringify(body) : undefined })
      .catch(function () { throw { code: 'netz' }; })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) throw { code: d.error || 'fehler', status: r.status, daten: d };
          return d;
        });
      });
  }

  var zugang = import(KONTEN + '/konto/krox-konto.js').then(function (m) {
    return m.kroxKonto({ client: 'stapel', basis: KONTEN, token: function () { return lies(TOK); } });
  });
  zugang.then(function (z) { z.zaehlen(); }).catch(function () {});

  function anmelden(eig) {
    return zugang.then(function (z) { return z.anmelden(Object.assign({ sprache: Sprache.lang, ref: lies(REF) || '' }, eig)); }, function () { throw { code: 'netz' }; });
  }
  function ankommen() {
    return zugang.then(function (z) { return z.rueckkehr(); }).then(function (d) {
      if (!d) return false;
      setz(TOK, d.token); setz(USR, d.username); weg(REF);
      location.reload();
      return true;
    }).catch(function () { return false; });
  }

  function abmelden() {
    var t = lies(TOK);
    if (t) anfrage(KONTEN, 'POST', '/logout', null, t).catch(function () {});
    weg(TOK); weg(USR); sitzung = null; supporter = false;
  }
  function pruefen() {
    return ankommen().then(function (neu) { return neu ? null : wer(); });
  }
  function wer() {
    var t = lies(TOK);
    if (!t) return Promise.resolve(null);
    return anfrage(KONTEN, 'GET', '/me', null, t).then(function (m) { setz(USR, m.username); return m.username; }).catch(function (e) {
      if (e.status === 401) { weg(TOK); weg(USR); }
      return e.status === 401 ? null : lies(USR);
    });
  }

  function sitzungHolen(neu) {
    if (!API || !lies(TOK)) return Promise.resolve(null);
    if (sitzung && !neu) return Promise.resolve(sitzung);
    return anfrage(KONTEN, 'POST', '/sso', { ziel: 'stapel' }, lies(TOK))
      .then(function (t) { return anfrage(API, 'POST', '/sso', { ticket: t.ticket }); })
      .then(function (s) { sitzung = s.sitzung; supporter = !!s.supporter; return sitzung; })
      .catch(function () { return null; });
  }

  function einladungsCode() {
    var t = lies(TOK);
    if (!t) return Promise.resolve(null);
    return anfrage(KONTEN, 'GET', '/ref', null, t).then(function (d) { return d.code || null; }).catch(function () { return null; });
  }

  return {
    wurzel: KONTEN,
    name: function () { return lies(TOK) ? lies(USR) : null; },
    supporter: function () { return supporter; },
    eingeladen: function () { return !!lies(REF) && !lies(TOK); },
    einladungsCode: einladungsCode,
    einstellungen: function () { zugang.then(function (z) { if (!window.open(z.seite, '_blank')) location.href = z.seite; }).catch(function () {}); },
    anmelden: anmelden, abmelden: abmelden, pruefen: pruefen,
    sitzung: sitzungHolen, fehlerText: fehlerText
  };
})();
