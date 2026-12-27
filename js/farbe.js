// Design: eigene Akzentfarbe, Linienfarbe, Hintergrund und Schrift.
// Aus wenigen Angaben rechnet die App alle Farben der Oberfläche aus.
// Die Zeichnungen der Übungen sind olivgrün gespeichert; ein berechneter CSS-Filter färbt sie
// in jede gewählte Farbe um (Verfahren: zuerst schwarz, dann invert/sepia/saturate/hue-rotate/
// brightness/contrast, die Werte sucht ein kleines Optimierungsverfahren).

export const OLIV = '#A4C06D';

export const FARBEN = [
  { name: 'Oliv', wert: '#A4C06D' },
  { name: 'Gras', wert: '#6BD15A' },
  { name: 'Mint', wert: '#5FD3B0' },
  { name: 'Eisblau', wert: '#6EC3EA' },
  { name: 'Gold', wert: '#E0B95B' },
  { name: 'Orange', wert: '#F0954A' },
  { name: 'Rot', wert: '#EE6A5F' },
  { name: 'Lila', wert: '#A98BF0' },
  { name: 'Weiss', wert: '#E6E6E6' },
];

// Fertige Farbschemata (Startpunkte, danach frei änderbar)
export const SCHEMATA = [
  { id: 'oliv', name: 'Oliv', akzent: '#A4C06D', linien: '', grund: 'getoent' },
  { id: 'oliv-gold', name: 'Oliv & Gold', akzent: '#D8B25A', linien: '#A4C06D', grund: 'getoent' },
  { id: 'gold', name: 'Schwarz & Gold', akzent: '#E0B95B', linien: '', grund: 'getoent' },
  { id: 'gras', name: 'Grasgrün', akzent: '#6BD15A', linien: '', grund: 'getoent' },
  { id: 'eis', name: 'Eis', akzent: '#6EC3EA', linien: '', grund: 'schwarz' },
];

export const GRUENDE = {
  getoent: { name: 'Getönt', text: 'Fast schwarz, im Ton deiner Farbe' },
  schwarz: { name: 'Schwarz', text: 'Neutrales Schwarz ohne Farbstich' },
};

export const SCHRIFTEN = {
  futur: {
    name: 'Futuristisch',
    probe: 'Chakra Petch',
    anzeige: "'Chakra Petch', 'Inter', system-ui, sans-serif",
    sans: "Inter, system-ui, -apple-system, sans-serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
    css: 'family=Chakra+Petch:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600',
  },
  sport: {
    name: 'Sportlich',
    probe: 'Barlow Condensed',
    anzeige: "'Barlow Condensed', 'Barlow', system-ui, sans-serif",
    sans: "Barlow, system-ui, -apple-system, sans-serif",
    mono: "'IBM Plex Mono', ui-monospace, monospace",
    css: 'family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;600',
  },
  modern: {
    name: 'Modern',
    probe: 'Space Grotesk',
    anzeige: "'Space Grotesk', system-ui, sans-serif",
    sans: "'DM Sans', system-ui, -apple-system, sans-serif",
    mono: "'Space Mono', ui-monospace, monospace",
    css: 'family=Space+Grotesk:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Space+Mono:wght@400;700',
  },
  rund: {
    name: 'Rund',
    probe: 'Nunito',
    anzeige: "'Nunito', system-ui, sans-serif",
    sans: "'Nunito', system-ui, -apple-system, sans-serif",
    mono: "'Fira Code', ui-monospace, monospace",
    css: 'family=Nunito:wght@400;600;700;800&family=Fira+Code:wght@400;600',
  },
  iphone: {
    name: 'iPhone',
    probe: 'Systemschrift',
    anzeige: "-apple-system, 'SF Pro Display', system-ui, sans-serif",
    sans: "-apple-system, 'SF Pro Text', system-ui, sans-serif",
    mono: "ui-monospace, 'SF Mono', Menlo, monospace",
    css: '',
  },
};

export const schriftUrl = (id) => {
  const s = SCHRIFTEN[id] || SCHRIFTEN.futur;
  return s.css ? `https://fonts.googleapis.com/css2?${s.css}&display=swap` : '';
};

// ---------- Farbrechnung ----------

