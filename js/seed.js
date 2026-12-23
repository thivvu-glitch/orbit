// Startdaten und feste Listen.
// Übungen stehen nicht hier: Sie kommen aus data/uebungen.json (gezeichnete Übungen) oder sind deine eigenen.

export const GRUPPEN = ['Beine', 'Brust', 'Rücken', 'Schulter', 'Arme', 'Bauch'];
export const GERAETE = ['Langhantel', 'Kurzhantel', 'Kabelzug', 'Maschine', 'Multipresse', 'Körpergewicht', 'Band', 'Kettlebell', 'Sonstiges'];
export const ARTEN = ['Grundübung', 'Isolation', 'Ausdauer'];

// Für die zurzeit ausgeblendeten Bereiche Haushalt und Einkauf
export const LADEN = ['Supermarkt', 'Drogerie'];
export const HAUSHALT_WOCHE = ['Küche abziehen', 'Wohnzimmer, Staub', 'Bad putzen', 'Boden prüfen (Roborock)'];
export const HAUSHALT_MONAT = ['Küche gründlich', 'Bad gründlich', 'Fenster', 'Kühlschrank', 'Keller-Check'];
export const EINKAUF_OFT = ['Müesli', 'Kaffee', 'Zahnpasta', 'Toilettenpapier', 'Milch', 'Eier', 'Reis', 'Haferflocken', 'Bananen', 'Waschmittel'];

export function seedState() {
  return { uebungen: [], plaene: [], plan: [], training: [], einheiten: [], essen: [] };
}
