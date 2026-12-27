// Plan-Coach: Standortbestimmung und Pläne für alle Ziele, Tage, Zeiten und Geräte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const db = await import('../js/uebungsdb.js');
db.uebungenSetzen(JSON.parse(readFileSync(new URL('../data/uebungen.json', import.meta.url))));
const C = await import('../js/coach.js');

test('DOTS und Epley', () => {
  assert.equal(C.dots(600, 90), 388);
  assert.equal(C.epley(100, 1), 100);
  assert.equal(Math.round(C.epley(100, 5) * 10) / 10, 116.7);
  assert.equal(C.runde(116.7), 117.5);
});

test('Standort: schwächster Lift, Ziel-Total, relative Stärke', () => {
  const s = C.standort({ ziel: 'powerlifting', kg: 83, maxe: { kniebeuge: { kg: 150, wdh: 1 }, bank: { kg: 105, wdh: 1 }, kreuzheben: { kg: 190, wdh: 1 } }, zielTotal: 600 });
  assert.equal(s.total, 445);
  assert.equal(s.schwach, 'bank');
  assert.equal(s.relativ.kreuzheben, 2.29);
  assert.ok(s.dots > 290 && s.dots < 320, `DOTS ${s.dots}`);
  assert.match(s.zielText, /fehlen 155 kg/);
  const leer = C.standort({ ziel: 'muskel', kg: 80, maxe: {} });
  assert.equal(leer.total, 0);
  assert.equal(leer.schwach, null);
});

test('Powerlifting 4 Tage: Startgewichte aus dem Maximum, Fokus auf den schwachen Lift', () => {
  const p = C.erstellePlan({ ziel: 'powerlifting', erfahrung: 'fortgeschritten', tage: 4, minuten: 75, geraet: 'studio', fokus: [], kg: 83, maxe: { kniebeuge: { kg: 150 }, bank: { kg: 105 }, kreuzheben: { kg: 190 } } });
  assert.equal(p.tage.length, 4);
  const squat = p.tage[0].uebungen[0];
  assert.deepEqual([squat.uebungId, squat.saetze, squat.wdh, squat.kg], ['ek0122', 4, 4, 120]);
  assert.match(squat.notiz, /80 % vom Maximum/);
  const alle = p.tage.flatMap((t) => t.uebungen);
  assert.ok(alle.some((u) => u.rolle === 'fokus' && u.warum.includes('Bankdrücken')), 'Fokus Bankdrücken');
  assert.ok(alle.some((u) => u.uebungId === 'ek0099' && u.kg === 155), 'Kreuzheben 82 % von 190');
});

test('Alle Ziele, Tage, Zeiten und Geräte geben gültige Pläne', () => {
  const erlaubt = { zuhause: ['Kurzhantel', 'Körpergewicht', 'Band', 'Stange', 'Gymnastikball', 'Hantelscheibe'], koerper: ['Körpergewicht', 'Band', 'Stange'] };
  for (const ziel of Object.keys(C.ZIELE)) {
    for (const tage of [2, 3, 4, 5, 6]) {
      for (const minuten of [45, 90]) {
        for (const geraet of Object.keys(C.GERAETE)) {
          for (const erfahrung of ['anfaenger', 'erfahren']) {
            const p = C.erstellePlan({ ziel, erfahrung, tage, minuten, geraet, fokus: ['bauch', 'arme'], kg: 80, maxe: {} });
            const name = `${ziel}/${tage}/${minuten}/${geraet}/${erfahrung}`;
            assert.equal(p.tage.length, tage, name);
            assert.doesNotMatch(JSON.stringify(p), /NaN|undefined/, name);
            for (const t of p.tage) {
              assert.ok(t.uebungen.length >= 2, `${name}: ${t.name} hat ${t.uebungen.length} Übungen`);
              assert.equal(new Set(t.uebungen.map((u) => u.uebungId)).size, t.uebungen.length, `${name}: doppelte Übung`);
              for (const u of t.uebungen) {
                const ue = db.uebungNachId(u.uebungId);
                assert.ok(ue, `${name}: ${u.uebungId} fehlt`);
                if (erlaubt[geraet]) assert.ok(erlaubt[geraet].includes(ue.geraet), `${name}: ${ue.name} (${ue.geraet})`);
              }
            }
          }
        }
      }
    }
  }
});

test('Zeit begrenzt die Sätze, Anfänger bekommen weniger', () => {
  const basis = { ziel: 'muskel', tage: 4, geraet: 'studio', fokus: [], kg: 80, maxe: {} };
  const kurz = C.erstellePlan({ ...basis, erfahrung: 'fortgeschritten', minuten: 45 });
  const lang = C.erstellePlan({ ...basis, erfahrung: 'fortgeschritten', minuten: 90 });
  const saetze = (p) => p.tage.reduce((s, t) => s + t.uebungen.reduce((x, u) => x + u.saetze, 0), 0);
  assert.ok(saetze(kurz) < saetze(lang));
  for (const t of kurz.tage) assert.ok(t.uebungen.reduce((x, u) => x + u.saetze, 0) <= 12 || t.uebungen.length <= 3);
  const neu = C.erstellePlan({ ...basis, erfahrung: 'anfaenger', minuten: 90 });
  assert.ok(saetze(neu) < saetze(lang));
});

test('Fett verlieren und Ausdauer bekommen Kondition', () => {
  for (const ziel of ['fett', 'ausdauer']) {
    const p = C.erstellePlan({ ziel, erfahrung: 'fortgeschritten', tage: 3, minuten: 75, geraet: 'studio', fokus: [], kg: 80, maxe: {} });
    assert.ok(p.tage.every((t) => t.uebungen.some((u) => u.rolle === 'kondition')), ziel);
  }
});

test('Passende Übungen nach Ziel und Geräten', () => {
  const g = C.passendeUebungen({ ziel: 'powerlifting', fokus: ['schultern'], geraet: 'studio' });
  assert.equal(g[0].titel, 'Schultern');
  assert.ok(g.some((x) => x.titel === 'Fürs Bankdrücken' && x.ids.includes('ek0049')));
  const k = C.passendeUebungen({ ziel: 'muskel', fokus: [], geraet: 'koerper' });
  assert.ok(k.every((x) => x.ids.every((id) => ['Körpergewicht', 'Band', 'Stange'].includes(db.uebungNachId(id).geraet))));
});
