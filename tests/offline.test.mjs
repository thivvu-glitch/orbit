// Warteschlange: ohne Netz gehen Änderungen nicht verloren, sondern später in der richtigen Reihenfolge ans Sheet.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const speicher = new Map([['alltag.einstellungen', JSON.stringify({ url: 'https://script.example/exec', token: 'x' })]]);
globalThis.localStorage = { getItem: (k) => (speicher.has(k) ? speicher.get(k) : null), setItem: (k, v) => speicher.set(k, String(v)), removeItem: (k) => speicher.delete(k) };

let netz = false;
const gesendet = [];
globalThis.fetch = async (_url, opt) => {
  if (!netz) throw new TypeError('Failed to fetch');
  const body = JSON.parse(opt.body);
  gesendet.push(body);
  const rows = body.action === 'list' ? [] : undefined;
  return { ok: true, json: async () => ({ ok: true, rows }) };
};

const store = await import('../js/store.js');

test('Ohne Netz: Speichern klappt lokal, die Änderung wartet', async () => {
  await store.init(); // kein Netz: lokale Kopie
  await store.speichern('plaene', { id: 'p1', name: 'Kraft', pos: 1 });
  await store.speichern('plan', { id: 'z1', planId: 'p1', pos: 1, uebungId: 'ek0042', saetze: 3, wdh: 5 });
  await store.entfernen('plan', 'z1');
  assert.equal(store.wartend(), 3);
  assert.equal(store.alle('plaene').length, 1);
  assert.equal(gesendet.length, 0);
  assert.equal(JSON.parse(speicher.get('alltag.warteschlange')).length, 3, 'Warteschlange überlebt einen Neustart');
});

test('Mit Netz: alles wird in der richtigen Reihenfolge nachgesendet', async () => {
  netz = true;
  assert.equal(await store.nachsenden(), true);
  assert.equal(store.wartend(), 0);
  assert.deepEqual(gesendet.map((g) => `${g.action}:${g.collection}`), ['upsert:plaene', 'upsert:plan', 'delete:plan']);
});

test('Fehler vom Sheet (z. B. falsches Token) werden gemeldet, nicht still gemerkt', async () => {
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ ok: false, error: 'Token falsch' }) });
  await assert.rejects(() => store.speichern('plaene', { id: 'p2', name: 'Beine', pos: 2 }), /Token falsch/);
  assert.equal(store.wartend(), 0);
});
