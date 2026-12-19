// Fitness · Essen: Tagesbilanz (Kalorien und Protein), Produkte per Barcode (Open Food Facts), von Hand eintragen.
import * as store from '../store.js';
import { iso, zahl } from '../logic.js';
import { kopf, esc, leer, toast } from '../ui.js';
import { FARBE, kcalZiel, proteinZiel, fitnessNav } from './fit.js';

const OFF = 'https://world.openfoodfacts.org/api/v2/product/';
const bc = { status: '', code: '', produkt: null, fehler: '' };

export async function produktSuchen(code) {
  const antwort = await fetch(`${OFF}${encodeURIComponent(code)}.json?fields=product_name,product_name_de,brands,nutriments`);
  if (!antwort.ok && antwort.status !== 404) throw new Error('Open Food Facts nicht erreichbar');
  const daten = await antwort.json();
  if (!daten || daten.status !== 1 || !daten.product) return null;
  const p = daten.product;
  const n = p.nutriments || {};
  const kcal100 = Number(n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : NaN));
  return {
    name: [p.product_name_de || p.product_name || 'Unbekanntes Produkt', p.brands ? `(${String(p.brands).split(',')[0]})` : ''].join(' ').trim(),
    kcal100: Number.isFinite(kcal100) ? Math.round(kcal100) : null,
    protein100: Number.isFinite(Number(n.proteins_100g)) ? Number(n.proteins_100g) : null,
  };
}

function barcodeBereich() {
  let inhalt = '';
  if (bc.status === 'laedt') inhalt = leer('Suche bei Open Food Facts …');
  else if (bc.status === 'fehler') inhalt = leer(bc.fehler);
  else if (bc.status === 'leer') inhalt = leer('Dieses Produkt ist nicht in Open Food Facts. Trag es unten von Hand ein.');
  else if (bc.status === 'ok' && bc.produkt) {
    const p = bc.produkt;
    inhalt = `<form data-form="barcode-add" class="stack produkt">
      <b>${esc(p.name)}</b>
      <span class="hint">Pro 100 g: ${p.kcal100 != null ? `${p.kcal100} kcal` : 'kcal unbekannt'} · ${p.protein100 != null ? `${zahl(p.protein100)} g Protein` : 'Protein unbekannt'}</span>
      <div class="zeile2">
        <label class="field">Menge g<input name="gramm" type="number" inputmode="numeric" value="100" required></label>
        <button class="btn" type="submit">Hinzufügen</button>
      </div>
    </form>`;
  }
  return `<form class="card" data-form="barcode-suche">
      <span class="label">Barcode · Open Food Facts</span>
      <div class="zeile2">
        <label class="field">Nummer unter dem Strichcode<input name="code" inputmode="numeric" pattern="[0-9]{6,14}" value="${esc(bc.code)}" placeholder="z. B. 7610200337163" required></label>
        <button class="btn ghost" type="submit">Suchen</button>
      </div>
      ${inhalt}
      <p class="hint">Daten von Open Food Facts (offene Lizenz ODbL). Scannen mit der Kamera kommt in einer späteren Etappe.</p>
    </form>`;
}

