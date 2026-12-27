// Titelbilder für Trainingspläne: aus einem Text und einem Motiv entsteht ein Bild im Orbit-Stil.
// Gleicher Text und gleiches Motiv geben immer dasselbe Bild. Die Farben kommen aus dem Design
// (CSS-Variablen), darum passen die Bilder zu jeder gewählten Farbe.

export const MOTIVE = ['Orbit', 'Gelände', 'Raster', 'Puls', 'Splitter', 'Hantel'];

export function hash(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

export const motivFuer = (text) => hash(String(text || '').toLowerCase()) % MOTIVE.length;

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

const B = 400;
const H = 160;
const r1 = (n) => Math.round(n * 10) / 10;

function sterne(rnd, anzahl) {
  let s = '';
  for (let i = 0; i < anzahl; i++) {
    s += `<circle cx="${r1(rnd() * B)}" cy="${r1(rnd() * H)}" r="${r1(0.6 + rnd() * 1.1)}" class="tb-stern" opacity="${r1(0.25 + rnd() * 0.6)}"/>`;
  }
  return s;
}

const MALER = [
  // Orbit: Planet mit Ringen
  (rnd) => {
    const cx = 250 + rnd() * 90;
    const cy = 60 + rnd() * 50;
    const r = 30 + rnd() * 18;
    const winkel = -25 + rnd() * 20;
    let ringe = '';
    for (let i = 0; i < 4; i++) {
      const rx = r * (1.7 + i * 0.55);
      ringe += `<ellipse cx="${r1(cx)}" cy="${r1(cy)}" rx="${r1(rx)}" ry="${r1(rx * 0.24)}" transform="rotate(${r1(winkel)} ${r1(cx)} ${r1(cy)})" class="${i === 1 ? 'tb-ak' : 'tb-l'}" stroke-width="${i === 1 ? 1.6 : 1}"/>`;
    }
    const mond = `<circle cx="${r1(cx - r * 2.6)}" cy="${r1(cy + r * 0.5)}" r="${r1(4 + rnd() * 4)}" class="tb-voll"/>`;
    return `${sterne(rnd, 40)}<circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" class="tb-planet"/><circle cx="${r1(cx)}" cy="${r1(cy)}" r="${r1(r)}" class="tb-ak" stroke-width="1.4"/>${ringe}${mond}`;
  },
  // Gelände: Höhenlinien
  (rnd) => {
    const f1 = 0.012 + rnd() * 0.01;
    const f2 = 0.03 + rnd() * 0.02;
    const p1 = rnd() * 6;
    const p2 = rnd() * 6;
    let s = '';
    const n = 11;
    for (let i = 0; i < n; i++) {
      const basis = 22 + i * 12;
      const amp = 10 + i * 1.6;
      let d = '';
      for (let x = -10; x <= B + 10; x += 10) {
        const y = basis + amp * Math.sin(x * f1 + p1 + i * 0.25) + amp * 0.45 * Math.sin(x * f2 + p2 - i * 0.3);
        d += `${x === -10 ? 'M' : 'L'}${x} ${r1(y)}`;
      }
      s += `<path d="${d}" class="${i === 6 ? 'tb-ak' : 'tb-l'}" stroke-width="${i === 6 ? 1.6 : 1}" opacity="${r1(0.35 + (i / n) * 0.65)}"/>`;
    }
    return s;
  },
  // Raster: Boden mit Perspektive und Sonne
  (rnd) => {
    const hor = 72 + rnd() * 12;
    const vx = 150 + rnd() * 160;
    const sonne = 26 + rnd() * 14;
    let s = `<circle cx="${r1(vx)}" cy="${r1(hor)}" r="${r1(sonne)}" class="tb-planet"/><circle cx="${r1(vx)}" cy="${r1(hor)}" r="${r1(sonne)}" class="tb-ak" stroke-width="1.4"/>`;
    for (let i = 1; i < 5; i++) s += `<line x1="${r1(vx - sonne)}" y1="${r1(hor - i * 5)}" x2="${r1(vx + sonne)}" y2="${r1(hor - i * 5)}" class="tb-grund-strich" stroke-width="${r1(1 + i * 0.6)}"/>`;
    s += `<rect x="0" y="${r1(hor)}" width="${B}" height="${r1(H - hor)}" class="tb-boden"/>`;
    s += `<line x1="0" y1="${r1(hor)}" x2="${B}" y2="${r1(hor)}" class="tb-ak" stroke-width="1.5"/>`;
    for (let i = -14; i <= 14; i++) s += `<line x1="${r1(vx + i * 10)}" y1="${r1(hor)}" x2="${r1(vx + i * 60)}" y2="${H}" class="tb-l"/>`;
    let y = hor;
    let abstand = 3;
    while (y < H) {
      y += abstand;
      abstand *= 1.35;
      s += `<line x1="0" y1="${r1(y)}" x2="${B}" y2="${r1(y)}" class="tb-l"/>`;
    }
    return `${sterne(rnd, 18).replace(/cy="(\d+(\.\d)?)"/g, (m, v) => `cy="${r1((Number(v) / H) * (hor - 8))}"`)}${s}`;
  },
  // Puls: Herzschlag über Balken
  (rnd) => {
    let balken = '';
    const n = 34;
    for (let i = 0; i < n; i++) {
      const h = 8 + rnd() * 46 * (0.4 + 0.6 * Math.abs(Math.sin(i * 0.35 + rnd())));
      balken += `<rect x="${r1(6 + i * 11.6)}" y="${r1(H - h)}" width="6" height="${r1(h)}" class="tb-balken" opacity="${r1(0.25 + rnd() * 0.5)}"/>`;
    }
    const mitte = 62 + rnd() * 16;
    let d = `M0 ${r1(mitte)}`;
    let x = 0;
    while (x < B) {
      x += 30 + rnd() * 30;
      if (rnd() > 0.45 && x < B - 40) {
        const a = 28 + rnd() * 26;
        d += ` L${r1(x)} ${r1(mitte)} L${r1(x + 6)} ${r1(mitte - a)} L${r1(x + 13)} ${r1(mitte + a * 0.7)} L${r1(x + 19)} ${r1(mitte - a * 0.25)} L${r1(x + 24)} ${r1(mitte)}`;
        x += 24;
      } else d += ` L${r1(Math.min(x, B))} ${r1(mitte)}`;
    }
    return `${balken}<path d="${d}" class="tb-ak tb-glow" stroke-width="5" opacity="0.25"/><path d="${d}" class="tb-ak" stroke-width="2"/>`;
  },
  // Splitter: Diagonale Bänder
  (rnd) => {
    const winkel = 30 + rnd() * 30;
    let s = '';
    const n = 26;
    for (let i = 0; i < n; i++) {
      const x = -160 + i * 22 + rnd() * 6;
      const ak = rnd() > 0.82;
      s += `<line x1="${r1(x)}" y1="${H + 10}" x2="${r1(x + H / Math.tan((winkel * Math.PI) / 180) + 10)}" y2="-10" class="${ak ? 'tb-ak' : 'tb-l'}" stroke-width="${ak ? r1(2 + rnd() * 3) : 1}"/>`;
    }
    const bx = 220 + rnd() * 120;
    s += `<polygon points="${r1(bx)},20 ${r1(bx + 46)},20 ${r1(bx + 6)},140 ${r1(bx - 40)},140" class="tb-planet"/><polygon points="${r1(bx)},20 ${r1(bx + 46)},20 ${r1(bx + 6)},140 ${r1(bx - 40)},140" class="tb-ak" stroke-width="1.4"/>`;
    return s;
  },
  // Hantel: Stange mit Scheiben und Tempo-Linien
  (rnd) => {
    const y = 64 + rnd() * 26;
    const x1 = 225 + rnd() * 20;
    const x2 = 372 + rnd() * 14;
    let s = '';
    for (let i = 0; i < 9; i++) {
      const ly = y - 40 + i * 10 + rnd() * 4;
      const lx = 120 + rnd() * 50;
      s += `<line x1="${r1(lx)}" y1="${r1(ly)}" x2="${r1(lx + 30 + rnd() * 50)}" y2="${r1(ly)}" class="tb-l" opacity="${r1(0.3 + rnd() * 0.6)}"/>`;
    }
    s += `<line x1="${r1(x1 - 30)}" y1="${r1(y)}" x2="${r1(x2 + 20)}" y2="${r1(y)}" class="tb-ak" stroke-width="3"/>`;
    const scheiben = [52, 44, 34];
    for (const [seite, x] of [[1, x1], [-1, x2]]) {
      let px = x;
      scheiben.forEach((h, i) => {
        const w = 9 - i;
        const rx = seite > 0 ? px : px - w;
        s += `<rect x="${r1(rx)}" y="${r1(y - h)}" width="${w}" height="${h * 2}" rx="1.5" class="${i === 0 ? 'tb-planet' : 'tb-leer'}"/><rect x="${r1(rx)}" y="${r1(y - h)}" width="${w}" height="${h * 2}" rx="1.5" class="tb-ak" stroke-width="1.2"/>`;
        px += seite * (w + 3);
      });
    }
    return `${sterne(rnd, 16)}${s}`;
  },
];

export function titelbild(text, motiv) {
  const m = Number.isInteger(Number(motiv)) && MALER[Number(motiv)] ? Number(motiv) : motivFuer(text);
  const rnd = zufall(hash(`${String(text || '').toLowerCase()}|${m}`));
  return `<svg class="tb" viewBox="0 0 ${B} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <rect width="${B}" height="${H}" class="tb-hg"/>${MALER[m](rnd)}
  </svg>`;
}

// Kurzer Titel fürs Bild: höchstens 3 Wörter, 24 Zeichen
export function bildTitel(text) {
  const t = String(text || '').trim().replace(/\s+/g, ' ');
  return t.length > 24 ? `${t.slice(0, 23)}…` : t;
}
