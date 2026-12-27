// Durchlauf durch alle Ansichten ohne Browser: Plan bauen, Übung hinzufügen, Training, Speichern, Statistik.
// Die Views geben HTML-Text zurück; geprüft wird auf Laufzeitfehler, "undefined"/"NaN" und die gespeicherten Daten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const speicher = new Map();
globalThis.localStorage = { getItem: (k) => (speicher.has(k) ? speicher.get(k) : null), setItem: (k, v) => speicher.set(k, String(v)), removeItem: (k) => speicher.delete(k) };
globalThis.location = { hash: '' };
globalThis.confirm = () => true;
globalThis.document = { getElementById: () => ({ classList: { add() {}, remove() {} }, dataset: {}, textContent: '' }) };
class FakeFormData {
  constructor(form) { this.werte = form.werte; }
  get(k) { return this.werte[k] ?? null; }
  getAll(k) { const v = this.werte[k]; return v === undefined ? [] : [].concat(v); }
  entries() { return Object.entries(this.werte)[Symbol.iterator](); }
}
globalThis.FormData = FakeFormData;

const daten = JSON.parse(readFileSync(new URL('../data/uebungen.json', import.meta.url)));
const db = await import('../js/uebungsdb.js');
db.uebungenSetzen(daten);
const store = await import('../js/store.js');
const plan = await import('../js/plan.js');
const fitness = await import('../js/views/fitness.js');
const planView = await import('../js/views/plan.js');
const training = await import('../js/views/training.js');
const pool = await import('../js/views/pool.js');
const fortschritt = await import('../js/views/fortschritt.js');
const essen = await import('../js/views/essen.js');
const einstellungen = await import('../js/views/einstellungen.js');
const home = await import('../js/views/home.js');
const coach = await import('../js/views/coach.js');
const MODULE = [home, coach, fitness, planView, training, pool, fortschritt, essen, einstellungen];

await store.init();

function sauber(html, name) {
  assert.equal(typeof html, 'string', name);
  assert.ok(!/undefined|NaN|\[object Object\]/.test(html), `${name} enthält undefined/NaN: ${html.match(/.{40}(undefined|NaN|\[object Object\]).{40}/)?.[0]}`);
}

test('Leerer Start: alle Ansichten rendern', () => {
  sauber(home.viewHome(), 'home');
  assert.match(home.viewHome(), /ANGABEN EINTRAGEN/);
  sauber(fitness.viewTraining(), 'training');
  sauber(pool.viewUebungen(), 'uebungen');
  sauber(pool.viewUebung('ek0042'), 'uebung');
  sauber(pool.viewUebung('gibtsnicht'), 'uebung fehlt');
  sauber(fortschritt.viewVerlauf(), 'verlauf');
  sauber(training.viewEinheit(), 'einheit leer');
  sauber(planView.viewPlan('gibtsnicht'), 'plan fehlt');
  sauber(essen.viewEssen(), 'essen');
  sauber(einstellungen.viewEinstellungen(), 'einstellungen');
  assert.match(fitness.viewTraining(), /PLAN MIT GRUNDÜBUNGEN/);
});

test('Plan mit Grundübungen anlegen und bearbeiten', async () => {
  await fitness.aktionen['plan-starter']();
  const [p] = plan.plaene();
  assert.equal(p.name, 'Grundübungen');
  assert.deepEqual(plan.zeilenVon(p.id).map((z) => z.uebungId), ['ek0042', 'ek0122', 'ek0099']);
  assert.equal(location.hash, `#/plan/${p.id}`);
  sauber(planView.viewPlan(p.id), 'plan');

  const [erste, zweite] = plan.zeilenVon(p.id);
  await planView.aktionen['zeile-aendern']({ dataset: { id: erste.id, feld: 'saetze', delta: '1' } });
  await planView.aktionen['zeile-runter']({ dataset: { id: erste.id } });
  const neu = plan.zeilenVon(p.id);
  assert.equal(neu[0].id, zweite.id);
  assert.equal(neu[1].saetze, 4);
  await planView.aktionen['plan-name']({ dataset: { id: p.id }, value: 'Kraft' });
  assert.equal(plan.planVon(p.id).name, 'Kraft');
  await planView.aktionen['zeile-offen']({ dataset: { id: erste.id } });
  sauber(planView.viewPlan(p.id), 'plan offen');
  assert.match(planView.viewPlan(p.id), /SÄTZE/);
});