export function hexZuRgb(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export const rgbZuHex = (rgb) => `#${rgb.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

export function rgbZuHsl([r, g, b]) {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const min = Math.min(R, G, B);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === R) h = (G - B) / d + (G < B ? 6 : 0);
  else if (max === G) h = (B - R) / d + 2;
  else h = (R - G) / d + 4;
  return [h * 60, s, l];
}

export function hslZuRgb([h, s, l]) {
  const hue = (((h % 360) + 360) % 360) / 360;
  if (s === 0) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const kanal = (t) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return [kanal(hue + 1 / 3) * 255, kanal(hue) * 255, kanal(hue - 1 / 3) * 255];
}

// Relative Helligkeit nach WCAG
export function luminanz(rgb) {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Eine Farbe, die auf dunklem Grund gut sichtbar ist (zu dunkle Farben werden aufgehellt)
export function sichtbar(hex) {
  const rgb = hexZuRgb(hex) || hexZuRgb(OLIV);
  const [h, s, l] = rgbZuHsl(rgb);
  if (luminanz(rgb) >= 0.18 && l >= 0.4) return rgbZuHex(rgb);
  let L = Math.max(l, 0.45);
  let neu = hslZuRgb([h, s, L]);
  while (luminanz(neu) < 0.18 && L < 0.9) {
    L += 0.03;
    neu = hslZuRgb([h, s, L]);
  }
  return rgbZuHex(neu);
}

// ---------- Design aus den Einstellungen ----------

export function designVon(e = {}) {
  const d = { akzent: OLIV, linien: '', grund: 'getoent', schrift: 'futur' };
  // Alte Farbstile übernehmen
  if (e.stil === 'oliv-gold') Object.assign(d, { akzent: '#D8B25A', linien: OLIV });
  if (e.stil === 'gold') Object.assign(d, { akzent: '#E0B95B' });
  const x = e.design;
  if (x && typeof x === 'object') {
    if (hexZuRgb(x.akzent)) d.akzent = x.akzent.toUpperCase();
    d.linien = hexZuRgb(x.linien) ? x.linien.toUpperCase() : '';
    if (GRUENDE[x.grund]) d.grund = x.grund;
    if (SCHRIFTEN[x.schrift]) d.schrift = x.schrift;
  }
  return d;
}

const rgbaText = (rgb, a) => `rgba(${rgb.map((v) => Math.round(v)).join(', ')}, ${a})`;
const rgbListe = (rgb) => rgb.map((v) => Math.round(v)).join(', ');

export function variablen(design) {
  const akzent = sichtbar(design.akzent);
  const linien = design.linien ? sichtbar(design.linien) : akzent;
  const akRgb = hexZuRgb(akzent);
  const stRgb = hexZuRgb(linien);
  const [h, s] = rgbZuHsl(akRgb);
  const f = design.grund === 'schwarz' ? 0 : Math.min(1, s / 0.35);
  const ton = (sat, l) => hslZuRgb([h, sat * f, l]);
  const text = ton(0.33, 0.885);
  const schrift = SCHRIFTEN[design.schrift] || SCHRIFTEN.futur;
  return {
    '--grund': rgbZuHex(ton(0.26, 0.037)),
    '--flaeche': rgbaText(ton(0.26, 0.054), 0.92),
    '--flaeche-hell': rgbaText(ton(0.31, 0.075), 0.95),
    '--text': rgbZuHex(text),
    '--text-rgb': rgbListe(text),
    '--grund-rgb': rgbListe(ton(0.26, 0.037)),
    '--hell-rgb': rgbListe(ton(0.31, 0.075)),
    '--gedaempft': rgbZuHex(ton(0.12, 0.595)),
    '--leise': rgbZuHex(ton(0.08, 0.495)),
    '--linie': rgbaText(text, 0.12),
    '--linie-leise': rgbaText(text, 0.07),
    '--ak': akzent,
    '--ak-rgb': rgbListe(akRgb),
    '--st-rgb': rgbListe(stRgb),
    '--auf-ak': luminanz(akRgb) > 0.32 ? rgbZuHex(ton(0.26, 0.037)) : '#FFFFFF',
    '--zeichnung-filter': linien === OLIV ? 'none' : farbFilter(linien),
    '--anzeige': schrift.anzeige,
    '--sans': schrift.sans,
    '--mono': schrift.mono,
  };
}

export const cssText = (vars) => Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');

// ---------- Filter, der Olivgrün in eine Zielfarbe umfärbt ----------

function zufall(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const klemme = (v) => Math.max(0, Math.min(255, v));
const matrix = (c, m) => [
  klemme(c[0] * m[0] + c[1] * m[1] + c[2] * m[2]),
  klemme(c[0] * m[3] + c[1] * m[4] + c[2] * m[5]),
  klemme(c[0] * m[6] + c[1] * m[7] + c[2] * m[8]),
];

function simuliere(w) {
  let c = [0, 0, 0];
  const inv = w[0] / 100;
  c = c.map((v) => klemme((inv + (v / 255) * (1 - 2 * inv)) * 255));
  const sp = 1 - w[1] / 100;
  c = matrix(c, [0.393 + 0.607 * sp, 0.769 - 0.769 * sp, 0.189 - 0.189 * sp, 0.349 - 0.349 * sp, 0.686 + 0.314 * sp, 0.168 - 0.168 * sp, 0.272 - 0.272 * sp, 0.534 - 0.534 * sp, 0.131 + 0.869 * sp]);
  const sa = w[2] / 100;
  c = matrix(c, [0.213 + 0.787 * sa, 0.715 - 0.715 * sa, 0.072 - 0.072 * sa, 0.213 - 0.213 * sa, 0.715 + 0.285 * sa, 0.072 - 0.072 * sa, 0.213 - 0.213 * sa, 0.715 - 0.715 * sa, 0.072 + 0.928 * sa]);
  const rad = (w[3] / 180) * Math.PI;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  c = matrix(c, [
    0.213 + cos * 0.787 - sin * 0.213, 0.715 - cos * 0.715 - sin * 0.715, 0.072 - cos * 0.072 + sin * 0.928,
    0.213 - cos * 0.213 + sin * 0.143, 0.715 + cos * 0.285 + sin * 0.14, 0.072 - cos * 0.072 - sin * 0.283,
    0.213 - cos * 0.213 - sin * 0.787, 0.715 - cos * 0.715 + sin * 0.715, 0.072 + cos * 0.928 + sin * 0.072,
  ]);
  const br = w[4] / 100;
  c = c.map((v) => klemme(v * br));
  const ko = w[5] / 100;
  c = c.map((v) => klemme(v * ko + (0.5 - 0.5 * ko) * 255));
  return c;
}

function verlust(w, ziel, zielHsl) {
  const c = simuliere(w);
  const hsl = rgbZuHsl(c);
  return (
    Math.abs(c[0] - ziel[0]) + Math.abs(c[1] - ziel[1]) + Math.abs(c[2] - ziel[2]) +
    Math.abs(hsl[0] / 3.6 - zielHsl[0] / 3.6) + Math.abs(hsl[1] * 100 - zielHsl[1] * 100) + Math.abs(hsl[2] * 100 - zielHsl[2] * 100)
  );
}

function korrigiere(v, i) {
  let max = 100;
  if (i === 2) max = 7500;
  else if (i === 4 || i === 5) max = 200;
  if (i === 3) {
    if (v > 360) return v % 360;
    if (v < 0) return 360 + (v % 360);
    return v;
  }
  return Math.max(0, Math.min(max, v));
}

function spsa(A, a, c, start, iterationen, ziel, zielHsl, rnd) {
  const werte = start.slice();
  let beste = werte.slice();
  let besterVerlust = Infinity;
  const delta = new Array(6);
  const hoch = new Array(6);
  const tief = new Array(6);
  for (let k = 0; k < iterationen; k++) {
    const ck = c / (k + 1) ** (1 / 6);
    for (let i = 0; i < 6; i++) {
      delta[i] = rnd() > 0.5 ? 1 : -1;
      hoch[i] = werte[i] + ck * delta[i];
      tief[i] = werte[i] - ck * delta[i];
    }
    const diff = verlust(hoch, ziel, zielHsl) - verlust(tief, ziel, zielHsl);
    for (let i = 0; i < 6; i++) {
      const g = (diff / (2 * ck)) * delta[i];
      const ak = a[i] / (A + k + 1);
      werte[i] = korrigiere(werte[i] - ak * g, i);
    }
    const v = verlust(werte, ziel, zielHsl);
    if (v < besterVerlust) {
      beste = werte.slice();
      besterVerlust = v;
    }
  }
  return { werte: beste, verlust: besterVerlust };
}

const filterCache = new Map();

export function farbFilterWerte(hex) {
  const ziel = hexZuRgb(hex);
  if (!ziel) return null;
  const zielHsl = rgbZuHsl(ziel);
  const rnd = zufall(parseInt(hex.replace('#', ''), 16) || 1);
  let bestes = null;
  for (let versuch = 0; versuch < 8; versuch++) {
    let weit = { verlust: Infinity };
    for (let i = 0; i < 3; i++) {
      const r = spsa(5, [60, 180, 18000, 600, 1.2, 1.2], 15, [50, 20, 3750, 50, 100, 100], 1000, ziel, zielHsl, rnd);
      if (r.verlust < weit.verlust) weit = r;
    }
    const A1 = weit.verlust + 1;
    const eng = spsa(weit.verlust, [0.25 * A1, 0.25 * A1, A1, 0.25 * A1, 0.2 * A1, 0.2 * A1], 2, weit.werte, 500, ziel, zielHsl, rnd);
    if (!bestes || eng.verlust < bestes.verlust) bestes = eng;
    if (bestes.verlust < 1) break;
  }
  return bestes;
}

export function farbFilter(hex) {
  const key = String(hex).toUpperCase();
  if (filterCache.has(key)) return filterCache.get(key);
  const r = farbFilterWerte(key);
  if (!r) return 'none';
  const [inv, sep, sat, hue, bri, kon] = r.werte.map((v) => Math.round(v));
  const text = `brightness(0) saturate(100%) invert(${inv}%) sepia(${sep}%) saturate(${sat}%) hue-rotate(${hue}deg) brightness(${bri}%) contrast(${kon}%)`;
  filterCache.set(key, text);
  return text;
}

export const simuliereFilter = (werte) => simuliere(werte);
