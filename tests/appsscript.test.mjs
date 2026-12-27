// Google-Skript (apps-script/Code.gs) mit einer nachgebauten Tabelle prüfen: upsert, list, delete, health.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

class Blatt {
  constructor() { this.zeilen = []; }
  getDataRange() { return { getValues: () => (this.zeilen.length ? this.zeilen.map((z) => [...z]) : [['']]) }; }
  getRange(r, c, nr, nc) {
    return {
      setValues: (werte) => {
        for (let i = 0; i < nr; i++) {
          while (this.zeilen.length < r + i) this.zeilen.push([]);
          for (let j = 0; j < nc; j++) this.zeilen[r - 1 + i][c - 1 + j] = werte[i][j];
        }
      },
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => (this.zeilen[r - 1 + i] || [])[c - 1 + j] ?? '')),
    };
  }
  appendRow(z) { this.zeilen.push([...z]); }
  getLastRow() { return this.zeilen.length; }
  deleteRow(i) { this.zeilen.splice(i - 1, 1); }
}
const blaetter = new Map();
const ss = {
  getSheetByName: (n) => blaetter.get(n) || null,
  insertSheet: (n) => { const b = new Blatt(); blaetter.set(n, b); return b; },
  getSpreadsheetTimeZone: () => 'Europe/Zurich',
  getName: () => 'Orbit',
};
const umgebung = {
  SpreadsheetApp: { getActiveSpreadsheet: () => ss },
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => 'geheim' }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  ContentService: { createTextOutput: (t) => ({ setMimeType: () => t }), MimeType: { JSON: 'json' } },
  Utilities: { formatDate: (d) => d.toISOString().slice(0, 10) },
};
const code = readFileSync(new URL('../apps-script/Code.gs', import.meta.url), 'utf8');
const gs = new Function(...Object.keys(umgebung), `${code}\nreturn { verarbeiten_, doPost };`)(...Object.values(umgebung));

test('Token wird geprüft', () => {
  assert.equal(gs.verarbeiten_({ token: 'falsch', action: 'ping' }).ok, false);
  assert.equal(gs.verarbeiten_({ token: 'geheim', action: 'ping' }).name, 'Orbit');
});

test('Upsert, List, Delete', () => {
  gs.verarbeiten_({ token: 'geheim', action: 'upsert', collection: 'essen', items: [{ id: 'm1', datum: '2026-12-27', kcal: 400 }] });
  gs.verarbeiten_({ token: 'geheim', action: 'upsert', collection: 'essen', items: [{ id: 'm1', datum: '2026-12-27', kcal: 450, eiweiss: 20 }] });
  let r = gs.verarbeiten_({ token: 'geheim', action: 'list', collection: 'essen' });
  assert.deepEqual(r.rows, [{ id: 'm1', datum: '2026-12-27', kcal: 450, eiweiss: 20 }]);
  gs.verarbeiten_({ token: 'geheim', action: 'delete', collection: 'essen', id: 'm1' });
  r = gs.verarbeiten_({ token: 'geheim', action: 'list', collection: 'essen' });
  assert.deepEqual(r.rows, []);
});

test('Health vom Kurzbefehl: Verbrauch pro Tag, Gewicht ersetzt den Eintrag des Tages', () => {
  gs.verarbeiten_({ token: 'geheim', action: 'upsert', collection: 'gewicht', items: [{ id: 'app-1', datum: '2026-12-27', kg: 83 }] });
  let r = gs.verarbeiten_({ token: 'geheim', action: 'health', datum: '2026-12-27', aktiv: '812,4', ruhe: 1810, schritte: "9'512", kg: '82.6' });
  assert.deepEqual(r, { ok: true, gespeichert: ['aktivitaet', 'gewicht'] });
  // Zweiter Lauf am selben Tag überschreibt
  gs.verarbeiten_({ token: 'geheim', action: 'health', datum: '2026-12-27', aktiv: 900, ruhe: 1812, schritte: 10000, kg: 82.5 });
  const akt = gs.verarbeiten_({ token: 'geheim', action: 'list', collection: 'aktivitaet' }).rows;
  assert.equal(akt.length, 1);
  assert.deepEqual([akt[0].id, akt[0].aktiv, akt[0].ruhe, akt[0].schritte], ['a-2026-12-27', 900, 1812, 10000]);
  const gew = gs.verarbeiten_({ token: 'geheim', action: 'list', collection: 'gewicht' }).rows;
  assert.equal(gew.length, 1);
  assert.deepEqual([gew[0].id, gew[0].kg, gew[0].quelle], ['app-1', 82.5, 'health']);
  // Ohne Datum: heute; ohne Werte: nichts gespeichert
  r = gs.verarbeiten_({ token: 'geheim', action: 'health', aktiv: 0, ruhe: 0, schritte: 0, kg: 0 });
  assert.deepEqual(r.gespeichert, []);
});
