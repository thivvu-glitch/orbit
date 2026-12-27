// Plan-Coach ohne KI: aus deinen Antworten (Ziel, Erfahrung, Tage, Zeit, Geräte, Schwachstellen,
// Bestwerte) entsteht ein Trainingsplan mit Haupt- und Hilfsübungen und Startgewichten.
// Alles regelbasiert, gratis, offline und bei gleichen Antworten immer gleich.
//
// Grundlagen:
// - Maximum aus einem Satz nach Epley: Gewicht × (1 + Wiederholungen / 30)
// - DOTS-Punkte (Powerlifting): Total × 500 / Polynom des Körpergewichts (Koeffizienten der IPF)
// - Faustregel Anteile am Total: Kniebeuge rund 35 %, Bankdrücken rund 25 %, Kreuzheben rund 40 %
import { uebungNachId } from './uebungsdb.js';

export const ZIELE = {
  powerlifting: { name: 'Powerlifting', text: 'Kniebeuge, Bankdrücken und Kreuzheben so schwer wie möglich' },
  kraft: { name: 'Kraft', text: 'Allgemein stärker werden, mit Schulterdrücken und Klimmzügen' },
  muskel: { name: 'Muskelaufbau', text: 'Mehr Muskeln, 6 bis 12 Wiederholungen' },
  fett: { name: 'Fett verlieren', text: 'Muskeln halten, Kalorien verbrennen, mit Kondition am Schluss' },
  ausdauer: { name: 'Ausdauer und Fitness', text: 'Fit wie für Hyrox: viele Wiederholungen, wenig Pause' },
};

export const ERFAHRUNG = {
  anfaenger: { name: 'Anfänger', text: 'Weniger als 1 Jahr regelmässig' },
  fortgeschritten: { name: 'Fortgeschritten', text: '1 bis 3 Jahre' },
  erfahren: { name: 'Erfahren', text: 'Mehr als 3 Jahre' },
};

export const GERAETE = {
  studio: { name: 'Fitnessstudio', text: 'Langhantel, Kabel, Maschinen' },
  zuhause: { name: 'Zuhause mit Kurzhanteln', text: 'Kurzhanteln, Bank, Band' },
  koerper: { name: 'Nur Körpergewicht', text: 'Ohne Geräte, eine Stange für Klimmzüge' },
};

export const FOKUS = {
  kniebeuge: 'Kniebeuge',
  bank: 'Bankdrücken',
  kreuzheben: 'Kreuzheben',
  ruecken: 'Rücken',
  schultern: 'Schultern',
  arme: 'Arme',
  bauch: 'Bauch und Rumpf',
  ausdauer: 'Ausdauer',
};

export const LIFTS = { kniebeuge: 'ek0122', bank: 'ek0042', kreuzheben: 'ek0099' };
const ANTEIL = { kniebeuge: 0.35, bank: 0.25, kreuzheben: 0.4 };

const ERLAUBT = {
  studio: null,
  zuhause: new Set(['Kurzhantel', 'Körpergewicht', 'Band', 'Stange', 'Gymnastikball', 'Hantelscheibe']),
  koerper: new Set(['Körpergewicht', 'Band', 'Stange']),
};

// Plätze im Plan und passende Übungen der Reihe nach (die erste erlaubte gewinnt)
export const PLAETZE = {
  kniebeuge: ['ek0122', 'ek0130', 'ek0155'],
  'kniebeuge-var': ['ek0138', 'ek0133', 'ek0136', 'ek0155'],
  bank: ['ek0042', 'ek0055', 'ek0077'],
  'bank-var': ['ek0049', 'ek0043', 'ek0061', 'ek0188'],
  'bank-schraeg': ['ek0043', 'ek0061', 'ek0075'],
  kreuzheben: ['ek0099', 'ek0107', 'ek0109'],
  'kh-var': ['ek0118', 'ek0101', 'ek0107', 'ek0109'],
  beinpresse: ['ek0127', 'ek0123', 'ek0129', 'ek0155', 'ek0111'],
  einbeinig: ['ek0115', 'ek0129', 'ek0137', 'ek0109', 'ek0111'],
  beinbeuger: ['ek0117', 'ek0119', 'ek0109', 'ek0111'],
  beinstrecker: ['ek0142', 'ek0158', 'ek0155'],
  waden: ['ek0282', 'ek0281', 'ek0275', 'ek0274'],
  'ruecken-hor': ['ek0026', 'ek0025', 'ek0029', 'ek0086'],
  'ruecken-ver': ['ek0087', 'ek0093', 'ek0096'],
  'ruecken-ver-leicht': ['ek0093', 'ek0096', 'ek0087'],
  schulter: ['ek0004', 'ek0031', 'ek0038', 'ek0075'],
  seitheben: ['ek0018', 'ek0016'],
  'hintere-schulter': ['ek0035', 'ek0032', 'ek0020'],
  trizeps: ['ek0205', 'ek0206', 'ek0183', 'ek0192', 'ek0162'],
  'trizeps-kraft': ['ek0175', 'ek0172', 'ek0183', 'ek0188'],
  dips: ['ek0172', 'ek0054', 'ek0162'],
  bizeps: ['ek0226', 'ek0224', 'ek0261'],
  hammer: ['ek0227', 'ek0216', 'ek0224'],
  'brust-iso': ['ek0048', 'ek0056', 'ek0050'],
  bauch: ['ek0286', 'ek0021', 'ek0113'],
  bauch2: ['ek0288', 'ek0113', 'ek0291'],
  rueckenstrecker: ['ek0103', 'ek0105'],
  kondition: ['ek0121', 'ek0154', 'ek0137', 'ek0077', 'ek0284'],
  kondition2: ['ek0154', 'ek0148', 'ek0077', 'ek0284'],
  kondition3: ['ek0284', 'ek0116', 'ek0077'],
};

