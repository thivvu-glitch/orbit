// Prüft die Übungsliste data/uebungen.json und die Zeichnungen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const speicher = new Map();
globalThis.localStorage = { getItem: (k) => speicher.get(k) ?? null, setItem: (k, v) => speicher.set(k, String(v)), removeItem: (k) => speicher.delete(k) };

const daten = JSON.parse(readFileSync(new URL('../data/uebungen.json', import.meta.url)));
const { uebungenSetzen, alleUebungen, uebungNachId, suche, BIG3, ALTE_IDS } = await import('../js/uebungsdb.js');
const { GRUPPEN } = await import('../js/seed.js');
uebungenSetzen(daten);

test('269 gezeichnete Übungen, Ids und Namen eindeutig', () => {
  assert.equal(daten.length, 269);
  assert.equal(new Set(daten.map((u) => u.id)).size, daten.length);
  assert.equal(new Set(daten.map((u) => u.name)).size, daten.length);
});

test('Jede Übung hat Gruppe, Gerät, MET und mindestens eine Zeichnung, die es gibt', () => {
  for (const u of daten) {
    assert.ok(GRUPPEN.includes(u.gruppe), `${u.id} Gruppe ${u.gruppe}`);
    assert.ok(u.geraet, `${u.id} Gerät`);
    assert.ok(u.met > 0, `${u.id} MET`);
    assert.ok(u.bilder.length >= 1, `${u.id} Bild`);
    for (const b of u.bilder) assert.ok(existsSync(new URL(`../${b}`, import.meta.url)), `${b} fehlt`);
  }
});

test('Zeichnungen sind olivgrün und ohne weissen Hintergrund', () => {
  for (const u of daten.slice(0, 40)) {
    const svg = readFileSync(new URL(`../${u.bilder[0]}`, import.meta.url), 'utf8');
    assert.match(svg, /#A4C06D/);
    assert.doesNotMatch(svg, /fill="#fff/i);
  }
});

test('Hauptübungen und alte Ids zeigen auf vorhandene Übungen', () => {
  for (const b of BIG3) assert.ok(uebungNachId(b.id), b.id);
  for (const [alt, neu] of Object.entries(ALTE_IDS)) assert.ok(uebungNachId(neu), `${alt} → ${neu}`);
  assert.equal(uebungNachId('ek0042').name, 'Bankdrücken (Langhantel)');
});

test('Suche: deutsch, englisch, Muskel und Gruppe', () => {
  const alle = alleUebungen();
  assert.ok(suche(alle, 'kniebeuge').some((u) => u.id === 'ek0122'));
  assert.ok(suche(alle, 'bench press').some((u) => u.id === 'ek0042'));
  assert.ok(suche(alle, 'bizeps').length > 20);
  assert.ok(suche(alle, '', 'Brust').every((u) => u.gruppe === 'Brust'));
  assert.equal(suche(alle, 'zzzz').length, 0);
});
