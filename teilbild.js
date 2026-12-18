var Teilbild = (function () {
  var B = 1080, H = 1350, KOPF = 190, FUSS = 110;

  function male(d) {
    var c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = B; c.height = H;
    var meine = d.turm.koerper.filter(function (k) { return k.n === d.name; });
    var hoch = d.rekord * 20;
    var unten = 0, oben = Math.max(520, hoch + 90);
    if (oben - unten > 1500) unten = oben - 1500;
    var mass = Math.min(B / d.W, (H - KOPF - FUSS) / (oben - unten));
    var links = (B - d.W * mass) / 2;
    function pt(x, y) { return [links + x * mass, H - FUSS - (y - unten) * mass]; }

    var v = g.createLinearGradient(0, 0, 0, H);
    v.addColorStop(0, '#2a1f45'); v.addColorStop(1, '#10101c');
    g.fillStyle = v; g.fillRect(0, 0, B, H);
    g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(links, KOPF, d.W * mass, H - KOPF - FUSS);

    g.save();
    g.beginPath(); g.rect(0, KOPF, B, H - KOPF - FUSS); g.clip();
    d.turm.feste.forEach(function (b) {
      if (b.y1 < unten || b.y1 > oben) return;
      var a = pt(b.x0, b.y1);
      g.fillStyle = b.art === 'krone' ? '#ffd34d' : b.art === 'fahne' || b.art === 'start' ? '#e8e2d0' : b.art === 'boden' ? '#3a3a4e' : '#8d91ab';
      g.fillRect(a[0], a[1], (b.x1 - b.x0) * mass, Math.max(3, (b.y1 - b.y0) * mass));
    });
    d.turm.koerper.forEach(function (k) {
      if (k.y < unten || k.y > oben) return;
      var p = pt(k.x, k.y), eigen = k.n === d.name, br = 22 * mass, ho = 12 * mass;
      g.globalAlpha = eigen ? 1 : 0.35;
      g.fillStyle = 'hsl(' + k.h + ',70%,58%)';
      g.fillRect(p[0] - br / 2, p[1] - ho / 2, br, ho);
      if (eigen) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(p[0] - br / 2, p[1] - ho / 2, br, ho); }
    });
    g.globalAlpha = 1;
    if (hoch > unten) {
      var q = pt(0, hoch);
      g.strokeStyle = '#ffe066'; g.lineWidth = 4; g.setLineDash([18, 14]);
      g.beginPath(); g.moveTo(links, q[1]); g.lineTo(links + d.W * mass, q[1]); g.stroke(); g.setLineDash([]);
    }
    g.restore();

    g.textAlign = 'center';
    g.fillStyle = '#fff'; g.font = 'bold 84px ui-sans-serif, system-ui, sans-serif';
    g.fillText('STEPPED ON', B / 2, 92, B - 60);
    g.font = '36px ui-sans-serif, system-ui, sans-serif'; g.fillStyle = '#ffe066';
    g.fillText(d.zeile.replace(/^STEPPED ON /, ''), B / 2, 150, B - 60);
    g.fillStyle = '#aab'; g.font = '32px ui-sans-serif, system-ui, sans-serif';
    g.fillText(d.adresse.replace(/^https?:\/\//, ''), B / 2, H - 44, B - 60);
    return { bild: c, eigene: meine.length };
  }

  function teilen(d, melde) {
    var text = d.zeile + '\n' + d.adresse;
    male(d).bild.toBlob(function (blob) {
      var datei = blob && typeof File === 'function' ? new File([blob], 'stepped-on.png', { type: 'image/png' }) : null;
      if (datei && navigator.canShare && navigator.canShare({ files: [datei] })) {
        navigator.share({ files: [datei], text: text }).catch(function () {});
        return;
      }
      if (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'stepped-on.png';
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      }
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(melde, function () {});
    }, 'image/png');
  }

  return { male: male, teilen: teilen };
})();