test('Übung aus dem Pool hinzufügen: im Plan-Kontext und über die Detailseite', async () => {
  const [p] = plan.plaene();
  const html = pool.viewUebungen(p.id);
  sauber(html, 'pool kontext');
  assert.match(html, /HINZUFÜGEN ZU/);
  await pool.aktionen['pool-plus']({ dataset: { id: 'ek0025' } });
  assert.ok(plan.zeilenVon(p.id).some((z) => z.uebungId === 'ek0025'));
  assert.match(pool.viewUebungen(p.id), /IM PLAN/);

  sauber(pool.viewUebung('ek0087'), 'detail');
  await pool.formulare['uebung-hinzu']({ werte: { uebungId: 'ek0087', planId: 'neu', saetze: '4', wdh: '6' } });
  const neuerPlan = plan.plaene().find((x) => x.id !== p.id);
  assert.ok(neuerPlan, 'neuer Plan angelegt');
  assert.deepEqual(plan.zeilenVon(neuerPlan.id).map((z) => [z.uebungId, z.saetze, z.wdh]), [['ek0087', 4, 6]]);
});

test('Suche und Filter im Pool', async () => {
  await pool.aktionen['pool-suche']({ value: 'kreuzheben' });
  assert.match(pool.viewUebungen(), /Kreuzheben \(Langhantel\)/);
  await pool.aktionen['pool-gruppe']({ dataset: { wert: 'Bauch' } });
  assert.match(pool.viewUebungen(), /Keine Übung gefunden/);
  await pool.aktionen['pool-suche']({ value: '' });
  await pool.aktionen['pool-gruppe']({ dataset: { wert: '' } });
  assert.match(pool.viewUebungen(), /NOCH \d+ ZEIGEN/);
});

test('Eigene Übung erfassen, im Pool finden und löschen', async () => {
  await pool.formulare['uebung-eigen']({ werte: { name: 'Hip Thrust Maschine', gruppe: 'Beine', geraet: 'Maschine', art: 'Grundübung' }, reset() {} });
  const u = db.alleUebungen().find((x) => x.name === 'Hip Thrust Maschine');
  assert.ok(u && u.eigen && u.met === 5 && u.schritt === 5);
  sauber(pool.viewUebung(u.id), 'eigene detail');
  await pool.aktionen['pool-gruppe']({ dataset: { wert: 'Eigene' } });
  assert.match(pool.viewUebungen(), /Hip Thrust Maschine/);
  await pool.aktionen['pool-gruppe']({ dataset: { wert: '' } });
  await pool.aktionen['uebung-eigen-weg']({ dataset: { id: u.id } });
  assert.ok(!db.alleUebungen().some((x) => x.id === u.id));
});

