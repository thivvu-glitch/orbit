// Langhantel: Aufwärmsätze bis zum Arbeitsgewicht und Scheiben pro Seite.
// Stange 20 kg, Scheiben in den Farben der Wettkampfscheiben.

export const STANGE = 20;
export const SCHEIBEN = [25, 20, 15, 10, 5, 2.5, 1.25];
export const SCHEIBEN_FARBE = { 25: 'rot', 20: 'blau', 15: 'gelb', 10: 'gruen', 5: 'weiss', 2.5: 'schwarz', 1.25: 'chrom' };

const runde = (kg, schritt = 2.5) => Math.round(Number(kg) / schritt) * schritt;

// Scheiben pro Seite für ein Gesamtgewicht (grösste zuerst). rest > 0: lässt sich nicht genau legen.
export function scheiben(gesamt, stange = STANGE, vorhanden = SCHEIBEN) {
  let seite = (Number(gesamt) - stange) / 2;
  if (!(seite > 0)) return { proSeite: [], rest: 0 };
  const proSeite = [];
  for (const s of vorhanden) {
    while (seite >= s - 1e-9) {
      proSeite.push(s);
      seite -= s;
    }
  }
  return { proSeite, rest: Math.round(seite * 100) / 100 };
}

// Aufwärmsätze: leere Stange, dann 40, 60, 75 und (bei schweren Sätzen bis 5 Wiederholungen) 85 % vom Arbeitsgewicht
export function aufwaermen(arbeit, wdhArbeit = 5, stange = STANGE) {
  const a = Number(arbeit) || 0;
  if (a < stange + 20) return [];
  const stufen = [[0.4, 5], [0.6, 3], [0.75, 2]];
  if (Number(wdhArbeit) <= 5) stufen.push([0.85, 1]);
  const saetze = [{ kg: stange, wdh: 10 }];
  for (const [p, wdh] of stufen) {
    const kg = Math.max(stange, runde(a * p));
    if (kg >= a - 2.5 || kg <= saetze[saetze.length - 1].kg) continue;
    saetze.push({ kg, wdh });
  }
  return saetze;
}
