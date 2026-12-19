// Tests für die Rechenlogik und die Datenschicht (ohne Browser).
// Ausführen: npm test   (Node 20+, keine Abhängigkeiten)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';
import { seedState, UEBUNGEN } from '../js/seed.js';

// Donnerstag, 17. Dezember 2026 (lokale Zeit)
const JETZT = new Date(2026, 11, 17);

test('Haushalt: Wochenaufgabe gilt ab Montag als erledigt', () => {
  assert.equal(L.istErledigt({ letzte: '2026-12-14' }, 'woche', JETZT), true, 'Montag');
  assert.equal(L.istErledigt({ letzte: '2026-12-13' }, 'woche', JETZT), false, 'Sonntag davor');
  assert.equal(L.istErledigt({ letzte: '' }, 'woche', JETZT), false, 'nie gemacht');
});

test('Haushalt: Monatsaufgabe gilt im laufenden Kalendermonat', () => {
  assert.equal(L.istErledigt({ letzte: '2026-12-02' }, 'monat', JETZT), true);
  assert.equal(L.istErledigt({ letzte: '2026-11-30' }, 'monat', JETZT), false);
});

test('Vorschlag: ohne Daten kein Gewicht', () => {
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, []);
  assert.equal(v.gewicht, null);
});

test('Vorschlag: alle Sätze geschafft, RPE ≤ 8 → Schritt addieren', () => {
  const training = [
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 7 },
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 8 },
  ];
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, training);
  assert.equal(v.gewicht, 102.5);
  assert.equal(v.delta, 2.5);
});

test('Vorschlag: nicht alle Wiederholungen → Gewicht halten', () => {
  const training = [
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 7 },
    { uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 4, zielWdh: 5, rpe: 8 },
  ];
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, training);
  assert.equal(v.gewicht, 100);
  assert.equal(v.delta, 0);
});

test('Vorschlag: sehr schwer (RPE ≥ 9.5) → kein Anstieg', () => {
  const training = [{ uebungId: 'k', datum: '2026-12-10', gewicht: 100, wdh: 5, zielWdh: 5, rpe: 9.5 }];
  const v = L.vorschlag({ id: 'k', schritt: 2.5 }, training);
  assert.equal(v.gewicht, 100);
  assert.match(v.text, /Sehr schwer/);
});

test('kcal: MET × kg × Stunden, gerundet', () => {
  assert.equal(L.kcal(5, 80, 60), 400);
  assert.equal(L.kcal(9.8, 70, 30), 343);
  assert.equal(L.kcal(5, 80, 0), 0);
});

test('serie: bester Epley-Wert pro Tag, nur die letzten 8 Tage', () => {
  const t = [
    { uebungId: 'k', datum: '2026-12-01', gewicht: 100, wdh: 5 }, // 116.67
    { uebungId: 'k', datum: '2026-12-01', gewicht: 80, wdh: 10 }, // 106.67
    { uebungId: 'x', datum: '2026-12-01', gewicht: 300, wdh: 1 }, // andere Übung
  ];
  assert.deepEqual(L.serie('k', t), [{ datum: '2026-12-01', e1rm: 117 }]);

  const viele = Array.from({ length: 10 }, (_, i) => ({
    uebungId: 'k', datum: `2026-12-${String(i + 1).padStart(2, '0')}`, gewicht: 50, wdh: 5,
  }));
  const serie = L.serie('k', viele);
  assert.equal(serie.length, 8);
  assert.equal(serie[0].datum, '2026-12-03');
});

test('naechsteTag: rotiert durch A, B, C, D', () => {
  const plan = [{ tag: 'A' }, { tag: 'B' }, { tag: 'C' }, { tag: 'D' }];
  assert.equal(L.naechsteTag(plan, []), 'A');
  assert.equal(L.naechsteTag(plan, [{ datum: '2026-12-14', tag: 'A' }]), 'B');
  assert.equal(L.naechsteTag(plan, [{ datum: '2026-12-14', tag: 'D' }]), 'A');
  assert.equal(L.naechsteTag([], []), null);
});

