// Übungsdatenbank: Free Exercise DB (gemeinfrei, über 800 Übungen mit je zwei Fotos und Anleitung).
// Die App lädt die Liste direkt von GitHub. Bilder werden per Link angezeigt, nicht kopiert.
// Quelle: https://github.com/yuhonas/free-exercise-db

export const DB_BASIS = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/';
export const DB_QUELLE = 'https://github.com/yuhonas/free-exercise-db';

export function bildUrl(dbId, nr = 0) {
  return dbId ? `${DB_BASIS}exercises/${dbId}/${nr}.jpg` : '';
}

const MUSKEL_DE = {
  quadriceps: 'Oberschenkel vorne', hamstrings: 'Beinbeuger', glutes: 'Gesäss', calves: 'Waden',
  adductors: 'Adduktoren', abductors: 'Abduktoren', lats: 'Latissimus', 'middle back': 'Mittlerer Rücken',
  'lower back': 'Unterer Rücken', traps: 'Trapez', chest: 'Brust', shoulders: 'Schultern', biceps: 'Bizeps',
  triceps: 'Trizeps', forearms: 'Unterarme', abdominals: 'Bauch', neck: 'Nacken',
};

const GRUPPE_VON_MUSKEL = {
  quadriceps: 'Beine', hamstrings: 'Beine', glutes: 'Beine', calves: 'Beine', adductors: 'Beine', abductors: 'Beine',
  lats: 'Rücken', 'middle back': 'Rücken', 'lower back': 'Rücken', traps: 'Rücken', neck: 'Rücken',
  chest: 'Brust', shoulders: 'Schulter', biceps: 'Arme', triceps: 'Arme', forearms: 'Arme', abdominals: 'Core',
};

const GERAET_DE = {
  barbell: 'Langhantel', dumbbell: 'Kurzhantel', cable: 'Kabelzug', machine: 'Maschine', 'body only': 'Körpergewicht',
  kettlebells: 'Kettlebell', bands: 'Band', 'e-z curl bar': 'SZ-Stange', 'medicine ball': 'Medizinball',
  'exercise ball': 'Gymnastikball', 'foam roll': 'Faszienrolle', other: 'Sonstiges',
};

const SCHRITT_VON_GERAET = { barbell: 2.5, 'e-z curl bar': 1.25, dumbbell: 1.25, cable: 2.5, machine: 5, kettlebells: 4 };

export function muskelnDe(liste) {
  return (liste || []).map((m) => MUSKEL_DE[m] || m).join(', ');
}

export function geraetDe(geraet) {
  return GERAET_DE[geraet] || (geraet ? String(geraet) : 'Sonstiges');
}

export function gruppeVon(e) {
  if (e.category === 'cardio') return 'Ausdauer';
  const m = (e.primaryMuscles || [])[0];
  return GRUPPE_VON_MUSKEL[m] || 'Core';
}

function slugId(text) {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Ein Eintrag aus der Datenbank wird zu einer Zeile im eigenen Übungs-Pool.
export function ausDatenbank(e) {
  const cardio = e.category === 'cardio';
  const isolation = e.mechanic === 'isolation';
  return {
    id: `db-${slugId(e.id)}`,
    name: e.name,
    gruppe: gruppeVon(e),
    typ: cardio ? 'Ausdauer' : 'Zusatz',
    geraet: geraetDe(e.equipment),
    met: cardio ? 7 : isolation ? 3.5 : 5,
    schritt: cardio ? 0 : SCHRITT_VON_GERAET[e.equipment] ?? 0,
    bild: bildUrl(e.id, 0),
    bild2: (e.images || []).length > 1 ? bildUrl(e.id, 1) : '',
    muskeln: muskelnDe(e.primaryMuscles),
    muskeln2: muskelnDe(e.secondaryMuscles),
    anleitung: (e.instructions || []).join('\n'),
    sprache: 'en',
    dbId: e.id,
  };
}

// Suche in der Datenbank: Name enthält alle Suchwörter, optional nach Muskelgruppe gefiltert.
export function suche(liste, text, gruppe = '', max = 20) {
  const woerter = String(text || '').toLowerCase().split(/\s+/).filter(Boolean);
  return liste
    .filter((e) => !gruppe || gruppeVon(e) === gruppe)
    .filter((e) => {
      // jedes Suchwort muss am Anfang eines Wortes im Namen stehen ("row" findet "Barbell Row", nicht "Throw")
      const teile = e.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      return woerter.every((w) => teile.some((t) => t.startsWith(w)));
    })
    .slice(0, max);
}

let cache = null;

export async function ladeDatenbank() {
  if (cache) return cache;
  const antwort = await fetch(`${DB_BASIS}dist/exercises.json`);
  if (!antwort.ok) throw new Error('Übungsdatenbank nicht erreichbar');
  cache = await antwort.json();
  return cache;
}
