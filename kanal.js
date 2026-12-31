const HEIM = "https://krox-accounts.kroxenstudios.workers.dev";
const WORTE = { de: { ja: "Alles klar", weiter: "Weiter", zu: "Schliessen" }, en: { ja: "Got it", weiter: "Next", zu: "Close" } };
const SATZ = /\\([\\`*_~[\]!#>|-])|`([^`\n]+)`|!\[([^\]\n]*)\]\(bild:([0-9a-f]{20}-(\d+)x(\d+))(?: (klein|halb))?\)|\[([^\]\n]+)\]\((https:\/\/[^\s)]+)\)|\*\*(?!\s)([\s\S]+?)\*\*(?!\*)|~~(?!\s)([^\n]+?)~~|\*(?!\s)([^*\n]+)\*|\b_([^_\n]+)_\b|(https:\/\/[^\s<>()]*[^\s<>().,;:!?])/g;
const PUNKT = /^(\s*)(?:([-*+])|(\d{1,3})[.)])\s+(.*)$/, NURBILD = /^!\[[^\]]*\]\(bild:[^)]+\)$/, NURLINK = /^\[[^\]]+\]\(https:\/\/[^\s)]+\)$/;

const ding = (art, eig = {}, ...drin) => { const e = Object.assign(document.createElement(art), eig); e.append(...drin); return e; };

function satz(text, basis) {
  const aus = [];
  let hier = 0;
  const roh = t => t.split("\n").forEach((z, i) => { if (i) aus.push(ding("br")); if (z) aus.push(z); });
  for (const m of text.matchAll(SATZ)) {
    const [ganz, flucht, code, alt, bild, b, h, mass, wort, ziel, fett, durch, schraeg, schraeg2, nackt] = m;
    roh(text.slice(hier, m.index));
    hier = m.index + ganz.length;
    if (flucht) aus.push(flucht);
    else if (schraeg && /\w/.test(text[m.index - 1] ?? "")) aus.push(ganz);
    else if (code) aus.push(ding("code", {}, code));
    else if (bild) {
      const i = ding("img", { alt, width: b, height: h, decoding: "async", className: mass ?? "", src: `${basis}/kanal/bild/${bild}` });
      i.addEventListener("error", () => i.remove());
      aus.push(i);
    }
    else if (ziel ?? nackt) aus.push(ding("a", { href: ziel ?? nackt, target: "_blank", rel: "noopener" }, ...(ziel ? satz(wort, basis) : [nackt.replace("https://", "")])));
    else aus.push(ding(fett ? "strong" : durch ? "s" : "em", {}, ...satz(fett ?? durch ?? schraeg ?? schraeg2, basis)));
  }
  roh(text.slice(hier));
  return aus;
}

function aufzaehlung(zeilen, basis, tief) {
  const [, rand, , nr] = zeilen[0].match(PUNKT), liste = ding(nr ? "ol" : "ul"), posten = [];
  if (nr) liste.start = +nr;
  for (const z of zeilen) {
    const p = z.match(PUNKT);
    if (p && p[1].length <= rand.length) posten.push([p[4]]);
    else posten.at(-1).push(z);
  }
  for (const [kopf, ...rest] of posten) {
    const luft = rest[0]?.match(/^\s*/)[0].length;
    liste.append(ding("li", {}, ...satz(kopf, basis), ...markdown(rest.map(q => q.slice(Math.min(luft, q.match(/^\s*/)[0].length))).join("\n"), basis, tief + 1)));
  }
  return liste;
}

const zellen = z => z.trim().replace(/^\||\|$/g, "").split("|").map(s => s.trim());