test('baueBlock: feste Übungen bleiben, Rotation nimmt die am längsten nicht trainierte', () => {
  const seed = seedState();
  // Beinpresse nie trainiert → wird zuerst gewählt, danach hip-thrust (ältestes Datum)
  const training = [
    { uebungId: 'rum-kreuzheben', datum: '2026-12-01' },
    { uebungId: 'split-kniebeuge', datum: '2026-12-10' },
    { uebungId: 'hip-thrust', datum: '2026-11-01' },
  ];
  const plan = L.baueBlock({
    vorlage: [
      {
        tag: 'A', name: 'Test',
        slots: [
          { uebung: 'kniebeuge', saetze: 3, wdh: 5 },
          { gruppe: 'Beine', rotiert: true, saetze: 3, wdh: 10 },
        ],
      },
    ],
    pool: UEBUNGEN,
    training,
    blockNr: 2,
    start: new Date(2027, 3, 1),
  });
  assert.equal(plan[0].uebungId, 'kniebeuge');
  assert.equal(plan[1].uebungId, 'beinpresse');
  assert.equal(plan[1].id, 'b2-A-2');

  // Im Startplan dürfen keine Übungen doppelt vorkommen
  const ids = seed.plan.map((p) => p.uebungId);
  assert.equal(new Set(ids).size, ids.length);
});

test('blockEnde: drei Monate nach Blockstart', () => {
  const plan = [{ block: 1, start: '2027-01-01' }];
  const ende = L.blockEnde(plan, 1);
  assert.equal(L.iso(ende), '2027-04-01');
  assert.equal(L.aktuellerBlock(plan), 1);
});

test('ics: Termine mit Uhrzeit, Aufgaben als Ganztag, Sonderzeichen escaped', () => {
  const text = L.ics(
    [{ id: 't1', datum: '2026-12-20', zeit: '18:30', dauer: 60, titel: 'Training, Kurs; Halle' }],
    [{ id: 'a1', titel: 'Ausmisten', faellig: '2026-12-31' }, { id: 'a2', titel: 'ohne Datum' }],
  );
  assert.ok(text.startsWith('BEGIN:VCALENDAR'));
  assert.ok(text.endsWith('END:VCALENDAR'));
  assert.ok(text.includes('DTSTART:20261220T183000'));
  assert.ok(text.includes('DURATION:PT60M'));
  assert.ok(text.includes('SUMMARY:Training\\, Kurs\\; Halle'));
  assert.ok(text.includes('DTSTART;VALUE=DATE:20261231'));
  assert.ok(text.includes('DTEND;VALUE=DATE:20270101'));
  assert.ok(!text.includes('ohne Datum'), 'Aufgabe ohne Fälligkeit fehlt im Kalender');
  assert.equal(text.split('BEGIN:VEVENT').length - 1, 2);
});

// ---------- Datenschicht: lokal und mit (simuliertem) Apps-Script-Backend ----------

const speicher = new Map();
globalThis.localStorage = {
  getItem: (k) => (speicher.has(k) ? speicher.get(k) : null),
  setItem: (k, v) => speicher.set(k, String(v)),
  removeItem: (k) => speicher.delete(k),
};
const store = await import('../js/store.js');

test('store: lokal starten, speichern, löschen', async () => {
  await store.init();
  assert.equal(store.alle('uebungen').length, UEBUNGEN.length);

  const gespeichert = await store.speichern('einkauf', { titel: 'Milch', erledigt: false });
  assert.ok(gespeichert.id, 'bekommt eine id');
  assert.ok(gespeichert.aktualisiert, 'bekommt einen Zeitstempel');
  assert.equal(store.alle('einkauf').length, 1);

  await store.entfernen('einkauf', gespeichert.id);
  assert.equal(store.alle('einkauf').length, 0);
});

test('store: mit Sheets-URL wird Liste geholt und Anfrage im richtigen Format gesendet', async () => {
  const gesendet = [];
  globalThis.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    gesendet.push({ url, opts, body });
    if (body.action === 'list') return { json: async () => ({ ok: true, rows: [] }) };
    return { json: async () => ({ ok: true }) };
  };
  store.setEinstellungen({ url: 'https://example.test/exec', token: 'GEHEIM' });
  await store.init();

  assert.equal(gesendet[0].body.action, 'list');
  assert.equal(gesendet[0].body.token, 'GEHEIM');
  assert.equal(gesendet[0].body.collection, 'uebungen');
  assert.equal(gesendet[0].opts.headers['Content-Type'], 'text/plain;charset=utf-8', 'kein CORS-Preflight');
  // Leere Tabellen werden mit Startdaten gefüllt
  assert.ok(gesendet.some((g) => g.body.action === 'upsert' && g.body.collection === 'uebungen'));
  assert.equal(store.alle('uebungen').length, UEBUNGEN.length);
});