const WARUM = {
  'kniebeuge-var': 'Variante der Kniebeuge: aufrechter Oberkörper, mehr Kraft aus den Beinen.',
  'bank-var': 'Variante fürs Bankdrücken: mehr Trizeps, stärker beim Durchdrücken.',
  'bank-schraeg': 'Obere Brust und Schultern, hilft auch dem Bankdrücken.',
  'kh-var': 'Stärkt Beinbeuger und unteren Rücken, die Basis fürs Kreuzheben.',
  beinpresse: 'Viel Arbeit für die Beine, ohne den Rücken zu belasten.',
  einbeinig: 'Einbeinig: gleicht die Seiten aus und stärkt Hüfte und Po.',
  beinbeuger: 'Beinbeuger schützen das Knie und helfen beim Kreuzheben.',
  beinstrecker: 'Vordere Oberschenkel gezielt, gut als Abschluss.',
  waden: 'Waden für stabile Knöchel und kräftige Beine.',
  'ruecken-hor': 'Rudern stärkt den oberen Rücken: stabiler beim Bankdrücken und Kreuzheben.',
  'ruecken-ver': 'Ziehen von oben für einen breiten, starken Rücken.',
  'ruecken-ver-leicht': 'Ziehen von oben für einen breiten, starken Rücken.',
  schulter: 'Drücken über Kopf für kräftige Schultern und Trizeps.',
  seitheben: 'Seitliche Schulter für breitere Schultern.',
  'hintere-schulter': 'Hintere Schulter hält die Schultern gesund, wenn du viel drückst.',
  trizeps: 'Trizeps hilft beim Durchdrücken im Bankdrücken.',
  'trizeps-kraft': 'Schwere Trizepsübung für ein starkes Lockout.',
  dips: 'Dips trainieren Brust und Trizeps zusammen.',
  bizeps: 'Bizeps für kräftige Arme und stabile Ellbogen beim Ziehen.',
  hammer: 'Hammercurl für Unterarm und Griffkraft.',
  'brust-iso': 'Brust gezielt, ohne Schultern und Trizeps zu ermüden.',
  bauch: 'Ein starker Rumpf hält dich bei schweren Gewichten stabil.',
  bauch2: 'Rumpf mit mehr Wiederholungen.',
  rueckenstrecker: 'Unterer Rücken für Kreuzheben und Kniebeuge.',
  kondition: 'Zum Schluss: Puls hoch, mehr Kalorien, mehr Ausdauer.',
  kondition2: 'Zum Schluss: Puls hoch, mehr Kalorien, mehr Ausdauer.',
  kondition3: 'Zum Schluss: Puls hoch und Rumpf dazu.',
};

// ---------- Rechnen ----------

export const runde = (kg, schritt = 2.5) => Math.round(Number(kg) / schritt) * schritt;
export const epley = (kg, wdh) => (Number(wdh) <= 1 ? Number(kg) : Number(kg) * (1 + Number(wdh) / 30));

export function dots(total, kg, geschlecht = 'm') {
  const k = geschlecht === 'w'
    ? [-57.96288, 13.6175032, -0.1126655495, 0.0005158568, -0.0000010706]
    : [-307.75076, 24.0900756, -0.1918759221, 0.0007391293, -0.000001093];
  const bw = Math.max(40, Math.min(geschlecht === 'w' ? 150 : 210, Number(kg) || 0));
  const p = k[0] + k[1] * bw + k[2] * bw ** 2 + k[3] * bw ** 3 + k[4] * bw ** 4;
  return p > 0 ? Math.round((Number(total) * 500) / p * 10) / 10 : null;
}

// Bestes geschätztes Maximum aus deinen gespeicherten Sätzen (nur Sätze bis 10 Wiederholungen)
export function maxAusTraining(uebungId, training) {
  let best = 0;
  for (const t of training) {
    if (t.uebungId !== uebungId) continue;
    const kg = Number(t.gewicht) || 0;
    const wdh = Number(t.wdh) || 0;
    if (kg > 0 && wdh >= 1 && wdh <= 10) best = Math.max(best, epley(kg, wdh));
  }
  return best ? runde(best) : 0;
}