function markdown(text, basis = HEIM, tief = 0) {
  const z = String(text ?? "").replace(/\r/g, "").split("\n"), aus = [];
  if (tief > 5) return [text];
  for (let i = 0; i < z.length;) {
    const nimm = passt => { const von = i; while (i < z.length && passt(z[i], i - von)) i++; return z.slice(von, i); }, da = z[i].trim(), kopf = da.match(/^(#{1,3})\s+(.+)$/);
    if (!da) i++;
    else if (da.startsWith("```")) { i++; aus.push(ding("pre", {}, ding("code", {}, nimm(q => !q.trim().startsWith("```")).join("\n")))); i++; }
    else if (kopf) { aus.push(ding("h" + (kopf[1].length + 2), {}, ...satz(kopf[2], basis))); i++; }
    else if (/^(-{3,}|\*{3,})$/.test(da)) { aus.push(ding("hr")); i++; }
    else if (da[0] === ">") aus.push(ding("blockquote", {}, ...markdown(nimm(q => /^\s*>/.test(q)).map(q => q.replace(/^\s*> ?/, "")).join("\n"), basis, tief + 1)));
    else if (PUNKT.test(z[i])) aus.push(aufzaehlung(nimm(q => PUNKT.test(q) || /^\s+\S/.test(q)), basis, tief));
    else if (da[0] === "|" && /^\s*\|[\s:|-]+$/.test(z[i + 1] ?? "")) {
      const [oben, , ...rest] = nimm(q => q.trim()[0] === "|"), zeile = (q, art) => ding("tr", {}, ...zellen(q).map(s => ding(art, {}, ...satz(s, basis))));
      aus.push(ding("div", { className: "tafel" }, ding("table", {}, ding("thead", {}, zeile(oben, "th")), ding("tbody", {}, ...rest.map(q => zeile(q, "td"))))));
    }
    else if (NURBILD.test(da) || NURLINK.test(da)) { aus.push(ding("p", { className: NURLINK.test(da) ? "tat" : "bild" }, ...satz(da, basis))); i++; }
    else aus.push(ding("p", {}, ...satz(nimm((q, n) => !n || q.trim() && !/^\s*(#{1,3}\s|>|```|\||-{3,}$)/.test(q) && !PUNKT.test(q) && !NURBILD.test(q.trim()) && !NURLINK.test(q.trim())).map(q => q.trim()).join("\n"), basis)));
  }
  return aus;
}

const GERUEST = `
:host { all: initial; }
* { box-sizing: border-box; }
dialog { --pad: 24px; position: fixed; inset: 0; margin: auto; padding: 0; border: 0; width: min(var(--breit, 540px), calc(100vw - 24px)); height: fit-content; max-height: min(780px, calc(100dvh - var(--luft, 28px))); background: none; color: var(--schrift); font: var(--font); overflow: visible; outline: 0; user-select: text; -webkit-user-select: text; -webkit-tap-highlight-color: transparent; }
dialog[open] { display: flex; animation: herein .32s cubic-bezier(.2, .8, .3, 1); }
dialog::backdrop { background: #000000a8; }
dialog.probe { position: relative; width: min(var(--breit, 540px), 100%); max-height: 100%; animation: none; }
@keyframes herein { from { opacity: 0; transform: translateY(14px) scale(.985); } }
.blatt { position: relative; flex: 1; min-width: 0; display: flex; flex-direction: column; overflow: hidden; background: var(--grund); border: 1px solid var(--linie); border-radius: var(--rund); box-shadow: 0 24px 70px #000a; }
.innen { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; padding: var(--pad); outline: 0; }
.marke { display: block; margin: 0 0 8px; }
h2 { margin: 0 44px 12px 0; font: var(--titel); color: var(--titelfarbe, inherit); overflow-wrap: anywhere; text-wrap: balance; }
.text { overflow-wrap: anywhere; }
.text > :first-child, li > :first-child, blockquote > :first-child { margin-top: 0; }
.text > :last-child, blockquote > :last-child { margin-bottom: 0; }
p { margin: 0 0 .8em; }
h3, h4, h5 { margin: 1.2em 0 .4em; font: var(--titel); color: var(--titelfarbe, inherit); }
h3 { font-size: 1.22em; } h4 { font-size: 1.08em; } h5 { font-size: 1em; }
ul, ol { margin: 0 0 .8em; padding-left: 1.35em; }
li { margin: .22em 0; } li > :is(ul, ol) { margin: .22em 0; }
li::marker { color: var(--akzent); }
a { color: var(--verweis, var(--akzent)); text-underline-offset: 2px; }
hr { height: 1px; margin: 1.1em 0; border: 0; background: var(--linie); }
blockquote { margin: 0 0 .8em; padding: 10px 14px; border-radius: calc(var(--rund) / 2); background: var(--mulde); }
code { padding: .1em .35em; border-radius: 4px; background: var(--mulde); font: .9em ui-monospace, Consolas, monospace; }
pre { margin: 0 0 .8em; padding: 10px 14px; overflow-x: auto; border-radius: calc(var(--rund) / 2); background: var(--mulde); } pre code { padding: 0; background: none; }
.tafel { margin: 0 0 .8em; overflow-x: auto; } table { width: 100%; border-collapse: collapse; } th, td { padding: 5px 12px 5px 0; border-bottom: 1px solid var(--linie); text-align: left; }
img { max-width: 100%; height: auto; border-radius: calc(var(--rund) / 2); vertical-align: middle; }
.bild { text-align: center; } .bild img { display: inline-block; max-height: 52dvh; width: auto; } img.klein { max-width: 32%; } img.halb { max-width: 60%; }
.kopfbild { display: block; width: calc(100% + 2 * var(--pad)); max-width: none; max-height: 32dvh; margin: calc(-1 * var(--pad)) calc(-1 * var(--pad)) 18px; border-radius: 0; object-fit: cover; }
button, .tat a { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 8px 22px; border: 0; border-radius: var(--knopfrund, 9px); font: inherit; font-weight: 700; text-align: center; text-decoration: none; cursor: pointer; touch-action: manipulation; }
.ja { background: var(--akzent); color: var(--drauf); } .ja:hover { filter: brightness(1.08); }
.tat a { color: inherit; background: var(--mulde); box-shadow: inset 0 0 0 1px var(--linie); } .tat a:hover { filter: brightness(1.15); }
.zu { position: absolute; top: 10px; right: 10px; width: 40px; min-height: 40px; padding: 0; border-radius: 50%; color: inherit; background: var(--mulde); font: 400 22px/1 system-ui, sans-serif; }
:has(> .innen > .kopfbild) .zu { background: #000a; color: #fff; }
footer { display: flex; align-items: center; gap: 14px; padding: 12px var(--pad) 16px; border-top: 1px solid var(--linie); }
footer span { opacity: .75; font-variant-numeric: tabular-nums; } footer .ja { margin-left: auto; }
:focus-visible { outline: 0; } .tasten :focus-visible { outline: 3px solid var(--schrift); outline-offset: 2px; } .tasten .innen:focus-visible { outline-offset: -4px; }
@media (max-width: 560px), (max-height: 480px) { dialog { --pad: 18px; } footer { padding-block: 9px 11px; } }
@media (prefers-reduced-motion: reduce) { dialog, dialog * , dialog::before, dialog::after { animation: none !important; } }
`;

const tuch = css => { const t = new CSSStyleSheet(); t.replaceSync(css); return t; };
const passend = (z, sprache) => [z[sprache], z[sprache === "de" ? "en" : "de"]].find(w => w?.text || w?.titel) ?? {};

function bogen({ zettel, haut, sprache = "de", basis = HEIM, stelle = [1, 1], weiter, zu }) {
  const w = passend(zettel, sprache), W = WORTE[sprache] ?? WORTE.en, [nr, von] = stelle, letzter = nr === von;
  const huelle = ding("div"); huelle.dataset.kanal = zettel.id;
  const schatten = huelle.attachShadow({ mode: "open" }), teile = markdown(w.text, basis);
  const vorn = teile[0]?.className === "bild" && teile[0].querySelector("img:not([class='klein'], [class='halb'])");
  if (vorn && vorn.width >= 400 && vorn.width >= vorn.height * 1.2) { teile.shift(); vorn.className = "kopfbild"; }
  const innen = ding("div", { className: "innen" }, ...(vorn?.className === "kopfbild" ? [vorn] : []),
    ...(haut.marke ? [ding("span", { className: "marke" }, haut.marke[sprache] ?? haut.marke.de)] : []),
    ...(w.titel ? [ding("h2", { id: "titel" }, w.titel)] : []), ding("div", { className: "text" }, ...teile));
  const ja = ding("button", { type: "button", className: "ja", autofocus: true, onclick: () => weiter?.() }, letzter ? w.knopf || W.ja : W.weiter);
  const kreuz = ding("button", { type: "button", className: "zu", ariaLabel: W.zu, onclick: () => zu?.() }, "×");
  const fenster = ding("dialog", { lang: sprache, className: zettel.wichtig ? "wichtig" : "" }, ding("div", { className: "blatt" }, innen, ding("footer", {}, ...(von > 1 ? [ding("span", {}, `${nr} / ${von}`)] : []), ja), kreuz));
  fenster.setAttribute(w.titel ? "aria-labelledby" : "aria-label", w.titel ? "titel" : "KroxenStudios");
  schatten.adoptedStyleSheets = [tuch(GERUEST), tuch(haut.css)];
  schatten.append(fenster);
  return { huelle, fenster, innen, ja };
}

let offen = null;
if (globalThis.addEventListener) for (const art of ["keydown", "keypress", "keyup"]) addEventListener(art, e => {
  if (!offen) return;
  e.stopImmediatePropagation();
  if (e.key === "Tab") offen.fenster.classList.add("tasten");
  if (e.key === "Enter" && art === "keydown" && !e.repeat && !offen.huelle.shadowRoot.activeElement?.matches("a, button")) { e.preventDefault(); return offen.ja.click(); }
  const weg = { ArrowDown: 60, ArrowUp: -60, PageDown: 320, PageUp: -320 }[e.key];
  if (weg && art === "keydown") { e.preventDefault(); offen.innen.scrollBy({ top: weg }); }
}, true);

const zeig = (zettel, stelle, rest) => new Promise(fertig => {
  const ende = wie => { offen = null; b.fenster.close(); b.huelle.remove(); fertig(wie); };
  const b = bogen({ ...rest, zettel, stelle, weiter: () => ende("weiter"), zu: () => ende("zu") });
  for (const art of ["pointerdown", "pointermove", "pointerup", "mousedown", "mousemove", "mouseup", "click", "dblclick", "wheel", "touchstart", "touchmove", "touchend", "contextmenu"]) b.huelle.addEventListener(art, e => e.stopPropagation(), { passive: true });
  b.fenster.addEventListener("cancel", e => { e.preventDefault(); ende("zu"); });
  let daneben = false;
  b.fenster.addEventListener("pointerdown", e => { daneben = e.target === b.fenster; });
  b.fenster.addEventListener("click", e => { if (daneben && e.target === b.fenster && !zettel.wichtig) ende("zu"); });
  document.body.append(b.huelle);
  offen = b;
  b.fenster.showModal();
});

const lade = { hol: n => { try { return localStorage.getItem(n); } catch { return null; } }, leg: (n, v) => { try { localStorage.setItem(n, v); } catch {} } };
const ruh = ms => new Promise(r => setTimeout(r, ms));

function lausche({ spiel, haut, sprache = "de", frei = () => true, merk = lade, basis = HEIM }) {
  const fach = "kanal:" + spiel, hier = new Set(), schluessel = z => z.id + z.fassung, heute = () => new Date().toDateString();
  const kennt = () => { try { return JSON.parse(merk.hol(fach)) ?? {}; } catch { return {}; } };
  const faellig = z => {
    if (hier.has(schluessel(z))) return false;
    const [fassung, tag] = kennt()[z.id] ?? [];
    return z.rhythmus === "immer" || fassung !== z.fassung || z.rhythmus === "taeglich" && tag !== heute();
  };
  let zuletzt = 0, dran = false;
  if (navigator.webdriver) return Promise.resolve();
  async function runde() {
    if (dran) return;
    dran = true; zuletzt = Date.now();
    try {
      const r = await fetch(`${basis}/kanal/${spiel}`, { credentials: "omit", signal: AbortSignal.timeout(8000) }), { zettel } = r.ok ? await r.json() : {};
      if (!zettel) return;
      const gilt = new Set(zettel.map(z => z.id)), liste = zettel.filter(faellig);
      while (liste.length && !(document.visibilityState === "visible" && frei())) await ruh(400);
      for (const [i, z] of liste.entries()) {
        const wie = await zeig(z, [i + 1, liste.length], { haut, sprache: typeof sprache === "function" ? sprache() : sprache, basis });
        merk.leg(fach, JSON.stringify({ ...Object.fromEntries(Object.entries(kennt()).filter(([id]) => gilt.has(id))), [z.id]: [z.fassung, heute()] }));
        if (wie === "zu") { liste.forEach(q => hier.add(schluessel(q))); break; }
        hier.add(schluessel(z));
      }
    } catch (e) { console.warn("kanal", e); } finally { dran = false; }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - zuletzt > 1800000) runde(); });
  return runde();
}

const HAUT = { ...{}, css: `
dialog { --breit: 440px; --luft: 76px; --grund: #14141f; --schrift: #eeeeff; --akzent: #ffd34d; --drauf: #14141c; --linie: #2e2e46; --mulde: #26263a; --rund: 14px; --knopfrund: 10px; --verweis: #ffe066; --titel: 800 17px/1.3 ui-sans-serif, system-ui, "Segoe UI", sans-serif; --font: 15px/1.5 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
dialog::backdrop { background: rgba(8, 8, 16, .78); backdrop-filter: blur(3px); }
dialog::before { content: ""; position: absolute; z-index: 1; top: -25px; left: 34px; width: 26px; height: 26px; border-radius: 4px; background: radial-gradient(circle at 32% 42%, #14141c 0 2px, #0000 2.6px), radial-gradient(circle at 68% 42%, #14141c 0 2px, #0000 2.6px), #ffd34d; animation: plumps .55s .12s cubic-bezier(.5, 0, .8, .6) backwards; transform-origin: 50% 100%; }
@keyframes plumps { 0% { transform: translateY(-46vh) rotate(-30deg); } 72% { transform: none; } 82% { transform: scale(1.3, .62); } 100% { transform: none; } }
h2 { font-size: 27px; line-height: 1.12; letter-spacing: 1.5px; text-transform: uppercase; }
h3, h4, h5 { --titelfarbe: #ffd34d; }
footer { border-top: 0; padding-top: 4px; } .ja { flex: 1; }
.wichtig .blatt { border-color: #ff7a59; }
` };

export const kanal = wahl => lausche({ spiel: "stapel", haut: HAUT, ...wahl });
