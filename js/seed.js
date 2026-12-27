// Startdaten und feste Listen.
// Übungen stehen nicht hier: Sie kommen aus data/uebungen.json (gezeichnete Übungen) oder sind deine eigenen.

export const GRUPPEN = ['Beine', 'Brust', 'Rücken', 'Schulter', 'Arme', 'Bauch'];
export const GERAETE = ['Langhantel', 'Kurzhantel', 'Kabelzug', 'Maschine', 'Multipresse', 'Körpergewicht', 'Band', 'Kettlebell', 'Sonstiges'];
export const ARTEN = ['Grundübung', 'Isolation', 'Ausdauer'];

export function seedState() {
  return { uebungen: [], plaene: [], plan: [], training: [], einheiten: [], essen: [], gewicht: [], vorlagen: [], aktivitaet: [] };
}