test('Training: starten, Sätze abhaken, speichern, beim nächsten Mal +2,5 kg', async () => {
  const p = plan.plaene().find((x) => x.name === 'Kraft');
  training.starte(p.id);
  assert.equal(location.hash, '#/einheit');
  let s = training.ladeSitzung();
  assert.equal(s.zeilen.length, plan.zeilenVon(p.id).length);
  sauber(training.viewEinheit(), 'einheit');

  // Erste Übung (Kniebeuge, 3 × 5): Gewicht eintragen, alle Sätze abhaken
  await training.aktionen['satz-kg']({ dataset: { i: '0' }, value: '100' });
  for (const i of ['0', '1', '2']) await training.aktionen['satz-ok']({ dataset: { i } });
  s = training.ladeSitzung();
  assert.deepEqual(s.zeilen[0].saetze.map((x) => [x.kg, x.done]), [[100, true], [100, true], [100, true]]);
  assert.ok(training.kcalBisher(s) > 0);
  await training.aktionen['satz-plus']();
  await training.aktionen['satz-minus']();
  await training.aktionen['uebung-weiter']();
  sauber(training.viewEinheit(), 'einheit 2');

  const e = await training.beenden();
  assert.equal(e.saetze, 3);
  assert.ok(e.kcal > 0);
  assert.equal(training.ladeSitzung(), null);
  const saetze = store.alle('training').filter((t) => t.einheitId === e.id);
  assert.equal(saetze.length, 3);
  assert.ok(saetze.every((t) => t.uebungId === 'ek0122' && t.gewicht === 100 && t.wdh === 5 && t.zielWdh === 5));

  // Statistik (Home) und Vorschlag
  sauber(fitness.viewTraining(), 'training mit daten');
  const html = home.viewHome();
  sauber(html, 'home mit daten');
  assert.match(html, /100<span class="einheit"> kg/);
  sauber(fortschritt.viewVerlauf('ek0122'), 'verlauf kniebeuge');
  training.starte(p.id);
  const neu = training.ladeSitzung();
  assert.equal(neu.zeilen.find((z) => z.uebungId === 'ek0122').vorschlag, 102.5);
  await training.aktionen['training-abbrechen']();
  assert.equal(training.ladeSitzung(), null);
});

test('Plan löschen lässt die Trainings stehen', async () => {
  const p = plan.plaene().find((x) => x.name === 'Kraft');
  const vorher = store.alle('training').length;
  await planView.aktionen['plan-loeschen']({ dataset: { id: p.id } });
  assert.equal(plan.planVon(p.id), null);
  assert.equal(store.alle('plan').filter((z) => z.planId === p.id).length, 0);
  assert.equal(store.alle('training').length, vorher);
});

test('Aufräumen: alter Coach-Plan weg, alte Übungs-Ids umgestellt', async () => {
  await store.speichernViele('plan', [{ id: 'alt1', block: 1, tag: 'A', uebungId: 'db-barbell-squat', saetze: 3, wdh: 5 }]);
  await store.speichernViele('uebungen', [{ id: 'db-barbell-squat', dbId: 'Barbell_Squat', bild: 'x' }]);
  await store.speichernViele('training', [{ id: 'altT', datum: '2026-12-01', uebungId: 'db-barbell-squat', satz: 1, gewicht: 90, wdh: 5, zielWdh: 5 }]);
  await plan.aufraeumen();
  assert.ok(!store.alle('plan').some((z) => z.id === 'alt1'));
  assert.ok(!store.alle('uebungen').some((u) => u.dbId));
  assert.equal(store.alle('training').find((t) => t.id === 'altT').uebungId, 'ek0122');
});

test('Jede Aktion im HTML hat einen Handler, keine doppelten Namen', () => {
  const aktionen = Object.assign({}, ...MODULE.map((m) => m.aktionen));
  const formulare = Object.assign({}, ...MODULE.map((m) => m.formulare));
  const p = plan.plaene()[0];
  const seiten = [home.viewHome(), fitness.viewTraining(), pool.viewUebungen(), pool.viewUebungen(p.id), pool.viewUebung('ek0042'), fortschritt.viewVerlauf(), essen.viewEssen(), einstellungen.viewEinstellungen(), planView.viewPlan(p.id)];
  training.starte(p.id);
  seiten.push(training.viewEinheit());
  const html = seiten.join('\n');
  for (const [, name] of html.matchAll(/data-(?:action|change|input)="([^"]+)"/g)) assert.ok(aktionen[name], `Aktion fehlt: ${name}`);
  for (const [, name] of html.matchAll(/data-form="([^"]+)"/g)) assert.ok(formulare[name], `Formular fehlt: ${name}`);
  const namen = MODULE.flatMap((m) => Object.keys(m.aktionen));
  assert.deepEqual(namen.filter((n, i) => namen.indexOf(n) !== i), []);
});