export function maxVon(antworten, lift) {
  const m = (antworten.maxe || {})[lift] || {};
  const kg = Number(String(m.kg ?? '').replace(',', '.')) || 0;
  const wdh = Number(m.wdh) || 1;
  return kg > 0 ? runde(epley(kg, Math.min(wdh, 12))) : 0;
}

// ---------- Standortbestimmung ----------

export function standort(antworten) {
  const kg = Number(antworten.kg) || 0;
  const maxe = Object.fromEntries(Object.keys(LIFTS).map((l) => [l, maxVon(antworten, l)]));
  const alleDa = Object.values(maxe).every((v) => v > 0);
  const total = alleDa ? maxe.kniebeuge + maxe.bank + maxe.kreuzheben : 0;
  const zeilen = [];
  let schwach = null;
  const anteile = {};
  if (alleDa) {
    let groessteLuecke = 0;
    for (const l of Object.keys(LIFTS)) {
      anteile[l] = Math.round((maxe[l] / total) * 1000) / 10;
      const luecke = ANTEIL[l] * 100 - anteile[l];
      if (luecke > groessteLuecke) {
        groessteLuecke = luecke;
        schwach = l;
      }
    }
    if (groessteLuecke < 1) schwach = null;
  }
  const relativ = Object.fromEntries(Object.entries(maxe).map(([l, v]) => [l, v && kg ? Math.round((v / kg) * 100) / 100 : 0]));
  const punkte = alleDa && kg ? dots(total, kg, antworten.geschlecht) : null;
  if (schwach) {
    zeilen.push(`${FOKUS[schwach]} ist im Verhältnis dein schwächster Lift: ${String(anteile[schwach]).replace('.', ',')} % vom Total, als Faustregel sind etwa ${Math.round(ANTEIL[schwach] * 100)} % üblich. Darum bekommt dein Plan mehr dafür.`);
  } else if (alleDa) {
    zeilen.push('Deine drei Lifts sind gut ausgeglichen. Der Plan verteilt die Arbeit gleichmässig.');
  }
  let zielText = '';
  const zielTotal = Number(antworten.zielTotal) || 0;
  if (alleDa && zielTotal > total) {
    const fehlt = zielTotal - total;
    const teil = Object.fromEntries(Object.keys(LIFTS).map((l) => [l, runde(fehlt * ANTEIL[l])]));
    zielText = `Bis ${zielTotal} kg fehlen ${fehlt} kg. Nach Faustregel verteilt: Kniebeuge +${teil.kniebeuge}, Bankdrücken +${teil.bank}, Kreuzheben +${teil.kreuzheben} kg.`;
  }
  const typ = [ZIELE[antworten.ziel]?.name, ERFAHRUNG[antworten.erfahrung]?.name, antworten.tage ? `${antworten.tage} Tage pro Woche` : ''].filter(Boolean).join(' · ');
  return { maxe, total, anteile, relativ, schwach, dots: punkte, zeilen, zielText, typ };
}

// ---------- Plan bauen ----------

const H = (platz, saetze, wdh, pct = 0, lift = '') => ({ platz, saetze, wdh, pct, lift, rolle: 'haupt' });
const V = (platz, saetze, wdh, pct = 0, lift = '') => ({ platz, saetze, wdh, pct, lift, rolle: 'variante' });
const A = (platz, saetze, wdh) => ({ platz, saetze, wdh, rolle: 'hilfe' });
const K = (platz, saetze, wdh) => ({ platz, saetze, wdh, rolle: 'kondition' });

const T = (name, bildText, motiv, uebungen) => ({ name, bildText, motiv, uebungen });

