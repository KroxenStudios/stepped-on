var Konto = (function () {
  var such = new URLSearchParams(location.search);
  var KONTEN = such.get('accounts') || 'https://krox-accounts.kroxenstudios.workers.dev';
  var API = such.get('api') || window.STAPEL_API || '';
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
    login_falsch: 'Name oder Passwort falsch.',
    zu_viele_versuche: 'Zu viele Versuche, später nochmal.',
    name_vergeben: 'Der Name ist schon vergeben.',
    name_ungueltig: 'Name: 3 bis 20 Zeichen aus a-z, 0-9, _ und -.',
    name_reserviert: 'Der Name ist reserviert.',
    gesperrt: 'Das Konto ist gesperrt.',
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

  function schluessel(pw, name) {
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('krox-accounts-v1:' + name.toLowerCase()), iterations: 310000 }, k, 256);
    }).then(function (bits) {
      return Array.prototype.map.call(new Uint8Array(bits), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    });
  }

  function speichern(d) { setz(TOK, d.token); setz(USR, d.username); sitzung = null; supporter = false; }

  function anmelden(name, pw) {
    return schluessel(pw, name).then(function (key) { return anfrage(KONTEN, 'POST', '/login', { username: name, key: key }); }).then(function (d) { speichern(d); return d; });
  }
  function registrieren(name, pw) {
    var werber = lies(REF) || undefined;
    return schluessel(pw, name).then(function (key) { return anfrage(KONTEN, 'POST', '/register', { username: name, key: key, ref: werber }); }).then(function (d) { speichern(d); weg(REF); return d; });
  }
  function wiederherstellen(name, code, pw) {
    return schluessel(pw, name).then(function (key) { return anfrage(KONTEN, 'POST', '/recover', { username: name, recovery: code, newKey: key }); }).then(function (d) { speichern(d); return d; });
  }
  function abmelden() {
    var t = lies(TOK);
    if (t) anfrage(KONTEN, 'POST', '/logout', null, t).catch(function () {});
    weg(TOK); weg(USR); sitzung = null; supporter = false;
  }
  function pruefen() {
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
    name: function () { return lies(TOK) ? lies(USR) : null; },
    supporter: function () { return supporter; },
    eingeladen: function () { return !!lies(REF) && !lies(TOK); },
    einladungsCode: einladungsCode,
    anmelden: anmelden, registrieren: registrieren, wiederherstellen: wiederherstellen, abmelden: abmelden, pruefen: pruefen,
    sitzung: sitzungHolen, fehlerText: fehlerText
  };
})();