test('Pause: startet nach einem Satz, lässt sich ändern und beenden', async () => {
  const p = plan.plaene()[0];
  training.starte(p.id);
  await training.aktionen['satz-ok']({ dataset: { i: '0' } });
  let s = training.ladeSitzung();
  assert.ok(s.pause && s.pause.bis > Date.now(), 'Pause läuft');
  const bis = s.pause.bis;
  await training.aktionen['pause-aendern']({ dataset: { delta: '30' } });
  assert.equal(training.ladeSitzung().pause.bis, bis + 30000);
  sauber(training.viewEinheit(), 'einheit mit pause');
  assert.match(training.viewEinheit(), /data-uhr="pause"/);
  await training.aktionen['pause-weg']();
  assert.equal(training.ladeSitzung().pause, null);
  await training.aktionen['satz-ok']({ dataset: { i: '0' } });
  assert.equal(training.ladeSitzung().pause, null, 'Satz wieder öffnen startet keine Pause');
  await training.aktionen['training-abbrechen']();
});

test('Design: Farbschema, eigene Farbe, Hintergrund, Schrift', async () => {
  const farbe = await import('../js/farbe.js');
  await einstellungen.aktionen['schema-waehlen']({ dataset: { wert: 'oliv-gold' } });
  let d = farbe.designVon(store.getEinstellungen());
  assert.deepEqual([d.akzent, d.linien, d.grund], ['#D8B25A', '#A4C06D', 'getoent']);
  assert.match(einstellungen.viewEinstellungen(), /class="schema an"[^>]*data-wert="oliv-gold"/);
  await einstellungen.aktionen['farbe-eigen']({ dataset: { feld: 'akzent' }, value: '#3fae49' });
  await einstellungen.aktionen['farbe-waehlen']({ dataset: { feld: 'linien', wert: '' } });
  await einstellungen.aktionen['grund-waehlen']({ dataset: { wert: 'schwarz' } });
  await einstellungen.aktionen['schrift-waehlen']({ dataset: { wert: 'sport' } });
  d = farbe.designVon(store.getEinstellungen());
  assert.deepEqual([d.akzent, d.linien, d.grund, d.schrift], ['#3FAE49', '', 'schwarz', 'sport']);
  const v = farbe.variablen(d);
  assert.match(v['--zeichnung-filter'], /^brightness\(0\)/);
  assert.match(v['--anzeige'], /Barlow Condensed/);
  sauber(einstellungen.viewEinstellungen(), 'mehr mit design');
  // Alte Farbstile von früher werden übernommen
  assert.equal(farbe.designVon({ stil: 'gold' }).akzent, '#E0B95B');
  await einstellungen.aktionen['schema-waehlen']({ dataset: { wert: 'oliv' } });
  await einstellungen.aktionen['schrift-waehlen']({ dataset: { wert: 'futur' } });
});

test('Home: Gewicht eintragen, Körperangaben, Bewertung von gestern', async () => {
  const { iso, addTage } = await import('../js/logic.js');
  await home.formulare.gewicht({ werte: { kg: '82,4' } });
  await home.formulare.gewicht({ werte: { kg: '82.6' } });
  const heute = store.alle('gewicht').filter((e) => e.datum === iso());
  assert.equal(heute.length, 1, 'ein Eintrag pro Tag');
  assert.equal(heute[0].kg, 82.6);
  await assert.rejects(home.formulare.gewicht({ werte: { kg: '8' } }));
  await einstellungen.formulare.einstellungen({ werte: { ziel: 'rekomp', cm: '178', alter: '30', geschlecht: 'm', alltag: 'sitzend' } });
  const gestern = iso(addTage(new Date(), -1));
  await store.speichern('essen', { datum: gestern, mahlzeit: 'Linsen-Curry mit Reis', kcal: 1900, eiweiss: 140, quelle: 'hand' });
  const html = home.viewHome();
  sauber(html, 'home mit körperangaben');
  // Grundumsatz 10×82,6 + 6,25×178 − 5×30 + 5 = 1793,5 ≈ 1794 → ×1,25 ≈ 2243; Bilanz 1900 − 2243 = −343 → passt perfekt
  assert.match(html, /PASST PERFEKT/);
  assert.match(html, /−343/);
  assert.match(html, /DEIN ZIEL/);
  sauber(einstellungen.viewEinstellungen('koerper'), 'mehr körper');
  assert.match(einstellungen.viewEinstellungen('koerper'), /id="koerper" data-ziel/);
});

