var Zier = (function () {
  var koerper = [
    { id: '', ab: 0, name: 'Schlicht' },
    { id: 'rand', ab: 5, name: 'Silberrand' },
    { id: 'streifen', ab: 15, name: 'Streifen' },
    { id: 'schein', ab: 40, name: 'Heiligenschein' },
    { id: 'krone', ab: 100, name: 'Krönchen' },
    { id: 'regen', ab: 250, name: 'Regenbogen' }
  ];
  var sprueche = [
    { id: 0, ab: 0, text: '' },
    { id: 1, ab: 3, text: 'bitte nicht drängeln' },
    { id: 2, ab: 3, text: 'hier ging es schief' },
    { id: 3, ab: 10, text: 'gern geschehen' },
    { id: 4, ab: 10, text: 'spring du erstmal' },
    { id: 5, ab: 30, text: 'ich war nah dran' },
    { id: 6, ab: 75, text: 'auf meinen schultern' },
    { id: 7, ab: 200, text: 'tragende säule' }
  ];

  function darf(punkte, zier, spruch) {
    var z = koerper.filter(function (k) { return k.id === zier; })[0], s = sprueche[spruch];
    return !!z && !!s && punkte >= z.ab && punkte >= s.ab;
  }

  return { koerper: koerper, sprueche: sprueche, darf: darf };
})();
if (typeof module !== 'undefined') module.exports = Zier;
