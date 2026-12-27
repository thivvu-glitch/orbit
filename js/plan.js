// Trainingspläne: Daten anlegen, ändern, löschen. Die Ansicht dazu ist views/plan.js.
// plaene: { id, name, pos, bildText, motiv }   plan: { id, planId, pos, uebungId, saetze, wdh, kg, notiz }
import * as store from './store.js';
import { ALTE_IDS } from './uebungsdb.js';

export function plaene() {
  return [...store.alle('plaene')].sort((a, b) => (Number(a.pos) || 0) - (Number(b.pos) || 0));
}

export function planVon(id) {
  return store.alle('plaene').find((p) => p.id === id) || null;
}

export function zeilenVon(planId) {
  return store
    .alle('plan')
    .filter((z) => z.planId === planId)
    .sort((a, b) => (Number(a.pos) || 0) - (Number(b.pos) || 0));
}

export function nummer(planId) {
  const i = plaene().findIndex((p) => p.id === planId);
  return String(i + 1).padStart(2, '0');
}

// uebungen: [{ id, saetze, wdh, kg?, notiz? }]; extra: { bildText, motiv } fürs Titelbild
export async function neuerPlan(name = '', uebungen = [], extra = {}) {
  const liste = plaene();
  const pos = liste.reduce((m, p) => Math.max(m, Number(p.pos) || 0), 0) + 1;
  const plan = await store.speichern('plaene', { id: store.neueId(), name: name || `Plan ${liste.length + 1}`, pos, ...extra });
  if (uebungen.length) {
    await store.speichernViele(
      'plan',
      uebungen.map((u, i) => ({
        id: store.neueId(),
        planId: plan.id,
        pos: i + 1,
        uebungId: u.id,
        saetze: u.saetze || 3,
        wdh: u.wdh || 10,
        ...(Number(u.kg) > 0 ? { kg: Number(u.kg) } : {}),
        ...(u.notiz ? { notiz: u.notiz } : {}),
      }))
    );
  }
  return plan;
}

export async function umbenennen(planId, name) {
  const p = planVon(planId);
  if (!p) throw new Error('Plan nicht gefunden');
  const neu = String(name || '').trim();
  if (!neu || neu === p.name) return;
  await store.speichern('plaene', { ...p, name: neu });
}

// Titelbild: Text im Bild und Motiv (0–5)
export async function bildAendern(planId, patch) {
  const p = planVon(planId);
  if (!p) throw new Error('Plan nicht gefunden');
  const neu = { ...p };
  if ('bildText' in patch) neu.bildText = String(patch.bildText || '').trim().slice(0, 40);
  if ('motiv' in patch) neu.motiv = Number(patch.motiv) || 0;
  await store.speichern('plaene', neu);
}

export async function uebungHinzufuegen(planId, uebungId, saetze = 3, wdh = 10) {
  if (!planVon(planId)) throw new Error('Plan nicht gefunden');
  const zeilen = zeilenVon(planId);
  const pos = zeilen.reduce((m, z) => Math.max(m, Number(z.pos) || 0), 0) + 1;
  return store.speichern('plan', {
    id: store.neueId(),
    planId,
    pos,
    uebungId,
    saetze: Math.max(1, Math.min(10, Number(saetze) || 3)),
    wdh: Math.max(1, Math.min(50, Number(wdh) || 10)),
  });
}

export async function zeileAendern(zeilenId, feld, delta) {
  const z = store.alle('plan').find((x) => x.id === zeilenId);
  if (!z) return;
  const grenzen = { saetze: [1, 10], wdh: [1, 50] };
  const [min, max] = grenzen[feld];
  const wert = Math.max(min, Math.min(max, (Number(z[feld]) || 0) + delta));
  if (wert !== Number(z[feld])) await store.speichern('plan', { ...z, [feld]: wert });
}

export async function zeileVerschieben(zeilenId, richtung) {
  const z = store.alle('plan').find((x) => x.id === zeilenId);
  if (!z) return;
  const zeilen = zeilenVon(z.planId);
  const i = zeilen.findIndex((x) => x.id === zeilenId);
  const j = i + richtung;
  if (j < 0 || j >= zeilen.length) return;
  const neu = zeilen.map((x, k) => ({ ...x, pos: k + 1 }));
  [neu[i].pos, neu[j].pos] = [neu[j].pos, neu[i].pos];
  await store.speichernViele('plan', [neu[i], neu[j]]);
}

export async function zeileEntfernen(zeilenId) {
  await store.entfernen('plan', zeilenId);
}

export async function planLoeschen(planId) {
  await store.ersetzeViele('plan', (z) => z.planId === planId, []);
  await store.entfernen('plaene', planId);
}

// Beim Start: Daten aus früheren Versionen aufräumen (automatischer Coach-Plan, alte Übungs-Ids).
export async function aufraeumen() {
  if (store.alle('plan').some((z) => !z.planId)) await store.ersetzeViele('plan', (z) => !z.planId, []);
  for (const u of store.alle('uebungen').filter((x) => x.dbId)) await store.entfernen('uebungen', u.id);
  const umgestellt = store
    .alle('training')
    .filter((t) => ALTE_IDS[t.uebungId])
    .map((t) => ({ ...t, uebungId: ALTE_IDS[t.uebungId] }));
  if (umgestellt.length) await store.speichernViele('training', umgestellt);
}