test('Plan: Titelbild mit eigenem Text und Motiv', async () => {
  const p = plan.plaene()[0];
  await planView.aktionen['bild-offen']();
  let html = planView.viewPlan(p.id);
  sauber(html, 'plan mit bild-editor');
  assert.match(html, /data-action="plan-motiv"/);
  await planView.aktionen['plan-bildtext']({ dataset: { id: p.id }, value: 'Push Day' });
  await planView.aktionen['plan-motiv']({ dataset: { id: p.id, wert: '3' } });
  const neu = plan.planVon(p.id);
  assert.deepEqual([neu.bildText, neu.motiv], ['Push Day', 3]);
  await planView.aktionen['plan-motiv-zufall']({ dataset: { id: p.id } });
  assert.notEqual(plan.planVon(p.id).motiv, 3);
  html = fitness.viewTraining();
  assert.match(html, /<b>Push Day<\/b>/);
  await planView.aktionen['bild-offen']();
});

test('Ernährung: Produkt per Nummer suchen, Menge wählen, eintragen', async () => {
  const altFetch = globalThis.fetch;
  globalThis.navigator ??= {};
  globalThis.fetch = async (url) => {
    assert.match(String(url), /7613035833289\.json/);
    return {
      ok: true,
      json: async () => ({ status: 1, product: { product_name_de: 'Proteinriegel', brands: 'Testmarke, Andere', serving_quantity: 45, serving_size: '45 g', image_front_small_url: 'https://images.openfoodfacts.org/riegel_200.jpg', nutriments: { 'energy-kcal_100g': 380, proteins_100g: 30 } } }),
    };
  };
  await essen.formulare['barcode-suche']({ werte: { code: '7613035833289' } });
  let html = essen.viewEssen();
  sauber(html, 'essen mit produkt');
  assert.match(html, /Proteinriegel \(Testmarke\)/);
  assert.match(html, /1 PORTION · 45 G/);
  await essen.aktionen['menge-waehlen']({ dataset: { wert: '100' } });
  assert.match(essen.viewEssen(), /380 kcal/);
  await essen.formulare['barcode-add']({ werte: { gramm: '45' } });
  const e = store.alle('essen').find((x) => x.barcode === '7613035833289');
  assert.deepEqual([e.kcal, e.eiweiss, e.menge, e.quelle, e.bild], [171, 13.5, 45, 'barcode', 'https://images.openfoodfacts.org/riegel_200.jpg']);
  assert.match(essen.viewEssen(), /<img src="https:\/\/images\.openfoodfacts\.org\/riegel_200\.jpg"/);
  globalThis.fetch = altFetch;
});

test('Ernährung: von Hand mit Symbol, Felder bleiben beim Neuzeichnen', async () => {
  await essen.aktionen['hand-feld']({ id: 'hand-mahlzeit', value: 'Protein Shake' });
  await essen.aktionen['hand-feld']({ id: 'hand-kcal', value: '180' });
  const html = essen.viewEssen();
  assert.match(html, /value="Protein Shake"/);
  assert.match(html, /value="180"/);
  assert.match(html, /🥤/);
  await essen.formulare.essen({ werte: { mahlzeit: 'Protein Shake', kcal: '180', eiweiss: '30' } });
  const e = store.alle('essen').find((x) => x.mahlzeit === 'Protein Shake');
  assert.deepEqual([e.kcal, e.eiweiss, e.bild], [180, 30, '']);
  assert.doesNotMatch(essen.viewEssen(), /value="Protein Shake"/);
  sauber(essen.viewEssen(), 'essen mit symbol');
});

