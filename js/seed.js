// Startdaten: Übungs-Pool, Trainingsvorlage, Haushalt-Aufgaben.
// Alle Werte sind Vorschläge und können in der App geändert werden.
import { baueBlock } from './logic.js';
import { bildUrl } from './uebungsdb.js';

export const MUSKELGRUPPEN = ['Beine', 'Rücken', 'Brust', 'Schulter', 'Arme', 'Core', 'Ausdauer'];
export const TYPEN = ['Haupt', 'Zusatz', 'Ausdauer'];
export const LADEN = ['Supermarkt', 'Drogerie'];
export const GERAETE = ['Langhantel', 'Kurzhantel', 'Kabelzug', 'Maschine', 'Körpergewicht', 'Kettlebell', 'SZ-Stange', 'Band', 'Strecke', 'Rad', 'Becken', 'Sonstiges'];
export const STANDARD_GYM = { id: 'gym-haupt', name: 'Hauptgym', geraete: GERAETE.join(',') };

// met = MET-Wert für die Kalorien-Schätzung, schritt = Gewichtsschritt bei Steigerung (kg)
// dbId = Eintrag in der Free Exercise DB (Fotos und Anleitung), anleitung = Schritte auf Deutsch, eine pro Zeile
const U = (u) => ({
  bild: bildUrl(u.dbId, 0),
  bild2: u.dbId ? bildUrl(u.dbId, 1) : '',
  muskeln2: '',
  sprache: 'de',
  ...u,
  anleitung: (u.anleitung || []).join('\n'),
});