export function viewEssen() {
  const heute = iso();
  const alle = store.alle('essen');
  const heuteListe = alle.filter((e) => e.datum === heute);
  const gegessen = heuteListe.reduce((s, e) => s + (Number(e.kcal) || 0), 0);
  const protein = heuteListe.reduce((s, e) => s + (Number(e.eiweiss) || 0), 0);
  const training = store.alle('einheiten').filter((e) => e.datum === heute).reduce((s, e) => s + (Number(e.kcal) || 0), 0);
  const ziel = kcalZiel() + training;
  const pct = ziel ? Math.min(100, Math.round((gegessen / ziel) * 100)) : 0;
  const rest = ziel - gegessen;
  const pz = proteinZiel();

  const zuletzt = [];
  const namen = new Set(heuteListe.map((e) => e.mahlzeit));
  for (const e of [...alle].sort((a, b) => String(b.datum).localeCompare(String(a.datum)))) {
    if (zuletzt.length >= 5) break;
    if (e.datum === heute || namen.has(e.mahlzeit)) continue;
    namen.add(e.mahlzeit);
    zuletzt.push(e);
  }

  return `${kopf('Ernährung · heute', 'Essen', `Ziel ${zahl(kcalZiel(), 0)} kcal${training ? ` + ${zahl(training, 0)} kcal Training` : ''}`, FARBE)}
    ${fitnessNav('essen')}
    <section class="card">
      <span class="label">Bilanz heute</span>
      <div class="bilanz">
        <div><b>${zahl(gegessen, 0)}</b><span class="label">kcal gegessen</span></div>
        <div class="rechts"><b class="akzent">${zahl(ziel, 0)}</b><span class="label">kcal Ziel inkl. Training</span></div>
      </div>
      <div class="balken" style="--c:${FARBE}"><i style="width:${pct}%"></i></div>
      <div class="kv"><span>Protein <b class="akzent">${zahl(protein, 0)} g</b>${pz ? ` / ${zahl(pz, 0)} g` : ''}</span><span class="hint">${rest >= 0 ? `noch ${zahl(rest, 0)} kcal` : `${zahl(-rest, 0)} kcal darüber`}</span></div>
      ${pz ? '' : '<p class="hint">Ein Protein-Ziel kannst du in den Einstellungen festlegen.</p>'}
    </section>
    ${barcodeBereich()}
    <section class="card coach" style="--c:${FARBE}">
      <span class="label">Selbstgekocht · KI-Schätzung</span>
      <p class="hint">Kommt in Etappe 6: Du beschreibst das Gericht oder machst ein Foto, die KI schätzt Kalorien und Protein. Dafür braucht es noch den Gemini-Schlüssel. Bis dahin unten von Hand eintragen.</p>
    </section>
    <form class="card" data-form="essen">
      <span class="label">Von Hand eintragen</span>
      <label class="field">Mahlzeit<input name="mahlzeit" required placeholder="z. B. Linsen-Curry mit Reis"></label>
      <div class="grid2">
        <label class="field">kcal<input name="kcal" type="number" inputmode="numeric"></label>
        <label class="field">Protein g<input name="eiweiss" type="number" inputmode="decimal" step="0.5"></label>
      </div>
      <button class="btn ghost" type="submit">Eintragen</button>
    </form>
    <section class="card">
      <span class="label">Heute erfasst</span>
      ${heuteListe.length
        ? heuteListe
            .map((e) => `<div class="row">
              <span class="quelle">${esc(e.quelle === 'barcode' ? 'Barcode' : 'Hand')}</span>
              <span class="grow">${esc(e.mahlzeit)}${e.menge ? ` <span class="hint">· ${esc(e.menge)} g</span>` : ''}</span>
              <span class="mono">${zahl(e.kcal, 0)} kcal</span>
              <button class="icon" type="button" data-action="essen-del" data-id="${esc(e.id)}" aria-label="${esc(e.mahlzeit)} löschen">×</button>
            </div>`)
            .join('')
        : leer('Heute noch nichts eingetragen.')}
    </section>
    ${zuletzt.length
      ? `<section class="card"><span class="label">Zuletzt gegessen · mit einem Tipp nochmal</span>${zuletzt
          .map((e) => `<button class="row row-btn" type="button" data-action="essen-nochmal" data-id="${esc(e.id)}"><span class="grow">${esc(e.mahlzeit)}</span><span class="mono">${zahl(e.kcal, 0)} kcal</span><span class="tag-mini">＋</span></button>`)
          .join('')}</section>`
      : ''}`;
}

export const aktionen = {
  async 'essen-del'(el) {
    await store.entfernen('essen', el.dataset.id);
  },

  async 'essen-nochmal'(el) {
    const e = store.alle('essen').find((x) => x.id === el.dataset.id);
    if (!e) return;
    const { id, aktualisiert, ...rest } = e;
    await store.speichern('essen', { ...rest, datum: iso() });
    toast(`${e.mahlzeit} eingetragen`);
  },
};

export const formulare = {
  async 'barcode-suche'(form) {
    const code = String(new FormData(form).get('code') || '').replace(/\D/g, '');
    if (code.length < 6) throw new Error('Bitte die ganze Nummer unter dem Strichcode eintippen');
    bc.code = code;
    bc.status = 'laedt';
    bc.produkt = null;
    store.aktualisieren();
    try {
      const p = await produktSuchen(code);
      bc.produkt = p;
      bc.status = p ? 'ok' : 'leer';
    } catch (err) {
      bc.status = 'fehler';
      bc.fehler = `Suche nicht möglich: ${err.message}`;
    }
    store.aktualisieren();
  },

  async 'barcode-add'(form) {
    const p = bc.produkt;
    if (!p) return;
    const gramm = Number(new FormData(form).get('gramm')) || 0;
    if (!gramm) throw new Error('Bitte die Menge in Gramm eintragen');
    await store.speichern('essen', {
      datum: iso(),
      mahlzeit: p.name,
      kcal: p.kcal100 != null ? Math.round((p.kcal100 * gramm) / 100) : 0,
      eiweiss: p.protein100 != null ? Math.round(((p.protein100 * gramm) / 100) * 10) / 10 : 0,
      menge: gramm,
      barcode: bc.code,
      quelle: 'barcode',
    });
    toast(`${p.name} eingetragen`);
    bc.status = '';
    bc.produkt = null;
    bc.code = '';
    store.aktualisieren();
  },

  async essen(form) {
    const f = new FormData(form);
    const mahlzeit = String(f.get('mahlzeit') || '').trim();
    if (!mahlzeit) throw new Error('Bitte eine Mahlzeit eintragen');
    await store.speichern('essen', {
      datum: iso(),
      mahlzeit,
      kcal: Number(f.get('kcal')) || 0,
      eiweiss: Number(f.get('eiweiss')) || 0,
      menge: '',
      barcode: '',
      quelle: 'hand',
    });
    form.reset();
    toast('Essen eingetragen');
  },
};
