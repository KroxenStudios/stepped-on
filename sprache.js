var Sprache = (function () {
  var such = new URLSearchParams(location.search), wahl = such.get('lang');
  try {
    if (wahl === 'de' || wahl === 'en') localStorage.setItem('stapel:sprache', wahl);
    else wahl = localStorage.getItem('stapel:sprache');
  } catch (e) {}
  var lang = wahl || (/^de/i.test(navigator.language || '') ? 'de' : 'en');

  var EN = {
    'Turm vom': 'Tower of',
    'Neue Version: lädt in einer Minute neu, dein Stand bleibt': 'Update: reloads in a minute, your progress stays',
    'Rakete! +{0} m': 'Rocket! +{0} m',
    'Schliessen': 'Close',
    'Rangliste': 'Ranks',
    'Mehr': 'More',
    'MEHR': 'MORE',
    'Als Gast spielen': 'Play as guest',
    '{0} körper': '{0} bodies',
    'vorne: {0} mit {1} m': 'leading: {0} at {1} m',
    'noch {0} m bis {1}': '{0} m to {1}',
    '{0} überholt, platz {1}': 'passed {0}, rank {1}',
    'du führst den endlosen turm an': 'you lead the endless tower',
    'Ziehen, loslassen, springen. Der Boden ist tödlich.': 'Drag, release, jump. The ground kills.',
    'Wer stirbt, bleibt liegen.': 'Whoever dies stays there.',
    'Für alle.': 'For everyone.',
    'Jeder Fail baut den Weg nach oben.': 'Every fail builds the way up.',
    'angemeldet als': 'signed in as',
    'Los': 'Go',
    'Weiterspielen': 'Resume',
    'Abmelden': 'Sign out',
    'Du wurdest eingeladen. Erstelle ein Konto, dann zählt die Einladung.': 'You were invited. Create an account and the invite counts.',
    'KroxenStudios-Konto': 'KroxenStudios account',
    'Passwort': 'Password',
    'Mit KroxenStudios-Konto anmelden': 'Sign in with KroxenStudios account',
    'Konto erstellen': 'Create account',
    'Als Gast spielen (Körper nur bei dir)': 'Play as guest (your bodies stay local)',
    'Passwort vergessen?': 'Forgot password?',
    'Zuschauen': 'Spectate',
    'Datenschutz': 'Privacy',
    'Dein Wiederherstellungscode. Ohne ihn ist das Konto bei vergessenem Passwort weg.': 'Your recovery code. Without it a forgotten password means the account is gone.',
    'Gespeichert': 'Saved it',
    'Wer sich über deinen Link ein neues Konto erstellt, macht dich sofort zum Supporter (Abzeichen im Spiel, dazu 1000 Coins für Junkwing, bis zu 20 Mal). Gleiches Netzwerk zählt nicht.': 'Anyone creating a new account through your link makes you a supporter right away (badge in game plus 1000 Junkwing coins, up to 20 times). Same network does not count.',
    'Link kopieren': 'Copy link',
    'Kopiert': 'Copied',
    'Zurück': 'Back',
    'OBEN': 'TOP',
    'Teilen': 'Share',
    'Stand teilen': 'Share progress',
    'Weiter rumhüpfen': 'Keep hopping',
    'Menü': 'Menu',
    'Chat': 'Chat',
    'Nachricht, Enter sendet': 'Message, Enter sends',
    'Senden': 'Send',
    'Code aus der Registrierung': 'Code from sign-up',
    'Neues Passwort': 'New password',
    'Passwort setzen': 'Set password',
    'ZURÜCKSETZEN': 'RESET',
    'Name, Wiederherstellungscode und neues Passwort. Danach bekommst du einen neuen Code.': 'Name, recovery code and new password. You get a new code afterwards.',
    'rekord': 'best',
    'fails': 'fails',
    'körper im turm': 'bodies in tower',
    'seil': 'rope',
    'Feuer!': 'On fire!',
    'Doppelfeuer!': 'Double fire!',
    'INFERNO!': 'INFERNO!',
    'KANONE!': 'CANNON!',
    'Mondschwerkraft!': 'Moon gravity!',
    '+{0} m': '+{0} m',
    '{0}er Serie': '{0} in a row',
    '{0} m, neuer Rekord': '{0} m, new best',
    'noch {0} m bis Fahne {1}': '{0} m to flag {1}',
    'doppelsprung bereit': 'double jump ready',
    'doppelsprung in {0} s': 'double jump in {0} s',
    'Supporter': 'Supporter',
    'Fahne {0} von {1}': 'Flag {0} of {1}',
    'seil leer, erst wieder landen': 'rope empty, land first',
    'zu weit weg': 'too far away',
    'hier geht noch kein seil': 'no rope down here',
    'tippe auf einen block: seil': 'tap a block: rope',
    'auf dir selbst gelandet': 'landed on yourself',
    'danke {0}': 'thanks {0}',
    'kopiert': 'copied',
    'du bist Punkt {0} im Wochenziel': 'you are dot {0} of the weekly goal',
    'Zeit {0} · {1} Fails · {2}x auf anderen gelandet': 'Time {0} · {1} fails · landed on others {2}x',
    'STEPPED ON {0} | oben in {1} | {2} Fails | {3}x auf anderen gelandet': 'STEPPED ON {0} | topped in {1} | {2} fails | {3}x landed on others',
    'STEPPED ON {0} | {1} m | {2} Fails': 'STEPPED ON {0} | {1} m | {2} fails',
    'Körper verschwinden nach {0}.': 'Bodies vanish after {0}.',
    'Körper bleiben bis zum Tagesende liegen.': 'Bodies stay until the day ends.',
    '{0} Tagen': '{0} days',
    '{0} Std': '{0} h',
    'vorbei': 'over',
    '{0} Tage': '{0} days',
    'Wochenziel {0} / {1}': 'Weekly goal {0} / {1}',
    'ZIEL ERREICHT': 'GOAL REACHED',
    'WOCHENZIEL': 'WEEKLY GOAL',
    '{0} von {1} Spielern in dieser Woche, noch {2}.': '{0} of {1} players this week, {2} left.',
    ' ({0} darüber)': ' ({0} extra)',
    'Du bist Punkt {0}.': 'You are dot {0}.',
    'Spring einmal, dann zählst du mit.': 'Jump once and you count.',
    'Mit KroxenStudios-Konto zählst du als Punkt. Gäste zählen nicht.': 'With a KroxenStudios account you count as a dot. Guests do not.',
    'Name und Passwort eintragen.': 'Enter name and password.',
    'Name, Code und neues Passwort eintragen.': 'Enter name, code and new password.',
    'Name oder Passwort falsch.': 'Wrong name or password.',
    'Zu viele Versuche, später nochmal.': 'Too many attempts, try later.',
    'Der Name ist schon vergeben.': 'That name is taken.',
    'Name: 3 bis 20 Zeichen aus a-z, 0-9, _ und -.': 'Name: 3 to 20 characters of a-z, 0-9, _ and -.',
    'Der Name ist reserviert.': 'That name is reserved.',
    'Das Konto ist gesperrt.': 'This account is banned.',
    'Server gerade nicht erreichbar.': 'Server unreachable right now.',
    'Das hat nicht geklappt ({0}).': 'That did not work ({0}).',
    'Name oder Code falsch.': 'Wrong name or code.',
    '{0} live': '{0} live',
    '{0} schauen zu': '{0} watching',
    'niemand da zum zuschauen': 'nobody to watch yet',
    'chatten geht nur mit konto': 'chat needs an account',
    'Du schaust {0} zu': 'Watching {0}',
    'Aufhören': 'Stop',
    'All-time Rangliste': 'All-time leaderboard',
    'RANGLISTE': 'RANKS',
    'Schnellste': 'Fastest',
    'Wenigste Fails': 'Fewest fails',
    'Run neu starten': 'Restart run',
    'Neuer Run': 'New run',
    'Heute': 'Today',
    'Keksfabrik': 'Cookie Factory',
    'Endlos': 'Endless',
    'Fahne {0}': 'Flag {0}',
    'noch keine höhe eingetragen. hol dir Platz 1.': 'no height on record yet. take first place.',
    'Gewertet wird die grösste Höhe mit Konto im endlosen Turm.': 'Ranked by the greatest height reached with an account in the endless tower.',
    'Uhrwerk': 'Clockwork',
    'Nadelöhr': 'Needle Eye',
    'Mondbasis': 'Moon Base',
    'noch niemand oben. hol dir Platz 1.': 'nobody on top yet. take first place.',
    'Gewertet werden Runs mit Konto auf den Dauertürmen, vom ersten Sprung bis zur Krone.': 'Only account runs on the permanent towers count, from first jump to crown.'
  };

  function t(s) {
    var w = lang === 'en' && EN[s] !== undefined ? EN[s] : s, a = arguments;
    return w.replace(/\{(\d)\}/g, function (ganz, n) { return a[+n + 1] === undefined ? ganz : a[+n + 1]; });
  }

  function seite(wurzel) {
    if (lang !== 'en') return;
    document.documentElement.lang = 'en';
    var lauf = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT), k;
    while ((k = lauf.nextNode())) {
      var roh = k.nodeValue.trim().replace(/\s+/g, ' ');
      if (roh && EN[roh] !== undefined) k.nodeValue = k.nodeValue.replace(k.nodeValue.trim(), EN[roh]);
    }
    wurzel.querySelectorAll('[placeholder]').forEach(function (e) { e.placeholder = t(e.placeholder); });
  }

  function wer(n) { return lang === 'en' ? String(n).replace(/^du$/, 'you').replace(/^gast(?= |$)/, 'guest') : n; }

  return { t: t, seite: seite, wer: wer, lang: lang };
})();
