// Startdaten: Trainingsvorlage, Gym, Haushalt-Aufgaben.
// Übungen selbst stehen nicht hier, sie kommen immer aus der Übungsdatenbank (uebungsdb.js).
// Alle Werte sind Vorschläge und können in der App geändert werden.

export const MUSKELGRUPPEN = ['Beine', 'Rücken', 'Brust', 'Schulter', 'Arme', 'Core', 'Ausdauer'];
export const TYPEN = ['Haupt', 'Zusatz', 'Ausdauer'];
export const LADEN = ['Supermarkt', 'Drogerie'];
export const GERAETE = ['Langhantel', 'Kurzhantel', 'Kabelzug', 'Maschine', 'Körpergewicht', 'Kettlebell', 'SZ-Stange', 'Band', 'Strecke', 'Rad', 'Becken', 'Sonstiges'];
export const STANDARD_GYM = { id: 'gym-haupt', name: 'Hauptgym', geraete: GERAETE.join(',') };

// Die drei Hauptübungen stehen fest im Plan: Ihr Bestwert wird im Fortschritt verfolgt.
// dbId = Id in der Übungsdatenbank, kurz = Name in den Kacheln (passt in die schmale Ansicht)
export const HAUPT = [
  { dbId: 'Barbell_Squat', kurz: 'Kniebeuge' },
  { dbId: 'Barbell_Bench_Press_-_Medium_Grip', kurz: 'Bankdrücken' },
  { dbId: 'Barbell_Deadlift', kurz: 'Kreuzheben' },
];

// Vorlage für einen Block.
// db = feste Übung (Id in der Datenbank), rotiert = der Coach wählt beim Blockbau eine Zusatzübung
// der Muskelgruppe aus der Datenbank. Plank (Zeit) und Laufen (Dauer) bleiben fest,
// weil Sätze und Dauer dafür anders zählen.
export const VORLAGE = [
  {
    tag: 'A',
    name: 'Kniebeuge-Tag',
    slots: [
      { db: 'Barbell_Squat', saetze: 3, wdh: 5, start: 170 },
      { gruppe: 'Beine', rotiert: true, saetze: 3, wdh: 8, start: 0 },
      { gruppe: 'Beine', rotiert: true, saetze: 3, wdh: 10, start: 0 },
    ],
  },
  {
    tag: 'B',
    name: 'Bank-Tag',
    slots: [
      { db: 'Barbell_Bench_Press_-_Medium_Grip', saetze: 3, wdh: 5, start: 100 },
      { gruppe: 'Rücken', rotiert: true, saetze: 3, wdh: 8, start: 0 },
      { gruppe: 'Schulter', rotiert: true, saetze: 3, wdh: 10, start: 0 },
    ],
  },
  {
    tag: 'C',
    name: 'Kreuzheben-Tag',
    slots: [
      { db: 'Barbell_Deadlift', saetze: 3, wdh: 3, start: 180 },
      { gruppe: 'Arme', rotiert: true, saetze: 3, wdh: 12, start: 0 },
      { db: 'Plank', saetze: 3, wdh: 45, start: 0 },
    ],
  },
  {
    tag: 'D',
    name: 'Ausdauer',
    slots: [{ db: 'Running_Treadmill', saetze: 1, wdh: 0, start: 0, dauer: 40 }],
  },
];

// Alte Startübungen aus der Zeit vor der Datenbank: alte Id → Id in der Datenbank.
// null = gibt es in der Datenbank nicht, wird entfernt.
export const ALTE_UEBUNGEN = {
  kniebeuge: 'Barbell_Squat',
  bankdruecken: 'Barbell_Bench_Press_-_Medium_Grip',
  kreuzheben: 'Barbell_Deadlift',
  'rum-kreuzheben': 'Romanian_Deadlift',
  'split-kniebeuge': 'Split_Squat_with_Dumbbells',
  beinpresse: 'Leg_Press',
  'hip-thrust': 'Barbell_Hip_Thrust',
  rudern: 'Bent_Over_Barbell_Row',
  schraegbank: 'Incline_Dumbbell_Press',
  klimmzug: 'Pullups',
  schulterdruecken: 'Dumbbell_Shoulder_Press',
  seitheben: 'Side_Lateral_Raise',
  curls: 'Dumbbell_Bicep_Curl',
  pushdown: 'Triceps_Pushdown',
  plank: 'Plank',
  laufen: 'Running_Treadmill',
  rad: 'Bicycling',
  schwimmen: null,
};

export const HAUSHALT_WOCHE = ['Küche abziehen', 'Wohnzimmer, Staub', 'Bad putzen', 'Boden prüfen (Roborock)'];
export const HAUSHALT_MONAT = ['Küche gründlich', 'Bad gründlich', 'Fenster', 'Kühlschrank', 'Keller-Check'];
export const EINKAUF_OFT = ['Müesli', 'Kaffee', 'Zahnpasta', 'Toilettenpapier', 'Milch', 'Eier', 'Reis', 'Haferflocken', 'Bananen', 'Waschmittel'];

export function seedState() {
  return {
    uebungen: [],
    gyms: [{ ...STANDARD_GYM }],
    plan: [],
    training: [],
    einheiten: [],
    essen: [],
    koerper: [],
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