const VORLAGEN = {
  powerlifting: {
    2: [
      T('Kniebeuge und Bank', 'Squat & Bench', 5, [H('kniebeuge', 4, 5, 0.77, 'kniebeuge'), H('bank', 4, 5, 0.77, 'bank'), A('kh-var', 3, 8), A('ruecken-hor', 3, 10), A('bauch', 3, 10)]),
      T('Kreuzheben und Bank', 'Deadlift Day', 2, [H('kreuzheben', 3, 4, 0.8, 'kreuzheben'), V('bank-var', 4, 6, 0.68, 'bank'), V('kniebeuge-var', 3, 6, 0.6, 'kniebeuge'), A('ruecken-ver', 3, 8), A('trizeps', 3, 12)]),
    ],
    3: [
      T('Kniebeuge schwer', 'Squat Day', 5, [H('kniebeuge', 4, 4, 0.8, 'kniebeuge'), H('bank', 4, 6, 0.72, 'bank'), A('kh-var', 3, 8), A('ruecken-hor', 3, 10), A('bauch', 3, 10)]),
      T('Kreuzheben schwer', 'Deadlift Day', 2, [H('kreuzheben', 3, 3, 0.82, 'kreuzheben'), V('bank-var', 4, 6, 0.68, 'bank'), V('kniebeuge-var', 3, 5, 0.6, 'kniebeuge'), A('ruecken-ver', 3, 8), A('trizeps', 3, 12)]),
      T('Bankdrücken schwer', 'Bench Day', 0, [H('bank', 5, 3, 0.82, 'bank'), H('kniebeuge', 4, 6, 0.7, 'kniebeuge'), A('beinbeuger', 3, 10), A('ruecken-hor', 3, 10), A('hintere-schulter', 3, 15)]),
    ],
    4: [
      T('Kniebeuge schwer', 'Squat Day', 5, [H('kniebeuge', 4, 4, 0.8, 'kniebeuge'), A('kh-var', 3, 6), A('einbeinig', 3, 8), A('beinbeuger', 3, 10), A('bauch', 3, 10)]),
      T('Bankdrücken schwer', 'Bench Day', 0, [H('bank', 5, 4, 0.8, 'bank'), A('ruecken-hor', 4, 8), A('schulter', 3, 8), A('trizeps-kraft', 3, 8), A('hintere-schulter', 3, 15)]),
      T('Kreuzheben schwer', 'Deadlift Day', 2, [H('kreuzheben', 4, 3, 0.82, 'kreuzheben'), V('kniebeuge-var', 3, 5, 0.6, 'kniebeuge'), A('rueckenstrecker', 3, 12), A('bauch2', 3, 12)]),
      T('Bankdrücken Volumen', 'Bench Volume', 3, [H('bank', 4, 8, 0.68, 'bank'), V('bank-var', 3, 6, 0.65, 'bank'), A('ruecken-ver', 4, 8), A('dips', 3, 10), A('bizeps', 3, 12)]),
    ],
  },
  kraft: {
    2: [
      T('Ganzkörper A', 'Strength A', 5, [H('kniebeuge', 4, 5, 0.77, 'kniebeuge'), H('bank', 4, 5, 0.77, 'bank'), A('ruecken-hor', 4, 6), A('bauch', 3, 10)]),
      T('Ganzkörper B', 'Strength B', 2, [H('kreuzheben', 3, 5, 0.77, 'kreuzheben'), H('schulter', 4, 5), A('ruecken-ver', 4, 6), A('einbeinig', 3, 8)]),
    ],
    3: [
      T('Ganzkörper A', 'Strength A', 5, [H('kniebeuge', 5, 5, 0.77, 'kniebeuge'), H('bank', 5, 5, 0.77, 'bank'), A('ruecken-hor', 4, 6), A('bauch', 3, 10)]),
      T('Ganzkörper B', 'Strength B', 2, [H('kreuzheben', 3, 5, 0.77, 'kreuzheben'), H('schulter', 4, 5), A('ruecken-ver', 4, 6), A('beinbeuger', 3, 10)]),
      T('Ganzkörper C', 'Strength C', 0, [V('kniebeuge-var', 4, 5, 0.62, 'kniebeuge'), V('bank-schraeg', 4, 6), A('kh-var', 3, 8), A('ruecken-hor', 3, 8), A('trizeps', 3, 10)]),
    ],
    4: [
      T('Unterkörper schwer', 'Lower Strength', 5, [H('kniebeuge', 5, 5, 0.77, 'kniebeuge'), A('kh-var', 3, 8), A('einbeinig', 3, 8), A('bauch', 3, 10)]),
      T('Oberkörper schwer', 'Upper Strength', 0, [H('bank', 5, 5, 0.77, 'bank'), A('ruecken-hor', 4, 6), A('schulter', 3, 8), A('bizeps', 3, 10)]),
      T('Unterkörper Kreuzheben', 'Deadlift Day', 2, [H('kreuzheben', 4, 4, 0.8, 'kreuzheben'), V('kniebeuge-var', 3, 6, 0.6, 'kniebeuge'), A('beinbeuger', 3, 10), A('rueckenstrecker', 3, 12)]),
      T('Oberkörper Drücken', 'Press Day', 3, [H('schulter', 5, 5), A('ruecken-ver', 4, 6), V('bank-var', 3, 8, 0.65, 'bank'), A('trizeps', 3, 10)]),
    ],
  },
  muskel: {
    2: [
      T('Ganzkörper A', 'Full Body A', 0, [H('kniebeuge', 3, 8), H('bank', 3, 8), A('ruecken-hor', 3, 10), A('seitheben', 3, 12), A('trizeps', 2, 12), A('bauch', 2, 12)]),
      T('Ganzkörper B', 'Full Body B', 1, [H('kh-var', 3, 8), H('schulter', 3, 10), A('ruecken-ver', 3, 10), A('beinpresse', 3, 12), A('bizeps', 2, 12), A('bauch2', 2, 12)]),
    ],
    3: [
      T('Ganzkörper A', 'Full Body A', 0, [H('kniebeuge', 3, 8), H('bank', 3, 8), A('ruecken-hor', 3, 10), A('seitheben', 3, 12), A('trizeps', 2, 12), A('bauch', 2, 12)]),
      T('Ganzkörper B', 'Full Body B', 1, [H('kh-var', 3, 8), H('schulter', 3, 10), A('ruecken-ver', 3, 10), A('beinpresse', 3, 12), A('bizeps', 2, 12), A('bauch2', 2, 12)]),
      T('Ganzkörper C', 'Full Body C', 4, [H('beinpresse', 3, 10), H('bank-schraeg', 3, 10), A('ruecken-hor', 3, 12), A('beinbeuger', 3, 12), A('hintere-schulter', 3, 15), A('brust-iso', 2, 12)]),
    ],
    4: [
      T('Oberkörper A', 'Upper A', 0, [H('bank', 4, 6), A('ruecken-hor', 4, 8), A('schulter', 3, 10), A('ruecken-ver', 3, 10), A('trizeps', 3, 12), A('bizeps', 3, 12)]),
      T('Unterkörper A', 'Lower A', 5, [H('kniebeuge', 4, 6), A('kh-var', 3, 8), A('beinpresse', 3, 12), A('beinbeuger', 3, 12), A('waden', 3, 12), A('bauch', 3, 12)]),
      T('Oberkörper B', 'Upper B', 4, [H('bank-schraeg', 4, 8), A('ruecken-ver', 4, 8), A('seitheben', 3, 15), A('brust-iso', 3, 12), A('hintere-schulter', 3, 15), A('hammer', 3, 10)]),
      T('Unterkörper B', 'Lower B', 1, [H('kreuzheben', 3, 5), A('einbeinig', 3, 10), A('beinstrecker', 3, 12), A('beinbeuger', 3, 12), A('waden', 3, 12), A('bauch2', 3, 12)]),
    ],
    5: [
      T('Push', 'Push Day', 0, [H('bank', 4, 6), A('schulter', 3, 8), A('bank-schraeg', 3, 10), A('seitheben', 3, 15), A('trizeps', 3, 12), A('dips', 2, 10)]),
      T('Pull', 'Pull Day', 3, [H('ruecken-ver', 4, 8), A('ruecken-hor', 4, 10), A('hintere-schulter', 3, 15), A('bizeps', 3, 12), A('hammer', 2, 12), A('rueckenstrecker', 2, 12)]),
      T('Beine', 'Leg Day', 2, [H('kniebeuge', 4, 6), A('kh-var', 3, 8), A('beinpresse', 3, 12), A('beinbeuger', 3, 12), A('beinstrecker', 2, 15), A('waden', 3, 12)]),
      T('Oberkörper', 'Upper Day', 4, [H('bank-schraeg', 4, 8), A('ruecken-ver', 4, 8), A('seitheben', 3, 15), A('brust-iso', 3, 12), A('hintere-schulter', 3, 15), A('hammer', 3, 10)]),
      T('Unterkörper', 'Lower Day', 1, [H('kreuzheben', 3, 5), A('einbeinig', 3, 10), A('beinstrecker', 3, 12), A('beinbeuger', 3, 12), A('waden', 3, 12), A('bauch2', 3, 12)]),
    ],
  },
  ausdauer: {
    2: [
      T('Fitness A', 'Engine A', 3, [H('kniebeuge', 3, 10), A('ruecken-hor', 3, 12), A('einbeinig', 3, 12), A('bank', 3, 12), K('kondition2', 3, 20), A('bauch', 3, 15)]),
      T('Fitness B', 'Engine B', 1, [H('kh-var', 3, 10), A('ruecken-ver', 3, 10), A('schulter', 3, 10), A('beinpresse', 3, 15), K('kondition', 3, 20), A('bauch2', 3, 15)]),
    ],
    3: [
      T('Fitness A', 'Engine A', 3, [H('kniebeuge', 3, 10), A('ruecken-hor', 3, 12), A('einbeinig', 3, 12), A('bank', 3, 12), K('kondition2', 3, 20), A('bauch', 3, 15)]),
      T('Fitness B', 'Engine B', 1, [H('kh-var', 3, 10), A('ruecken-ver', 3, 10), A('schulter', 3, 10), A('beinpresse', 3, 15), K('kondition', 3, 20), A('bauch2', 3, 15)]),
      T('Fitness C', 'Engine C', 4, [H('beinpresse', 3, 15), A('bank-schraeg', 3, 12), A('ruecken-hor', 3, 12), A('einbeinig', 3, 12), K('kondition3', 3, 20), K('kondition2', 3, 15)]),
    ],
  },
};