test('Plan-Coach: Fragen beantworten, Vorschlag ändern, Pläne übernehmen', async () => {
  const aktionen = Object.assign({}, ...MODULE.map((m) => m.aktionen));
  const pruefe = (html, name) => {
    sauber(html, name);
    for (const [, a] of html.matchAll(/data-(?:action|change|input)="([^"]+)"/g)) assert.ok(aktionen[a], `${name}: Aktion fehlt: ${a}`);
  };
  pruefe(coach.viewCoach(), 'coach start');
  await coach.aktionen['coach-neu']();
  assert.equal(location.hash, '#/coach');
  const antworten = [['ziel', 'powerlifting'], ['erfahrung', 'fortgeschritten'], ['tage', '3'], ['minuten', '60'], ['geraet', 'studio']];
  for (const [feld, wert] of antworten) {
    pruefe(coach.viewCoach(), `coach frage ${feld}`);
    await coach.aktionen['coach-setzen']({ dataset: { feld, wert } });
    if (feld !== 'tage') await coach.aktionen['coach-weiter']();
  }
  let html = coach.viewCoach();
  pruefe(html, 'coach stand');
  assert.match(html, /Wo stehst du gerade/);
  assert.match(html, /AUS DEINEM TRAINING/, 'Kniebeuge aus dem Training vorgeschlagen');
  await coach.aktionen['coach-max']({ dataset: { lift: 'bank', teil: 'kg' }, value: '100' });
  await coach.aktionen['coach-max']({ dataset: { lift: 'bank', teil: 'wdh' }, value: '3' });
  await coach.aktionen['coach-max']({ dataset: { lift: 'kreuzheben', teil: 'kg' }, value: '180' });
  await coach.aktionen['coach-feld']({ dataset: { feld: 'zielTotal' }, value: '500' });
  await coach.aktionen['coach-weiter']();
  pruefe(coach.viewCoach(), 'coach fokus');
  await coach.aktionen['coach-fokus']({ dataset: { wert: 'schultern' } });
  await coach.aktionen['coach-erstellen']();
  assert.equal(location.hash, '#/coach/vorschlag');
  html = coach.viewCoach('vorschlag');
  pruefe(html, 'coach vorschlag');
  assert.match(html, /Powerlifting · 3 Tage/);
  assert.match(html, /DOTS/);

  // Übung tauschen, löschen, aus passenden Übungen dazunehmen
  const zustand = JSON.parse(localStorage.getItem('orbit.coach'));
  const tag0 = zustand.vorschlag.tage[0];
  const j = tag0.uebungen.findIndex((u) => u.alternativen.length);
  const vorher = tag0.uebungen[j].uebungId;
  await coach.aktionen['coach-tauschen']({ dataset: { tag: '0', i: String(j) } });
  assert.notEqual(JSON.parse(localStorage.getItem('orbit.coach')).vorschlag.tage[0].uebungen[j].uebungId, vorher);
  const anzahl = tag0.uebungen.length;
  await coach.aktionen['coach-weg']({ dataset: { tag: '0', i: String(anzahl - 1) } });
  await coach.aktionen['coach-pool']({ dataset: { tag: '0' } });
  pruefe(coach.viewCoach('vorschlag'), 'coach pool offen');
  await coach.aktionen['coach-dazu']({ dataset: { tag: '0', id: 'ek0018' } });
  const neu = JSON.parse(localStorage.getItem('orbit.coach')).vorschlag.tage[0];
  assert.equal(neu.uebungen.length, anzahl);
  assert.equal(neu.uebungen[neu.uebungen.length - 1].uebungId, 'ek0018');

  // Übernehmen und mit dem Startgewicht trainieren
  const vorherPlaene = plan.plaene().length;
  await coach.aktionen['coach-uebernehmen']({ dataset: { art: 'dazu' } });
  assert.equal(location.hash, '#/training');
  assert.equal(plan.plaene().length, vorherPlaene + 3);
  const bankTag = plan.plaene().find((p) => p.name === 'Bankdrücken schwer');
  assert.equal(bankTag.bildText, 'Bench Day');
  const bankZeile = plan.zeilenVon(bankTag.id)[0];
  assert.equal(bankZeile.uebungId, 'ek0042');
  // Maximum 100 × 3 → 110 kg (Epley, auf 2,5 gerundet), 82 % → 90 kg
  assert.equal(bankZeile.kg, 90);
  assert.match(bankZeile.notiz, /82 %/);
  sauber(planView.viewPlan(bankTag.id), 'plan vom coach');
  training.starte(bankTag.id);
  const s = training.ladeSitzung();
  assert.equal(s.zeilen[0].vorschlag, 90);
  assert.match(s.zeilen[0].text, /Startgewicht aus deinem Plan/);
  sauber(training.viewEinheit(), 'einheit vom coach');
  await training.aktionen['training-abbrechen']();

  // Ersetzen löscht die alten Pläne, Trainings bleiben
  const trainings = store.alle('training').length;
  await coach.aktionen['coach-uebernehmen']({ dataset: { art: 'ersetzen' } });
  assert.equal(plan.plaene().length, 3);
  assert.equal(store.alle('training').length, trainings);
});

