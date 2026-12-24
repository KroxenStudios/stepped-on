var Wahrzeichen = (function () {
  var alle = [
    [6, 'Giraffe', 'Giraffe', 'Das höchste Landtier, Bullen werden bis zu 6 m hoch. Im Hals stecken trotzdem nur sieben Wirbel, so viele wie bei dir.', 'The tallest land animal, bulls reach up to 6 m. That neck still has only seven vertebrae, same as yours.'],
    [26, 'Brandenburger Tor', 'Brandenburg Gate', '1791 fertig geworden. Die Quadriga oben drauf hat Napoleon 1806 nach Paris mitgenommen, 1814 kam sie zurück.', 'Finished in 1791. Napoleon took the chariot on top to Paris in 1806, it came back in 1814.'],
    [56, 'Schiefer Turm von Pisa', 'Leaning Tower of Pisa', 'Baubeginn 1173, fertig erst rund 200 Jahre später. Schief steht er, weil der Boden auf der Südseite weich ist.', 'Started in 1173, finished about 200 years later. It leans because the ground on the south side is soft.'],
    [93, 'Freiheitsstatue', 'Statue of Liberty', '93 m mit Sockel, ein Geschenk aus Frankreich, 1886 eingeweiht. Das Grün ist Patina, darunter ist Kupfer.', '93 m with the pedestal, a gift from France, dedicated in 1886. The green is patina, underneath it is copper.'],
    [116, 'Hyperion', 'Hyperion', 'Ein Küstenmammutbaum in Kalifornien und der höchste bekannte lebende Baum der Erde.', 'A coast redwood in California and the tallest known living tree on earth.'],
    [139, 'Cheops-Pyramide', 'Great Pyramid of Giza', 'Ursprünglich fast 147 m. Sie war etwa 3800 Jahre lang das höchste Bauwerk der Welt.', 'Originally almost 147 m. It was the tallest structure on earth for about 3800 years.'],
    [157, 'Kölner Dom', 'Cologne Cathedral', 'Baubeginn 1248, fertig 1880. Nach 632 Jahren war er für kurze Zeit das höchste Gebäude der Welt.', 'Started 1248, finished 1880. After 632 years it was briefly the tallest building in the world.'],
    [182, 'Statue of Unity', 'Statue of Unity', 'Die höchste Statue der Welt, 2018 in Indien eingeweiht. Sie zeigt Vallabhbhai Patel.', 'The tallest statue in the world, unveiled in India in 2018. It shows Vallabhbhai Patel.'],
    [330, 'Eiffelturm', 'Eiffel Tower', '1889 zur Weltausstellung gebaut und eigentlich nur für 20 Jahre gedacht. Im Sommer wird er durch die Wärme einige Zentimeter höher.', 'Built for the 1889 world fair and meant to stand only 20 years. Summer heat makes it a few centimetres taller.'],
    [443, 'Empire State Building', 'Empire State Building', 'In gut einem Jahr gebaut, 1931 eröffnet. In die Spitze schlägt etwa 25 Mal pro Jahr der Blitz ein.', 'Built in little more than a year, opened 1931. Lightning hits the tip about 25 times a year.'],
    [632, 'Shanghai Tower', 'Shanghai Tower', 'Er verdreht sich nach oben um rund 120 Grad. So hat der Wind deutlich weniger Angriffsfläche.', 'It twists by about 120 degrees on the way up, which takes a good part of the wind load off.'],
    [828, 'Burj Khalifa', 'Burj Khalifa', 'Seit 2010 das höchste Gebäude der Welt. An der Spitze ist es ein paar Grad kühler als unten auf der Strasse.', 'The tallest building in the world since 2010. The top is a few degrees cooler than the street below.'],
    [979, 'Salto Ángel', 'Angel Falls', 'Der höchste Wasserfall der Erde, in Venezuela. Viel Wasser kommt unten nur noch als Nebel an.', 'The highest waterfall on earth, in Venezuela. Much of the water arrives at the bottom as mist.'],
    [2962, 'Zugspitze', 'Zugspitze', 'Der höchste Berg Deutschlands. Gezählt wird ab Meeresspiegel, nicht ab dem Fuss des Bergs.', 'The highest mountain in Germany. The height counts from sea level, not from the foot of the mountain.'],
    [4478, 'Matterhorn', 'Matterhorn', 'Erstmals 1865 bestiegen. Von den sieben Männern sind beim Abstieg vier tödlich abgestürzt.', 'First climbed in 1865. Four of the seven men fell to their death on the way down.'],
    [4806, 'Mont Blanc', 'Mont Blanc', 'Der höchste Berg der Alpen. Oben liegt eine dicke Eiskappe, darum misst man jedes Mal etwas anderes.', 'The highest mountain in the Alps. A thick ice cap sits on top, so every survey gets a slightly different number.'],
    [5895, 'Kilimandscharo', 'Kilimanjaro', 'Der höchste Berg Afrikas und ein alter Vulkan. Seine Gletscher schrumpfen seit über hundert Jahren.', 'The highest mountain in Africa and an old volcano. Its glaciers have been shrinking for more than a century.'],
    [6190, 'Denali', 'Denali', 'Der höchste Berg Nordamerikas, in Alaska. Vom Fuss bis zum Gipfel ragt er weiter auf als der Everest.', 'The highest mountain in North America, in Alaska. From base to summit it rises further than Everest.'],
    [6961, 'Aconcagua', 'Aconcagua', 'In Argentinien, der höchste Berg ausserhalb Asiens.', 'In Argentina, the highest mountain outside Asia.'],
    [8611, 'K2', 'K2', 'Der zweithöchste Berg der Erde. Er gilt als deutlich gefährlicher als der Everest.', 'The second highest mountain on earth, considered far more dangerous than Everest.'],
    [8849, 'Mount Everest', 'Mount Everest', 'Der höchste Punkt über dem Meer. Er wächst noch immer um ein paar Millimeter pro Jahr.', 'The highest point above sea level. It still grows a few millimetres every year.'],
    [11000, 'Reiseflughöhe', 'Cruising altitude', 'Hier oben fliegen Verkehrsflugzeuge. Draussen sind um die -55 Grad und nicht mal ein Viertel vom Luftdruck unten.', 'This is where airliners fly. Outside it is around -55 degrees with less than a quarter of the air pressure at the ground.'],
    [100000, 'Kármán-Linie', 'Kármán line', 'Die übliche Grenze zum Weltraum. Zum Fliegen ist die Luft hier viel zu dünn. Die USA zählen schon ab etwa 80 km.', 'The usual border to space. The air up here is far too thin to fly on. The US already counts from about 80 km.']
  ].map(function (z) { return { m: z[0], geo: z[0], de: z[1], en: z[2], wissen: { de: z[3], en: z[4] } }; });
  var ANLAUF = 60;
  alle.forEach(function (w, i) {
    if (w.m > 1000) w.geo = alle[i - 1].geo + ANLAUF;
  });

  function davor(passt) {
    var i = alle.length;
    while (i--) if (passt(alle[i])) return i;
    return -1;
  }
  function rakete(a, b) { return !!b && b.m - a.m > b.geo - a.geo; }
  function meter(y) {
    var u = y / 20, i = davor(function (w) { return w.geo * 20 + 40 < y; });
    if (i < 0) return u;
    var a = alle[i], b = alle[i + 1];
    return rakete(a, b) ? b.m - (b.geo - u) : a.m + (u - a.geo);
  }
  function ort(m) {
    var i = davor(function (w) { return w.m <= m; });
    if (i < 0) return m * 20;
    var a = alle[i], b = alle[i + 1];
    if (!rakete(a, b)) return (a.geo + m - a.m) * 20;
    return m > b.m - (b.geo - a.geo) ? (b.geo - (b.m - m)) * 20 : a.geo * 20 + (m > a.m ? 40 : 0);
  }

  function naechstes(y) {
    for (var i = 0; i < alle.length; i++) if (alle[i].geo * 20 > y) return alle[i];
    return null;
  }
  function zwischen(von, bis) {
    return alle.filter(function (w) { return w.geo * 20 > von + 1 && w.geo * 20 <= bis + 1; }).pop() || null;
  }
  return { alle: alle, naechstes: naechstes, zwischen: zwischen, meter: meter, ort: ort };
})();
if (typeof module !== 'undefined') module.exports = Wahrzeichen;