// Für mehr Tage: zusätzliche Tage je Ziel
const ZUSATZ = {
  powerlifting: [
    T('Kniebeuge Technik', 'Squat Volume', 1, [H('kniebeuge', 4, 6, 0.7, 'kniebeuge'), V('bank-schraeg', 3, 8), A('beinpresse', 3, 10), A('ruecken-ver', 3, 10), A('bauch', 3, 10)]),
    T('Kreuzheben Technik', 'Pull Volume', 4, [H('kreuzheben', 5, 2, 0.7, 'kreuzheben'), A('ruecken-hor', 4, 10), A('hintere-schulter', 3, 15), A('hammer', 3, 12), A('trizeps', 3, 12)]),
  ],
  kraft: [
    T('Ganzkörper Volumen', 'Volume Day', 1, [H('kniebeuge', 3, 8, 0.68, 'kniebeuge'), H('bank', 3, 8, 0.68, 'bank'), A('ruecken-hor', 3, 10), A('seitheben', 3, 12), A('bauch2', 3, 12)]),
    T('Arme und Rumpf', 'Arms & Core', 4, [A('dips', 3, 8), A('ruecken-ver', 3, 8), A('bizeps', 3, 10), A('trizeps', 3, 12), A('bauch', 3, 10)]),
  ],
  muskel: [T('Pull B', 'Pull Day B', 3, [H('ruecken-hor', 4, 8), A('ruecken-ver-leicht', 3, 10), A('hintere-schulter', 3, 15), A('hammer', 3, 12), A('rueckenstrecker', 2, 12)])],
  ausdauer: [
    T('Fitness D', 'Engine D', 2, [H('kreuzheben', 3, 8), A('einbeinig', 3, 15), A('dips', 3, 10), K('kondition', 3, 20), K('kondition3', 3, 20)]),
    T('Fitness E', 'Engine E', 0, [H('kniebeuge', 3, 12), A('ruecken-ver', 3, 10), A('bank', 3, 15), K('kondition2', 4, 15), A('bauch', 3, 15)]),
    T('Fitness F', 'Engine F', 5, [H('beinpresse', 3, 15), A('ruecken-hor', 3, 15), A('schulter', 3, 12), K('kondition', 3, 20), A('bauch2', 3, 15)]),
  ],
};