test('Ernährung: Milch in ml mit Glas, Produkt bleibt gemerkt mit der letzten Menge', async () => {
  const altFetch = globalThis.fetch;
  let abrufe = 0;
  globalThis.fetch = async () => {
    abrufe += 1;
    return {
      ok: true,
      json: async () => ({ status: 1, product: { product_name_de: 'Vollmilch', brands: 'Testhof', quantity: '1 l', product_quantity: 1000, product_quantity_unit: 'ml', categories_tags: ['en:dairies', 'en:milks'], nutriments: { 'energy-kcal_100g': 64, proteins_100g: 3.3 } } }),
    };
  };
  await essen.formulare['barcode-suche']({ werte: { code: '7610200000001' } });
  let html = essen.viewEssen();
  sauber(html, 'essen milch');
  assert.match(html, /Getränk · Pro 100 ml/);
  assert.match(html, /1 GLAS · 200 ML/);
  assert.match(html, /PACKUNG · 1000 ML/);
  assert.match(html, /Menge ml<input[^>]*value="200"/);
  await essen.aktionen['menge-waehlen']({ dataset: { wert: '300' } });
  await essen.formulare['barcode-add']({ werte: { gramm: '300' } });
  const e = store.alle('essen').find((x) => x.barcode === '7610200000001');
  assert.deepEqual([e.menge, e.einheit, e.kcal, e.eiweiss], [300, 'ml', 192, 9.9]);
  assert.match(essen.viewEssen(), /9\.9 G PROTEIN · 300 ML|10 G PROTEIN · 300 ML/);
  // Zweites Mal: sofort aus dem Speicher, mit 300 ml vorgewählt, ohne Netzabfrage
  await essen.formulare['barcode-suche']({ werte: { code: '7610200000001' } });
  assert.equal(abrufe, 1);
  assert.match(essen.viewEssen(), /Menge ml<input[^>]*value="300"/);
  // Feste Lebensmittel bleiben in Gramm
  assert.equal(essen.istGetraenk({ product_quantity_unit: 'g', categories_tags: ['en:beverages'] }), false);
  assert.equal(essen.packung({ quantity: '2,5 dl' }), 250);
  globalThis.fetch = altFetch;
});

test('Training: Aufwärmen und Scheiben bei Langhantel-Grundübungen', async () => {
  const h = await import('../js/hantel.js');
  assert.deepEqual(h.scheiben(142.5).proSeite, [25, 25, 10, 1.25]);
  assert.deepEqual(h.aufwaermen(120, 4).map((x) => x.kg), [20, 47.5, 72.5, 90, 102.5]);
  assert.deepEqual(h.aufwaermen(30), []);
  const p = plan.plaene().find((x) => plan.zeilenVon(x.id).some((z) => z.uebungId === 'ek0042'));
  training.starte(p.id);
  const s = training.ladeSitzung();
  s.idx = s.zeilen.findIndex((z) => z.uebungId === 'ek0042');
  s.zeilen[s.idx].saetze.forEach((x) => { x.kg = 100; });
  localStorage.setItem('orbit.einheit', JSON.stringify(s));
  const html = training.viewEinheit();
  sauber(html, 'einheit mit aufwärmen');
  assert.match(html, /AUFWÄRMEN UND SCHEIBEN/);
  assert.match(html, /s-blau/);
  await training.aktionen['training-abbrechen']();
});

