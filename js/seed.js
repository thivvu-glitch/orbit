// Startdaten: Übungs-Pool, Trainingsvorlage, Haushalt-Aufgaben.
// Alle Werte sind Vorschläge und können in der App geändert werden.
import { baueBlock } from './logic.js';

export const MUSKELGRUPPEN = ['Beine', 'Rücken', 'Brust', 'Schulter', 'Arme', 'Core', 'Ausdauer'];
export const TYPEN = ['Haupt', 'Zusatz', 'Ausdauer'];
export const LADEN = ['Supermarkt', 'Drogerie'];

// met = MET-Wert für die Kalorien-Schätzung, schritt = Gewichtsschritt bei Steigerung (kg)
export const UEBUNGEN = [
  { id: 'kniebeuge', name: 'Kniebeuge', gruppe: 'Beine', typ: 'Haupt', geraet: 'Langhantel', met: 5, schritt: 2.5, bild: '' },
  { id: 'bankdruecken', name: 'Bankdrücken', gruppe: 'Brust', typ: 'Haupt', geraet: 'Langhantel', met: 5, schritt: 2.5, bild: '' },
  { id: 'kreuzheben', name: 'Kreuzheben', gruppe: 'Rücken', typ: 'Haupt', geraet: 'Langhantel', met: 6, schritt: 2.5, bild: '' },
  { id: 'rum-kreuzheben', name: 'Rumänisches Kreuzheben', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Langhantel', met: 5, schritt: 1.25, bild: '' },
  { id: 'split-kniebeuge', name: 'Bulgarische Split-Kniebeuge', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Kurzhantel', met: 5, schritt: 1.25, bild: '' },
  { id: 'beinpresse', name: 'Beinpresse', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Maschine', met: 5, schritt: 5, bild: '' },
  { id: 'hip-thrust', name: 'Hip Thrust', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Langhantel', met: 4.5, schritt: 2.5, bild: '' },
  { id: 'schraegbank', name: 'Schrägbankdrücken', gruppe: 'Brust', typ: 'Zusatz', geraet: 'Kurzhantel', met: 5, schritt: 1.25, bild: '' },
  { id: 'rudern', name: 'Langhantelrudern', gruppe: 'Rücken', typ: 'Zusatz', geraet: 'Langhantel', met: 5, schritt: 2.5, bild: '' },
  { id: 'klimmzug', name: 'Klimmzug', gruppe: 'Rücken', typ: 'Zusatz', geraet: 'Körpergewicht', met: 5, schritt: 0, bild: '' },
  { id: 'schulterdruecken', name: 'Schulterdrücken', gruppe: 'Schulter', typ: 'Zusatz', geraet: 'Kurzhantel', met: 5, schritt: 1.25, bild: '' },
  { id: 'seitheben', name: 'Seitheben', gruppe: 'Schulter', typ: 'Zusatz', geraet: 'Kurzhantel', met: 3.5, schritt: 0.5, bild: '' },
  { id: 'curls', name: 'Bizeps-Curls', gruppe: 'Arme', typ: 'Zusatz', geraet: 'Kurzhantel', met: 3.5, schritt: 1.25, bild: '' },
  { id: 'pushdown', name: 'Trizeps-Pushdown', gruppe: 'Arme', typ: 'Zusatz', geraet: 'Kabelzug', met: 3.5, schritt: 2.5, bild: '' },
  { id: 'plank', name: 'Plank', gruppe: 'Core', typ: 'Zusatz', geraet: 'Körpergewicht', met: 3, schritt: 0, bild: '' },
  { id: 'laufen', name: 'Laufen (locker)', gruppe: 'Ausdauer', typ: 'Ausdauer', geraet: 'Strecke', met: 9.8, schritt: 0, bild: '' },
  { id: 'rad', name: 'Rad (locker)', gruppe: 'Ausdauer', typ: 'Ausdauer', geraet: 'Rad', met: 7.5, schritt: 0, bild: '' },
  { id: 'schwimmen', name: 'Schwimmen', gruppe: 'Ausdauer', typ: 'Ausdauer', geraet: 'Becken', met: 6, schritt: 0, bild: '' },
];

// Vorlage für einen Block. "rotiert" = Slot wird aus dem Pool neu besetzt.
export const VORLAGE = [
  {
    tag: 'A',
    name: 'Kniebeuge-Tag',
    slots: [
      { uebung: 'kniebeuge', saetze: 3, wdh: 5, start: 170 },
      { uebung: 'rum-kreuzheben', saetze: 3, wdh: 8, start: 100 },
      { gruppe: 'Beine', rotiert: true, saetze: 3, wdh: 10, start: 0 },
    ],
  },
  {
    tag: 'B',
    name: 'Bank-Tag',
    slots: [
      { uebung: 'bankdruecken', saetze: 3, wdh: 5, start: 100 },
      { uebung: 'rudern', saetze: 3, wdh: 8, start: 70 },
      { gruppe: 'Schulter', rotiert: true, saetze: 3, wdh: 10, start: 0 },
    ],
  },
  {
    tag: 'C',
    name: 'Kreuzheben-Tag',
    slots: [
      { uebung: 'kreuzheben', saetze: 3, wdh: 3, start: 180 },
      { gruppe: 'Arme', rotiert: true, saetze: 3, wdh: 12, start: 0 },
      { uebung: 'plank', saetze: 3, wdh: 45, start: 0 },
    ],
  },
  {
    tag: 'D',
    name: 'Ausdauer',
    slots: [{ uebung: 'laufen', saetze: 1, wdh: 0, start: 0, dauer: 40 }],
  },
];

export const HAUSHALT_WOCHE = ['Küche abziehen', 'Wohnzimmer, Staub', 'Bad putzen', 'Boden prüfen (Roborock)'];
export const HAUSHALT_MONAT = ['Küche gründlich', 'Bad gründlich', 'Fenster', 'Kühlschrank', 'Keller-Check'];
export const EINKAUF_OFT = ['Müesli', 'Kaffee', 'Zahnpasta', 'Toilettenpapier', 'Milch', 'Eier', 'Reis', 'Haferflocken', 'Bananen', 'Waschmittel'];

export function seedState() {
  const plan = baueBlock({
    vorlage: VORLAGE,
    pool: UEBUNGEN,
    training: [],
    blockNr: 1,
    start: new Date(2027, 0, 1),
  });
  return {
    uebungen: UEBUNGEN.map((u) => ({ ...u })),
    plan,
    training: [],
    einheiten: [],
    essen: [],
    haushalt: [
      ...HAUSHALT_WOCHE.map((name, i) => ({ id: `hw${i + 1}`, bereich: 'woche', name, letzte: '' })),
      ...HAUSHALT_MONAT.map((name, i) => ({ id: `hm${i + 1}`, bereich: 'monat', name, letzte: '' })),
    ],
    ausmisten: [],
    einkauf: [],
    termine: [],
    aufgaben: [],
  };
}