function vorlage(ziel, tage) {
  const basisZiel = ziel === 'fett' ? 'muskel' : ziel;
  const sammlung = VORLAGEN[basisZiel];
  const n = Math.max(2, Math.min(6, Number(tage) || 3));
  const vorhanden = Object.keys(sammlung).map(Number).sort((a, b) => a - b);
  const basis = vorhanden.filter((x) => x <= n).pop() || vorhanden[0];
  const liste = sammlung[basis].map((t) => ({ ...t, uebungen: t.uebungen.map((u) => ({ ...u })) }));
  const extra = ZUSATZ[basisZiel] || [];
  for (let i = 0; liste.length < n && i < extra.length * 3; i++) {
    const t = extra[i % extra.length];
    liste.push({ ...t, uebungen: t.uebungen.map((u) => ({ ...u })) });
  }
  return liste.slice(0, n);
}

export function waehle(platz, geraet = 'studio', erfahrung = 'fortgeschritten', ohne = new Set()) {
  const erlaubt = ERLAUBT[geraet] || null;
  let kandidaten = PLAETZE[platz] || [];
  if (platz === 'ruecken-ver' && erfahrung === 'anfaenger') kandidaten = PLAETZE['ruecken-ver-leicht'];
  return kandidaten.filter((id) => {
    const u = uebungNachId(id);
    return u && (!erlaubt || erlaubt.has(u.geraet)) && !ohne.has(id);
  });
}

// Zusätzliche Übungen für Schwachstellen: [Platz, Sätze, Wdh, in welchen Tag (Stichwort)]
const FOKUS_UEBUNGEN = {
  kniebeuge: [['kniebeuge-var', 3, 5, 'kniebeuge'], ['einbeinig', 3, 8, 'kniebeuge']],
  bank: [['bank-var', 3, 6, 'bank'], ['trizeps-kraft', 3, 8, 'bank']],
  kreuzheben: [['kh-var', 3, 6, 'kreuzheben'], ['rueckenstrecker', 3, 12, 'kreuzheben']],
  ruecken: [['ruecken-hor', 3, 10, ''], ['ruecken-ver', 3, 8, '']],
  schultern: [['seitheben', 3, 15, ''], ['hintere-schulter', 3, 15, '']],
  arme: [['bizeps', 3, 12, ''], ['trizeps', 3, 12, '']],
  bauch: [['bauch', 3, 12, ''], ['bauch2', 3, 15, '']],
  ausdauer: [['kondition', 3, 20, '']],
};

const LIFT_PLATZ = { kniebeuge: ['kniebeuge', 'kniebeuge-var'], bank: ['bank', 'bank-var', 'bank-schraeg'], kreuzheben: ['kreuzheben', 'kh-var'] };

const satzZiel = (minuten) => Math.max(10, Math.floor(((Number(minuten) || 60) - 8) / 3));

