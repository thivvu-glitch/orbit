// Tests für die Rechenlogik (ohne Browser). Ausführen: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

const JETZT = new Date(2026, 11, 23); // Mittwoch, 23.12.2026
const bank = { id: 'ek0042', met: 5, schritt: 2.5 };
const satz = (datum, satzNr, gewicht, wdh, zielWdh = 8) => ({ datum, uebungId: 'ek0042', satz: satzNr, gewicht, wdh, zielWdh });

test('leseZahl versteht Komma und Punkt', () => {
  assert.equal(L.leseZahl('82,5'), 82.5);
  assert.equal(L.leseZahl('82.5'), 82.5);
  assert.equal(L.leseZahl(''), 0);
  assert.equal(L.leseZahl('abc'), 0);
});

test('Kalorien pro Übung: MET × kg × Zeit (2,5 Minuten pro Satz)', () => {
  assert.equal(L.kcalUebung({ met: 5 }, 3, 83), Math.round(5 * 83 * (7.5 / 60)));
  assert.equal(L.kcalUebung({ met: 3.5 }, 1, 80), Math.round(3.5 * 80 * (2.5 / 60)));
  assert.equal(L.kcalUebung(null, 3, 83), 0);
  assert.equal(L.minutenFuer(12), 30);
});

test('Vorschlag: alle Wiederholungen geschafft → +2,5 kg', () => {
  const t = [satz('2026-12-16', 1, 80, 8), satz('2026-12-16', 2, 80, 8), satz('2026-12-16', 3, 80, 8)];
  const v = L.gewichtVorschlag(bank, t, 8);
  assert.equal(v.gewicht, 82.5);
  assert.match(v.text, /\+2[.,]5 kg/);
  assert.equal(v.letzte.saetze, 3);
});

test('Vorschlag: nicht alle geschafft → gleiches Gewicht', () => {
  const t = [satz('2026-12-16', 1, 80, 8), satz('2026-12-16', 2, 80, 6)];
  assert.equal(L.gewichtVorschlag(bank, t, 8).gewicht, 80);
});

test('Vorschlag: zählt nur das letzte Training', () => {
  const t = [satz('2026-12-09', 1, 75, 4), satz('2026-12-16', 1, 77.5, 8), satz('2026-12-16', 2, 77.5, 8)];
  assert.equal(L.gewichtVorschlag(bank, t, 8).gewicht, 80);
});

test('Vorschlag: erstes Mal ohne Gewicht, Körpergewicht ohne Schritt', () => {
  assert.equal(L.gewichtVorschlag(bank, [], 8).gewicht, null);
  const klimmzug = { id: 'ek0087', met: 3.5, schritt: 0 };
  const t = [{ datum: '2026-12-16', uebungId: 'ek0087', satz: 1, gewicht: 0, wdh: 8, zielWdh: 8 }];
  const v = L.gewichtVorschlag(klimmzug, t, 8);
  assert.equal(v.gewicht, null);
  assert.match(v.text, /Wiederholung mehr/);
});

test('Aktuelles Gewicht: schwerster Satz im letzten Training, Bestwert, Unterschied', () => {
  const t = [satz('2026-12-02', 1, 85, 3), satz('2026-12-09', 1, 80, 8), satz('2026-12-16', 1, 82.5, 8), satz('2026-12-16', 2, 80, 8)];
  const a = L.aktuellesGewicht('ek0042', t);
  assert.equal(a.kg, 82.5);
  assert.equal(a.best, 85);
  assert.equal(a.diff, 2.5);
  assert.equal(a.anzahl, 3);
  assert.equal(L.aktuellesGewicht('ek0122', t), null);
  assert.deepEqual(L.gewichtSerie('ek0042', t).map((x) => x.kg), [85, 80, 82.5]);
});

test('Woche: Trainings, Sätze und kcal ab Montag', () => {
  const einheiten = [{ datum: '2026-12-21', kcal: 300, minuten: 50 }, { datum: '2026-12-23', kcal: 250, minuten: 40 }, { datum: '2026-12-20', kcal: 999 }];
  const training = [satz('2026-12-21', 1, 80, 8), satz('2026-12-19', 1, 80, 8)];
  assert.deepEqual(L.wochenStatistik(einheiten, training, JETZT), { trainings: 2, minuten: 90, kcal: 550, saetze: 1 });
});

test('Als Nächstes: nie trainiert zuerst, sonst am längsten her', () => {
  const plaene = [{ id: 'a', pos: 1 }, { id: 'b', pos: 2 }, { id: 'c', pos: 3 }];
  assert.equal(L.naechsterPlan(plaene, [{ planId: 'a', datum: '2026-12-20' }, { planId: 'b', datum: '2026-12-18' }]), 'c');
  assert.equal(L.naechsterPlan(plaene, [{ planId: 'a', datum: '2026-12-20' }, { planId: 'b', datum: '2026-12-18' }, { planId: 'c', datum: '2026-12-22' }]), 'b');
  assert.equal(L.naechsterPlan([], []), null);
});

test('Zuletzt-Text', () => {
  assert.equal(L.zuletztText('', JETZT), 'noch nie trainiert');
  assert.equal(L.zuletztText('2026-12-23', JETZT), 'heute');
  assert.equal(L.zuletztText('2026-12-22', JETZT), 'gestern');
  assert.equal(L.zuletztText('2026-12-17', JETZT), 'vor 6 Tagen');
});
