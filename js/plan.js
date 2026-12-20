// Plan: Blöcke aus der Vorlage bauen, mit den Antworten des Coachs (Schwächen, Zeit pro Einheit).
import * as store from './store.js';
import { VORLAGE } from './seed.js';
import { baueBlock, vorlageMitSchwaechen } from './logic.js';
import { pool } from './views/fit.js';

// Block 1 startet am 1. Januar 2027
export const BLOCK_START = new Date(2027, 0, 1);

export function coachVorlage() {
  const e = store.getEinstellungen();
  return vorlageMitSchwaechen(VORLAGE, e.schwaechen || [], e.minuten || 60);
}

// Zeilen für einen Block bauen, mit den aktuellen Coach-Antworten
export function zeilenFuerBlock({ blockNr, start, geraete = null, datenPool = pool() }) {
  return baueBlock({
    vorlage: coachVorlage(),
    pool: datenPool,
    training: store.alle('training'),
    blockNr,
    start,
    geraete,
  });
}

// Den ersten Block neu bauen, solange noch nichts trainiert ist. Gibt die Zahl der Zeilen zurück (0: nichts gebaut).
export async function ersterBlockNeu() {
  const zeilen = zeilenFuerBlock({ blockNr: 1, start: BLOCK_START });
  if (!zeilen.length) return 0;
  await store.ersetzeViele('plan', (p) => Number(p.block) === 1, zeilen);
  return zeilen.length;
}