export function erstellePlan(antworten) {
  const ziel = ZIELE[antworten.ziel] ? antworten.ziel : 'kraft';
  const erfahrung = ERFAHRUNG[antworten.erfahrung] ? antworten.erfahrung : 'fortgeschritten';
  const geraet = GERAETE[antworten.geraet] ? antworten.geraet : 'studio';
  const stand = standort(antworten);
  const tage = vorlage(ziel, antworten.tage);
  const gruende = [];

  // Schwachstellen: genannte plus (bei Powerlifting) der erkannte schwächste Lift
  const fokus = [...new Set([...(antworten.fokus || []), ...(ziel === 'powerlifting' && stand.schwach ? [stand.schwach] : [])])].filter((f) => FOKUS_UEBUNGEN[f]);
  if (ziel === 'fett' && !fokus.includes('ausdauer')) fokus.push('ausdauer');

  for (const [i, f] of fokus.entries()) {
    const zusatz = FOKUS_UEBUNGEN[f];
    if (f === 'ausdauer') {
      tage.forEach((t, j) => {
        if (!t.uebungen.some((u) => u.rolle === 'kondition')) t.uebungen.push(K(['kondition', 'kondition2', 'kondition3'][j % 3], 3, 15));
      });
      continue;
    }
    zusatz.forEach(([platz, saetze, wdh, lift], k) => {
      // Tag mit der passenden Hauptübung, sonst der Tag mit den wenigsten Sätzen
      const passend = lift ? tage.find((t) => t.uebungen.some((u) => u.rolle === 'haupt' && LIFT_PLATZ[lift].includes(u.platz))) : null;
      const leicht = [...tage].sort((a, b) => a.uebungen.reduce((s, u) => s + u.saetze, 0) - b.uebungen.reduce((s, u) => s + u.saetze, 0))[(i + k) % tage.length];
      const tag = passend || leicht;
      if (tag.uebungen.some((u) => u.platz === platz)) return;
      const nachHaupt = tag.uebungen.filter((u) => u.rolle === 'haupt' || u.rolle === 'variante').length;
      tag.uebungen.splice(nachHaupt, 0, { platz, saetze, wdh, rolle: 'fokus', fokus: f });
    });
  }
  if (fokus.length) gruende.push(`Mehr Arbeit für: ${fokus.map((f) => FOKUS[f]).join(', ')}.`);

  // Erfahrung: Sätze anpassen
  for (const t of tage) {
    for (const u of t.uebungen) {
      if (erfahrung === 'anfaenger') u.saetze = Math.max(u.rolle === 'haupt' ? 3 : 2, u.saetze - 1);
      if (erfahrung === 'erfahren' && u.rolle === 'haupt') u.saetze += 1;
      if (erfahrung === 'anfaenger' && u.pct) u.pct = Math.round((u.pct - 0.05) * 100) / 100;
    }
  }

  // Übungen wählen (nur was mit deinen Geräten geht, keine doppelten)
  for (const t of tage) {
    const benutzt = new Set();
    t.uebungen = t.uebungen.filter((u) => {
      const auswahl = waehle(u.platz, geraet, erfahrung, benutzt);
      if (!auswahl.length) return false;
      u.id = auswahl[0];
      u.alternativen = auswahl.slice(1);
      benutzt.add(u.id);
      return true;
    });
  }

  // Zeit: Sätze pro Training begrenzen, zuerst Hilfsübungen weglassen
  const budget = satzZiel(antworten.minuten);
  for (const t of tage) {
    const summe = () => t.uebungen.reduce((s, u) => s + u.saetze, 0);
    for (const rolle of ['hilfe', 'kondition', 'fokus', 'variante']) {
      while (summe() > budget && t.uebungen.length > 3) {
        const idx = t.uebungen.map((u) => u.rolle).lastIndexOf(rolle);
        if (idx < 0) break;
        t.uebungen.splice(idx, 1);
      }
    }
  }

  // Gewichte rechnen
  const ergebnis = tage.map((t, i) => {
    const uebungen = t.uebungen.map((u) => {
      const id = u.id;
      const max = u.lift ? stand.maxe[u.lift] : 0;
      const istHauptLift = u.lift && LIFTS[u.lift] === id;
      const faktor = istHauptLift ? 1 : 0.85;
      const kg = u.pct && max && uebungNachId(id)?.geraet === 'Langhantel' ? runde(max * u.pct * faktor) : 0;
      const notiz = !kg ? '' : istHauptLift ? `${Math.round(u.pct * 100)} % vom Maximum` : `≈ ${Math.round(u.pct * faktor * 100)} % vom Maximum im ${FOKUS[u.lift]}`;
      return {
        uebungId: id,
        platz: u.platz,
        saetze: u.saetze,
        wdh: u.wdh,
        kg,
        notiz,
        rolle: u.rolle,
        warum: u.rolle === 'haupt'
          ? u.pct ? 'Hauptübung: schwer und sauber, mit langen Pausen.' : 'Hauptübung des Tages, sauber und schwer.'
          : u.rolle === 'fokus' ? `Für deine Schwachstelle ${FOKUS[u.fokus]}: ${WARUM[u.platz] || ''}` : WARUM[u.platz] || '',
        alternativen: u.alternativen,
      };
    });
    return { name: t.name, bildText: t.bildText, motiv: t.motiv, uebungen, tag: i + 1 };
  });

  const titel = `${ZIELE[ziel].name} · ${ergebnis.length} Tage`;
  const extras = {
    powerlifting: ['Hauptübungen schwer mit langen Pausen (3 bis 5 Minuten).', 'Steigere 3 Wochen lang, dann eine leichtere Woche mit etwa 60 % der Sätze. Nach 12 Wochen eine neue Standortbestimmung machen.'],
    kraft: ['Hauptübungen mit 2 bis 3 Minuten Pause, Hilfsübungen mit 1 bis 2 Minuten.', 'Klappen alle Sätze, schlägt Orbit beim nächsten Mal mehr Gewicht vor.'],
    muskel: ['Lass bei jedem Satz 1 bis 3 Wiederholungen im Tank.', 'Klappen alle Sätze sauber, kommt beim nächsten Mal mehr Gewicht drauf.'],
    fett: ['Krafttraining hält die Muskeln, das Defizit kommt über das Essen: Die Home-Seite zeigt dir, ob deine Kalorien passen.', 'Viel Alltagsbewegung, zum Beispiel zu Fuss oder mit dem Velo, hilft zusätzlich.'],
    ausdauer: ['Kurze Pausen (45 bis 90 Sekunden), damit der Puls oben bleibt.', 'Dazu 2 bis 3 Mal pro Woche 30 bis 45 Minuten Ausdauer: Laufen, Velo oder Rudern.'],
  }[ziel];
  if (stand.maxe.kniebeuge || stand.maxe.bank || stand.maxe.kreuzheben) gruende.push('Startgewichte für die Hauptübungen sind aus deinen Bestwerten gerechnet.');
  gruende.push(`Pro Training etwa ${antworten.minuten || 60} Minuten, darum höchstens ${budget} Sätze.`);
  return { titel, ziel, gruende, extras, tage: ergebnis, stand };
}