export const UEBUNGEN = [
  U({ id: 'kniebeuge', name: 'Kniebeuge', gruppe: 'Beine', typ: 'Haupt', geraet: 'Langhantel', met: 5, schritt: 2.5, dbId: 'Barbell_Squat',
    muskeln: 'Oberschenkel vorne', muskeln2: 'Gesäss, Beinbeuger, Waden, Unterer Rücken',
    anleitung: [
      'Stange im Rack knapp unter Schulterhöhe einhängen, darunter treten und auf die hintere Schulter legen.',
      'Mit den Beinen aus dem Rack drücken, zurücktreten. Füsse schulterbreit, Zehen leicht nach aussen.',
      'Einatmen, Knie und Hüfte beugen, bis die Oberschenkel knapp unter 90 Grad sind. Kopf oben, Rücken gerade.',
      'Ausatmen und über die Fersen zurück in den Stand drücken.',
      'Für den Wettkampf: Hüftbeuge unter die Oberkante der Knie.',
    ] }),
  U({ id: 'bankdruecken', name: 'Bankdrücken', gruppe: 'Brust', typ: 'Haupt', geraet: 'Langhantel', met: 5, schritt: 2.5, dbId: 'Barbell_Bench_Press_-_Medium_Grip',
    muskeln: 'Brust', muskeln2: 'Schultern, Trizeps',
    anleitung: [
      'Auf die Bank legen, Füsse fest am Boden, Stange etwas breiter als schulterbreit greifen.',
      'Stange aus der Ablage heben und mit gestreckten Armen über der Brust halten.',
      'Einatmen und die Stange kontrolliert bis zur Mitte der Brust senken.',
      'Ausatmen und die Stange wieder nach oben drücken.',
    ] }),
  U({ id: 'kreuzheben', name: 'Kreuzheben', gruppe: 'Rücken', typ: 'Haupt', geraet: 'Langhantel', met: 6, schritt: 2.5, dbId: 'Barbell_Deadlift',
    muskeln: 'Gesäss, Beinbeuger, Oberschenkel vorne', muskeln2: 'Unterer Rücken, Trapez, Latissimus, Unterarme',
    anleitung: [
      'Füsse hüftbreit, die Stange über der Fussmitte.',
      'In die Knie gehen, Stange schulterbreit greifen. Rücken gerade, Brust raus.',
      'Mit den Beinen vom Boden drücken und die Stange nah am Körper hochziehen, bis Hüfte und Knie gestreckt sind.',
      'Die Stange kontrolliert auf dem gleichen Weg zurück zum Boden führen.',
    ] }),
  U({ id: 'rum-kreuzheben', name: 'Rumänisches Kreuzheben', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Langhantel', met: 5, schritt: 1.25, dbId: 'Romanian_Deadlift',
    muskeln: 'Beinbeuger', muskeln2: 'Gesäss, Unterer Rücken, Waden',
    anleitung: [
      'Stange schulterbreit vor den Oberschenkeln halten, Knie leicht gebeugt.',
      'Hüfte nach hinten schieben und die Stange nah an den Beinen nach unten führen. Rücken gerade.',
      'Senken, bis du eine Dehnung hinten im Oberschenkel spürst.',
      'Hüfte nach vorne schieben und zurück in den Stand kommen.',
    ] }),
  U({ id: 'split-kniebeuge', name: 'Bulgarische Split-Kniebeuge', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Kurzhantel', met: 5, schritt: 1.25, dbId: 'Split_Squat_with_Dumbbells',
    muskeln: 'Oberschenkel vorne', muskeln2: 'Gesäss, Beinbeuger',
    anleitung: [
      'Kurzhanteln seitlich halten, einen Fuss hinten auf eine Bank legen.',
      'Das vordere Bein steht etwa einen grossen Schritt vor der Bank.',
      'Senken, bis der vordere Oberschenkel fast waagrecht ist. Oberkörper aufrecht.',
      'Über die vordere Ferse hochdrücken. Nach allen Wiederholungen die Seite wechseln.',
    ] }),
  U({ id: 'beinpresse', name: 'Beinpresse', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Maschine', met: 5, schritt: 5, dbId: 'Leg_Press',
    muskeln: 'Oberschenkel vorne', muskeln2: 'Gesäss, Beinbeuger, Waden',
    anleitung: [
      'In die Maschine setzen, Füsse schulterbreit auf die Platte stellen.',
      'Platte entriegeln und die Beine fast ganz strecken, ohne die Knie durchzudrücken.',
      'Einatmen und die Platte senken, bis die Knie etwa 90 Grad gebeugt sind.',
      'Ausatmen und über die Fersen zurückdrücken.',
    ] }),
  U({ id: 'hip-thrust', name: 'Hip Thrust', gruppe: 'Beine', typ: 'Zusatz', geraet: 'Langhantel', met: 4.5, schritt: 2.5, dbId: 'Barbell_Hip_Thrust',
    muskeln: 'Gesäss', muskeln2: 'Beinbeuger, Waden',
    anleitung: [
      'Mit dem oberen Rücken an eine Bank lehnen, Stange über der Hüfte, Füsse flach am Boden.',
      'Hüfte nach oben drücken, bis Oberkörper und Oberschenkel eine Linie bilden.',
      'Oben das Gesäss kurz anspannen.',
      'Hüfte kontrolliert wieder absenken.',
    ] }),
  U({ id: 'schraegbank', name: 'Schrägbankdrücken', gruppe: 'Brust', typ: 'Zusatz', geraet: 'Kurzhantel', met: 5, schritt: 1.25, dbId: 'Incline_Dumbbell_Press',
    muskeln: 'Brust', muskeln2: 'Schultern, Trizeps',
    anleitung: [
      'Auf eine Schrägbank (etwa 30 bis 45 Grad) setzen, Kurzhanteln auf den Oberschenkeln.',
      'Zurücklehnen und die Hanteln seitlich auf Brusthöhe bringen, Handflächen nach vorne.',
      'Ausatmen und die Hanteln nach oben drücken, bis die Arme fast gestreckt sind.',
      'Einatmen und die Hanteln langsam zurück auf Brusthöhe senken.',
    ] }),
  U({ id: 'rudern', name: 'Langhantelrudern', gruppe: 'Rücken', typ: 'Zusatz', geraet: 'Langhantel', met: 5, schritt: 2.5, dbId: 'Bent_Over_Barbell_Row',
    muskeln: 'Mittlerer Rücken', muskeln2: 'Latissimus, Bizeps, Schultern',
    anleitung: [
      'Stange schulterbreit greifen, Knie leicht beugen, Oberkörper weit nach vorne neigen. Rücken gerade.',
      'Die Stange hängt mit gestreckten Armen unter den Schultern.',
      'Ausatmen und die Stange zum unteren Bauch ziehen, Ellbogen nah am Körper.',
      'Oben kurz halten und die Stange langsam wieder senken.',
    ] }),
  U({ id: 'klimmzug', name: 'Klimmzug', gruppe: 'Rücken', typ: 'Zusatz', geraet: 'Körpergewicht', met: 5, schritt: 0, dbId: 'Pullups',
    muskeln: 'Latissimus', muskeln2: 'Bizeps, Mittlerer Rücken',
    anleitung: [
      'Stange etwas breiter als schulterbreit greifen und mit gestreckten Armen hängen.',
      'Ausatmen und dich hochziehen, bis das Kinn über der Stange ist.',
      'Oben kurz halten.',
      'Einatmen und langsam wieder ablassen, bis die Arme gestreckt sind.',
    ] }),
  U({ id: 'schulterdruecken', name: 'Schulterdrücken', gruppe: 'Schulter', typ: 'Zusatz', geraet: 'Kurzhantel', met: 5, schritt: 1.25, dbId: 'Dumbbell_Shoulder_Press',
    muskeln: 'Schultern', muskeln2: 'Trizeps',
    anleitung: [
      'Auf eine Bank mit Rückenlehne setzen, Kurzhanteln auf Schulterhöhe, Handflächen nach vorne.',
      'Ausatmen und die Hanteln über den Kopf drücken, bis die Arme fast gestreckt sind.',
      'Oben kurz halten.',
      'Einatmen und die Hanteln langsam auf Schulterhöhe senken.',
    ] }),
  U({ id: 'seitheben', name: 'Seitheben', gruppe: 'Schulter', typ: 'Zusatz', geraet: 'Kurzhantel', met: 3.5, schritt: 0.5, dbId: 'Side_Lateral_Raise',
    muskeln: 'Schultern',
    anleitung: [
      'Aufrecht stehen, Kurzhanteln seitlich, Ellbogen leicht gebeugt.',
      'Die Arme seitlich anheben, bis sie auf Schulterhöhe sind.',
      'Oben kurz halten.',
      'Langsam wieder senken.',
    ] }),
  U({ id: 'curls', name: 'Bizeps-Curls', gruppe: 'Arme', typ: 'Zusatz', geraet: 'Kurzhantel', met: 3.5, schritt: 1.25, dbId: 'Dumbbell_Bicep_Curl',
    muskeln: 'Bizeps', muskeln2: 'Unterarme',
    anleitung: [
      'Aufrecht stehen, Kurzhanteln seitlich, Handflächen nach vorne, Ellbogen am Körper.',
      'Ausatmen und die Hanteln zu den Schultern hochbeugen. Nur der Unterarm bewegt sich.',
      'Oben kurz anspannen.',
      'Einatmen und langsam wieder senken.',
    ] }),
  U({ id: 'pushdown', name: 'Trizeps-Pushdown', gruppe: 'Arme', typ: 'Zusatz', geraet: 'Kabelzug', met: 3.5, schritt: 2.5, dbId: 'Triceps_Pushdown',
    muskeln: 'Trizeps',
    anleitung: [
      'Am Kabelzug stehen, Stange schulterbreit greifen, Ellbogen am Körper.',
      'Ausatmen und die Stange nach unten drücken, bis die Arme gestreckt sind.',
      'Unten kurz anspannen.',
      'Einatmen und die Stange langsam zurück auf Brusthöhe kommen lassen.',
    ] }),
  U({ id: 'plank', name: 'Plank', gruppe: 'Core', typ: 'Zusatz', geraet: 'Körpergewicht', met: 3, schritt: 0, dbId: 'Plank',
    muskeln: 'Bauch',
    anleitung: [
      'Auf Unterarme und Zehenspitzen stützen, Ellbogen unter den Schultern.',
      'Der Körper bildet eine gerade Linie von Kopf bis Fersen.',
      'Bauch und Gesäss anspannen und die Position halten.',
    ] }),
  U({ id: 'laufen', name: 'Laufen (locker)', gruppe: 'Ausdauer', typ: 'Ausdauer', geraet: 'Strecke', met: 9.8, schritt: 0, dbId: 'Running_Treadmill',
    muskeln: 'Oberschenkel vorne', muskeln2: 'Waden, Gesäss, Beinbeuger',
    anleitung: [
      'Locker loslaufen, so dass du dich noch unterhalten könntest.',
      'Aufrecht laufen, die Arme schwingen locker mit.',
      'Die Dauer aus dem Plan halten.',
    ] }),
  U({ id: 'rad', name: 'Rad (locker)', gruppe: 'Ausdauer', typ: 'Ausdauer', geraet: 'Rad', met: 7.5, schritt: 0, dbId: 'Bicycling',
    muskeln: 'Oberschenkel vorne', muskeln2: 'Waden, Gesäss, Beinbeuger',
    anleitung: [
      'Locker fahren, gleichmässig treten.',
      'Die Dauer aus dem Plan halten.',
    ] }),
  U({ id: 'schwimmen', name: 'Schwimmen', gruppe: 'Ausdauer', typ: 'Ausdauer', geraet: 'Becken', met: 6, schritt: 0, dbId: '',
    muskeln: 'Ganzer Körper',
    anleitung: ['Locker schwimmen, die Dauer aus dem Plan halten.'] }),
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
    gyms: [{ ...STANDARD_GYM }],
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