test('Ernährung: Vorlage aus heute speichern und mit einem Tipp eintragen', async () => {
  const { iso } = await import('../js/logic.js');
  await store.speichern('essen', { datum: iso(), mahlzeit: 'Birchermüesli', kcal: 450, eiweiss: 20, quelle: 'hand' });
  const shake = await store.speichern('essen', { datum: iso(), mahlzeit: 'Proteinshake', kcal: 180, eiweiss: 30, quelle: 'hand', bild: 'data:image/jpeg;base64,xyz' });
  await essen.aktionen['vorlage-offen']();
  let html = essen.viewEssen();
  sauber(html, 'essen vorlage form');
  assert.match(html, /NEUE VORLAGE AUS HEUTE/);
  const heuteIds = store.alle('essen').filter((e) => e.datum === iso()).map((e) => e.id);
  for (const id of heuteIds.filter((x) => x !== shake.id && !store.alle('essen').find((e) => e.id === x && e.mahlzeit === 'Birchermüesli'))) {
    await essen.aktionen['vorlage-wahl']({ checked: false, dataset: { id } });
  }
  await essen.aktionen['vorlage-name']({ value: 'Frühstück wie immer' });
  await essen.aktionen['vorlage-speichern']();
  const [v] = store.alle('vorlagen');
  assert.equal(v.name, 'Frühstück wie immer');
  const teile = essen.teileVon(v);
  assert.deepEqual(teile.map((t) => t.mahlzeit).sort(), ['Birchermüesli', 'Proteinshake']);
  assert.ok(teile.every((t) => !String(t.bild).startsWith('data:')), 'Fotos nicht in der Vorlage');
  html = essen.viewEssen();
  assert.match(html, /Frühstück wie immer/);
  const vorher = store.alle('essen').length;
  await essen.aktionen['vorlage-eintragen']({ dataset: { id: v.id } });
  assert.equal(store.alle('essen').length, vorher + 2);
  await essen.aktionen['vorlage-weg']({ dataset: { id: v.id } });
  assert.equal(store.alle('vorlagen').length, 0);
});

test('Home: Verbrauch von der Uhr, Wettkampf-Countdown, Wochenrückblick am Montag', async () => {
  const { iso, addTage, montag } = await import('../js/logic.js');
  const gestern = iso(addTage(new Date(), -1));
  await store.speichern('aktivitaet', { id: `a-${gestern}`, datum: gestern, aktiv: 700, ruhe: 1800, schritte: 9500, quelle: 'health' });
  await store.speichern('essen', { datum: gestern, mahlzeit: 'Znacht', kcal: 2100, eiweiss: 150, quelle: 'hand' });
  let html = home.viewHome();
  sauber(html, 'home mit uhr');
  assert.match(html, /VERBRAUCH 2&#39;500 \(UHR\)/);
  assert.match(html, /9&#39;500 SCHRITTE/);
  store.setEinstellungen({ ...store.getEinstellungen(), wettkampf: iso(addTage(new Date(), 40)), zielTotal: 600, klasse: 83 });
  html = home.viewHome();
  sauber(html, 'home mit wettkampf');
  assert.match(html, /WETTKAMPF/);
  assert.match(html, /Kraftphase/);
  assert.match(html, /Gewichtsklasse bis 83 kg/);
  const naechsterMontag = addTage(montag(new Date()), 7);
  html = home.viewHome('', naechsterMontag);
  sauber(html, 'home rückblick');
  assert.match(html, /LETZTE WOCHE/);
  assert.match(html, /TONNEN/);
  sauber(einstellungen.viewEinstellungen('health'), 'mehr health');
  assert.match(einstellungen.viewEinstellungen('health'), /Zuletzt .*700/);
  store.setEinstellungen({ ...store.getEinstellungen(), wettkampf: '', zielTotal: 0, klasse: 0 });
});