// Passende Übungen für dein Ziel und deine Schwachstellen (zum Hinzufügen oder Tauschen)
const GRUPPEN = {
  kniebeuge: { titel: 'Für die Kniebeuge', ids: ['ek0138', 'ek0133', 'ek0160', 'ek0127', 'ek0123', 'ek0115', 'ek0130'] },
  bank: { titel: 'Fürs Bankdrücken', ids: ['ek0049', 'ek0043', 'ek0061', 'ek0055', 'ek0172', 'ek0175', 'ek0183', 'ek0205', 'ek0077'] },
  kreuzheben: { titel: 'Fürs Kreuzheben', ids: ['ek0118', 'ek0101', 'ek0103', 'ek0026', 'ek0029', 'ek0030', 'ek0107', 'ek0109'] },
  ruecken: { titel: 'Rücken', ids: ['ek0087', 'ek0093', 'ek0096', 'ek0025', 'ek0026', 'ek0029', 'ek0086'] },
  schultern: { titel: 'Schultern', ids: ['ek0004', 'ek0031', 'ek0038', 'ek0018', 'ek0035', 'ek0032', 'ek0020'] },
  arme: { titel: 'Arme', ids: ['ek0226', 'ek0224', 'ek0227', 'ek0205', 'ek0206', 'ek0183', 'ek0172', 'ek0192'] },
  bauch: { titel: 'Bauch und Rumpf', ids: ['ek0286', 'ek0021', 'ek0288', 'ek0113', 'ek0291', 'ek0103'] },
  ausdauer: { titel: 'Kondition', ids: ['ek0121', 'ek0154', 'ek0137', 'ek0077', 'ek0148', 'ek0284', 'ek0116'] },
  brust: { titel: 'Brust', ids: ['ek0055', 'ek0061', 'ek0048', 'ek0056', 'ek0054', 'ek0077'] },
  beine: { titel: 'Beine', ids: ['ek0127', 'ek0142', 'ek0117', 'ek0115', 'ek0109', 'ek0282'] },
};

export function passendeUebungen(antworten) {
  const ziel = antworten.ziel || 'kraft';
  const standard = {
    powerlifting: ['bank', 'kniebeuge', 'kreuzheben', 'ruecken'],
    kraft: ['kniebeuge', 'bank', 'kreuzheben', 'ruecken', 'schultern'],
    muskel: ['brust', 'ruecken', 'beine', 'schultern', 'arme'],
    fett: ['beine', 'ruecken', 'brust', 'ausdauer'],
    ausdauer: ['ausdauer', 'beine', 'ruecken', 'bauch'],
  }[ziel] || [];
  const reihe = [...new Set([...(antworten.fokus || []), ...standard])];
  const erlaubt = ERLAUBT[antworten.geraet] || null;
  return reihe
    .map((g) => GRUPPEN[g])
    .filter(Boolean)
    .map((g) => ({ titel: g.titel, ids: g.ids.filter((id) => { const u = uebungNachId(id); return u && (!erlaubt || erlaubt.has(u.geraet)); }) }))
    .filter((g) => g.ids.length);
}
