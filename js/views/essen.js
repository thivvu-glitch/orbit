// Ernährung: Tagesbilanz (Kalorien und Protein), Strichcode mit der Kamera scannen oder eintippen
// (Open Food Facts, auch Schweizer Produkte, mit Produktbild), von Hand eintragen mit Foto oder Symbol.
import * as store from '../store.js';
import { iso, zahl, leseZahl } from '../logic.js';
import { kopf, esc, leer, toast } from '../ui.js';
import { FARBE, profil, zielId, proteinZiel, icon } from './fit.js';
import * as scanner from '../scanner.js';
import * as E from '../energie.js';
import { symbolFuer } from '../symbole.js';

const OFF = 'https://world.openfoodfacts.org/api/v2/product/';
const FELDER = 'product_name,product_name_de,product_name_fr,product_name_it,brands,nutriments,serving_quantity,serving_size,image_front_small_url,image_small_url,image_front_url,quantity,product_quantity,product_quantity_unit,categories_tags';
const CACHE_KEY = 'orbit.produkte';
const GETRAENKE = ['en:beverages', 'en:milks', 'en:dairy-drinks', 'en:plant-based-milk-alternatives', 'en:waters', 'en:juices', 'en:sodas'];
const bc = { status: '', code: '', produkt: null, fehler: '', gramm: 100 };
const hand = { mahlzeit: '', kcal: '', eiweiss: '', foto: '', laedt: false };
const vorlageForm = { offen: false, name: '', ohne: new Set() };

// Vorlagen: mehrere Mahlzeiten auf einmal, z. B. «Frühstück wie immer». teile kommt aus Sheets als Text.
export function teileVon(v) {
  if (Array.isArray(v.teile)) return v.teile;
  try {
    const t = JSON.parse(v.teile || '[]');
    return Array.isArray(t) ? t : [];
  } catch {
    return [];
  }
}

function vorlagenBereich() {
  const liste = store.alle('vorlagen');
  if (!liste.length) return '';
  return `<section class="card">
      <span class="label">Vorlagen · mit einem Tipp eintragen</span>
      ${liste
        .map((v) => {
          const teile = teileVon(v);
          const kcal = teile.reduce((x, t) => x + (Number(t.kcal) || 0), 0);
          const eiweiss = teile.reduce((x, t) => x + (Number(t.eiweiss) || 0), 0);
          return `<div class="row vorlage-zeile">
            <button class="row-btn grow" type="button" data-action="vorlage-eintragen" data-id="${esc(v.id)}">
              <span class="vorlage-symbole" aria-hidden="true">${teile.slice(0, 3).map((t) => symbolFuer(t.mahlzeit)).join('')}</span>
              <span class="grow"><b>${esc(v.name)}</b><span class="label">${zahl(kcal, 0)} KCAL · ${zahl(eiweiss, 0)} G PROTEIN</span></span>
              <span class="tag-mini">＋</span>
            </button>
            <button class="icon" type="button" data-action="vorlage-weg" data-id="${esc(v.id)}" aria-label="Vorlage ${esc(v.name)} löschen">×</button>
          </div>`;
        })
        .join('')}
    </section>`;
}

function vorlageFormHtml(heuteListe) {
  if (!vorlageForm.offen) {
    return heuteListe.length ? '<button class="link akzent" type="button" data-action="vorlage-offen">ALS VORLAGE SPEICHERN</button>' : '';
  }
  return `<div class="vorlage-form stack">
      <span class="label">NEUE VORLAGE AUS HEUTE</span>
      ${heuteListe.map((e) => `<label class="haken-zeile"><input type="checkbox" data-change="vorlage-wahl" data-id="${esc(e.id)}" ${vorlageForm.ohne.has(e.id) ? '' : 'checked'}><span>${esc(e.mahlzeit)}</span><span class="mono">${zahl(e.kcal, 0)} kcal</span></label>`).join('')}
      <label class="field">Name<input id="vorlage-name" value="${esc(vorlageForm.name)}" placeholder="z. B. Frühstück wie immer" data-input="vorlage-name"></label>
      <div class="knopf-reihe">
        <button class="btn ghost" type="button" data-action="vorlage-offen">ABBRECHEN</button>
        <button class="btn" type="button" data-action="vorlage-speichern">SPEICHERN</button>
      </div>
    </div>`;
}

// Bild einer Mahlzeit: Foto oder Produktbild, sonst ein passendes Symbol
export function essBild(e, gross = false) {
  const bild = String(e.bild || '');
  const symbol = symbolFuer(e.mahlzeit);
  const cls = gross ? 'ess-bild gross' : 'ess-bild';
  if (/^(data:image\/|https:\/\/)/.test(bild)) {
    return `<span class="${cls}" data-symbol="${esc(symbol)}"><img src="${esc(bild)}" alt="" loading="lazy"></span>`;
  }
  return `<span class="${cls} symbol" aria-hidden="true">${symbol}</span>`;
}

// Foto auf ein kleines Quadrat verkleinern (passt in eine Zelle von Google Sheets)
export async function fotoVerkleinern(datei, maxZeichen = 40000) {
  const url = URL.createObjectURL(datei);
  try {
    const img = await new Promise((ok, fehler) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => fehler(new Error('Das Foto konnte nicht gelesen werden'));
      i.src = url;
    });
    const seite = Math.min(img.naturalWidth, img.naturalHeight);
    const sx = (img.naturalWidth - seite) / 2;
    const sy = (img.naturalHeight - seite) / 2;
    let kante = 300;
    let qualitaet = 0.72;
    for (let versuch = 0; versuch < 6; versuch++) {
      const c = document.createElement('canvas');
      c.width = kante;
      c.height = kante;
      c.getContext('2d').drawImage(img, sx, sy, seite, seite, 0, 0, kante, kante);
      const daten = c.toDataURL('image/jpeg', qualitaet);
      if (daten.length <= maxZeichen) return daten;
      kante = Math.round(kante * 0.8);
      qualitaet = Math.max(0.5, qualitaet - 0.06);
    }
    throw new Error('Das Foto ist zu gross');
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Ist das Produkt ein Getränk? Dann rechnet Orbit in ml (1 ml ≈ 1 g, die Werte gelten pro 100 ml)
export function istGetraenk(p) {
  const einheit = String(p.product_quantity_unit || '').toLowerCase();
  if (einheit === 'ml' || einheit === 'l') return true;
  if (einheit === 'g' || einheit === 'kg') return false;
  if (/\d\s*(ml|cl|dl|l)\b/i.test(String(p.quantity || ''))) return true;
  return (p.categories_tags || []).some((c) => GETRAENKE.includes(c));
}

// Packungsgrösse in g oder ml
export function packung(p) {
  const n = Number(p.product_quantity);
  if (n > 0 && n <= 5000) return Math.round(n);
  const m = /(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|dl|l)\b/i.exec(String(p.quantity || ''));
  if (!m) return null;
  const faktor = { kg: 1000, g: 1, ml: 1, cl: 10, dl: 100, l: 1000 }[m[2].toLowerCase()];
  const wert = Math.round(Number(m[1].replace(',', '.')) * faktor);
  return wert > 0 && wert <= 5000 ? wert : null;
}

export async function produktSuchen(code) {
  const antwort = await fetch(`${OFF}${encodeURIComponent(code)}.json?fields=${FELDER}`);
  if (!antwort.ok && antwort.status !== 404) throw new Error('Open Food Facts nicht erreichbar');
  const daten = await antwort.json();
  if (!daten || daten.status !== 1 || !daten.product) return null;
  const p = daten.product;
  const n = p.nutriments || {};
  const kcal100 = Number(n['energy-kcal_100g'] ?? (n.energy_100g ? n.energy_100g / 4.184 : NaN));
  const portion = Number(p.serving_quantity);
  const name = p.product_name_de || p.product_name || p.product_name_fr || p.product_name_it || 'Unbekanntes Produkt';
  return {
    name: [name, p.brands ? `(${String(p.brands).split(',')[0].trim()})` : ''].join(' ').trim(),
    kcal100: Number.isFinite(kcal100) ? Math.round(kcal100) : null,
    protein100: Number.isFinite(Number(n.proteins_100g)) ? Number(n.proteins_100g) : null,
    portion: Number.isFinite(portion) && portion > 0 && portion < 2000 ? Math.round(portion) : null,
    portionText: p.serving_size ? String(p.serving_size) : '',
    bild: [p.image_front_small_url, p.image_small_url, p.image_front_url].find((u) => /^https:\/\//.test(String(u || ''))) || '',
    einheit: istGetraenk(p) ? 'ml' : 'g',
    packung: packung(p),
  };
}

// Gescannte Produkte merken: beim nächsten Mal sofort da (auch ohne Netz), mit deiner letzten Menge
function cacheLesen() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
  } catch {
    return {};
  }
}
function cacheSchreiben(code, eintrag) {
  const c = cacheLesen();
  c[code] = { ...(c[code] || {}), ...eintrag, zeit: Date.now() };
  const codes = Object.keys(c).sort((a, b) => (c[b].zeit || 0) - (c[a].zeit || 0));
  for (const alt of codes.slice(200)) delete c[alt];
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {
    /* Speicher voll */
  }
}

// Mengen zum Antippen: bei Getränken Glas und ml, sonst Portion und Gramm, dazu die ganze Packung
export function mengenVorschlaege(p) {
  const liste = p.einheit === 'ml' ? [100, 200, 300, 500] : [50, 100, 150, 200];
  if (p.portion) liste.push(p.portion);
  if (p.packung && p.packung <= (p.einheit === 'ml' ? 2000 : 1000)) liste.push(p.packung);
  return [...new Set(liste)].sort((a, b) => a - b).map((wert) => {
    const e = p.einheit.toUpperCase();
    let text = `${wert} ${e}`;
    if (p.einheit === 'ml' && wert === 200) text = `1 GLAS · 200 ${e}`;
    if (wert === p.portion) text = `1 PORTION · ${wert} ${e}`;
    if (wert === p.packung) text = `PACKUNG · ${wert} ${e}`;
    return { wert, text };
  });
}

// Werte für eine Menge in Gramm
export function fuerMenge(p, gramm) {
  const g = Number(gramm) || 0;
  return {
    kcal: p.kcal100 != null ? Math.round((p.kcal100 * g) / 100) : 0,
    eiweiss: p.protein100 != null ? Math.round(((p.protein100 * g) / 100) * 10) / 10 : 0,
  };
}

async function sucheCode(code) {
  bc.code = code;
  const gemerkt = cacheLesen()[code];
  const standard = (p) => (gemerkt && gemerkt.zuletzt) || p.portion || (p.einheit === 'ml' ? 200 : 100);
  if (gemerkt && gemerkt.produkt) {
    bc.produkt = { einheit: 'g', ...gemerkt.produkt };
    bc.gramm = standard(bc.produkt);
    bc.status = 'ok';
    store.aktualisieren();
    return;
  }
  bc.status = 'laedt';
  bc.produkt = null;
  store.aktualisieren();
  try {
    const p = await produktSuchen(code);
    bc.produkt = p;
    if (p) {
      bc.gramm = standard(p);
      cacheSchreiben(code, { produkt: p });
    }
    bc.status = p ? 'ok' : 'leer';
  } catch (err) {
    bc.status = 'fehler';
    bc.fehler = navigator.onLine === false ? 'Kein Netz. Die Produktsuche braucht Internet. Du kannst unten von Hand eintragen.' : `Suche nicht möglich: ${err.message}`;
  }
  store.aktualisieren();
}

function barcodeBereich() {
  let inhalt = '';
  if (bc.status === 'laedt') inhalt = leer(`Suche ${bc.code} bei Open Food Facts …`);
  else if (bc.status === 'fehler') inhalt = leer(bc.fehler);
  else if (bc.status === 'leer') inhalt = leer(`Das Produkt ${bc.code} ist nicht in Open Food Facts. Trag es unten von Hand ein.`);
  else if (bc.status === 'ok' && bc.produkt) {
    const p = bc.produkt;
    const w = fuerMenge(p, bc.gramm);
    const e = p.einheit === 'ml' ? 'ml' : 'g';
    inhalt = `<form data-form="barcode-add" class="stack produkt">
      <div class="produkt-kopf">${essBild({ bild: p.bild, mahlzeit: p.name }, true)}<b>${esc(p.name)}</b></div>
      <span class="hint">${e === 'ml' ? 'Getränk · ' : ''}Pro 100 ${e}: ${p.kcal100 != null ? `${p.kcal100} kcal` : 'kcal unbekannt'} · ${p.protein100 != null ? `${zahl(p.protein100)} g Protein` : 'Protein unbekannt'}${p.portionText ? ` · Portion ${esc(p.portionText)}` : ''}</span>
      <div class="chips umbruch">${mengenVorschlaege(p).map((m) => `<button class="chip ${Number(bc.gramm) === m.wert ? 'an' : ''}" type="button" data-action="menge-waehlen" data-wert="${m.wert}">${esc(m.text)}</button>`).join('')}</div>
      <div class="zeile2">
        <label class="field">Menge ${e}<input id="menge" name="gramm" type="number" inputmode="numeric" value="${esc(bc.gramm)}" data-input="menge" required></label>
        <span class="menge-ergebnis"><b>${zahl(w.kcal, 0)} kcal</b><span class="hint">${zahl(w.eiweiss)} g Protein</span></span>
      </div>
      <button class="btn" type="submit">EINTRAGEN ${icon('plus', 18)}</button>
    </form>`;
  }
  return `<section class="card ecken akzent">
      <span class="label">Produkt · Strichcode</span>
      <button class="btn" type="button" data-action="essen-scan">${icon('scan', 20)} STRICHCODE SCANNEN</button>
      <form class="zeile2" data-form="barcode-suche">
        <label class="field">Oder Nummer eintippen<input name="code" inputmode="numeric" pattern="[0-9]{6,14}" value="${esc(bc.code)}" placeholder="z. B. 7613035833289" required></label>
        <button class="btn ghost" type="submit">SUCHEN</button>
      </form>
      ${inhalt}
      <p class="fuss">Produktdaten: Open Food Facts (ODbL). Viele Produkte aus der Migros und dem Coop sind dort erfasst.</p>
    </section>`;
}

function handForm() {
  const symbol = symbolFuer(hand.mahlzeit);
  const bild = hand.foto
    ? `<span class="ess-bild gross"><img src="${esc(hand.foto)}" alt="Dein Foto"></span>`
    : `<span class="ess-bild gross symbol" id="hand-symbol" aria-hidden="true">${symbol}</span>`;
  return `<form class="card" data-form="essen">
      <span class="label">Von Hand eintragen · z. B. Selbstgekochtes</span>
      <div class="hand-kopf">
        ${bild}
        <div class="stack grow">
          <label class="foto-knopf btn ghost">${icon('kamera', 18)} ${hand.laedt ? 'LÄDT …' : hand.foto ? 'ANDERES FOTO' : 'FOTO'}<input class="unsichtbar" type="file" accept="image/*" data-change="foto"></label>
          ${hand.foto ? '<button class="link" type="button" data-action="foto-weg">FOTO ENTFERNEN</button>' : '<span class="hint">Ohne Foto zeigt Orbit ein passendes Symbol.</span>'}
        </div>
      </div>
      <label class="field">Mahlzeit<input id="hand-mahlzeit" name="mahlzeit" required placeholder="z. B. Linsen-Curry mit Reis" value="${esc(hand.mahlzeit)}" data-input="hand-feld"></label>
      <div class="grid2">
        <label class="field">kcal<input id="hand-kcal" name="kcal" type="number" inputmode="numeric" value="${esc(hand.kcal)}" data-input="hand-feld"></label>
        <label class="field">Protein g<input id="hand-eiweiss" name="eiweiss" type="number" inputmode="decimal" step="0.5" value="${esc(hand.eiweiss)}" data-input="hand-feld"></label>
      </div>
      <button class="btn ghost" type="submit">Eintragen</button>
    </form>`;
}

export function viewEssen() {
  const heute = iso();
  const alle = store.alle('essen');
  const heuteListe = alle.filter((e) => e.datum === heute);
  const t = E.tag(heute, { essen: alle, einheiten: store.alle('einheiten'), profil: profil() });
  const stand = E.heuteStand(t, zielId());
  const pz = proteinZiel();
  const ziel = stand.ziel;
  const pct = ziel ? Math.min(100, Math.round((t.gegessen / ziel) * 100)) : 0;

  const zuletzt = [];
  const namen = new Set(heuteListe.map((e) => e.mahlzeit));
  for (const e of [...alle].sort((a, b) => String(b.datum).localeCompare(String(a.datum)))) {
    if (zuletzt.length >= 5) break;
    if (e.datum === heute || namen.has(e.mahlzeit)) continue;
    namen.add(e.mahlzeit);
    zuletzt.push(e);
  }

  const sub = ziel ? `Ziel ${zahl(ziel, 0)} kcal${t.training ? ` inkl. ${zahl(t.training, 0)} kcal Training` : ''}` : 'Ziel: Angaben unter Mehr fehlen';
  return `${kopf('Ernährung · heute', 'Ernährung', sub, FARBE)}
    <section class="card">
      <span class="label">Bilanz heute</span>
      <div class="bilanz">
        <div><b>${zahl(t.gegessen, 0)}</b><span class="label">kcal gegessen</span></div>
        <div class="rechts"><b class="akzent">${ziel ? zahl(ziel, 0) : '–'}</b><span class="label">kcal Ziel inkl. Training</span></div>
      </div>
      <div class="balken"><i style="width:${pct}%"></i></div>
      ${ziel ? `<p class="status status-${esc(stand.stufe)}">${esc(stand.text)}</p>` : ''}
      <div class="kv"><span>Protein <b class="akzent">${zahl(t.protein, 0)} g</b> / ${zahl(pz, 0)} g</span><span class="hint">${t.training ? `Training +${zahl(t.training, 0)} kcal` : ''}</span></div>
      ${ziel ? '' : '<a class="link" href="#/einstellungen/koerper">GRÖSSE UND ALTER EINTRAGEN ›</a>'}
    </section>
    ${vorlagenBereich()}
    ${barcodeBereich()}
    ${handForm()}
    <section class="card">
      <span class="label">Heute erfasst</span>
      ${heuteListe.length
        ? heuteListe
            .map((e) => `<div class="row ess-zeile">
              ${essBild(e)}
              <span class="grow">${esc(e.mahlzeit)}<span class="label">${zahl(e.eiweiss, 0)} G PROTEIN${e.menge ? ` · ${esc(e.menge)} ${e.einheit === 'ml' ? 'ML' : 'G'}` : ''} · ${esc(e.quelle === 'barcode' ? 'SCAN' : 'HAND')}</span></span>
              <span class="mono">${zahl(e.kcal, 0)} kcal</span>
              <button class="icon" type="button" data-action="essen-del" data-id="${esc(e.id)}" aria-label="${esc(e.mahlzeit)} löschen">×</button>
            </div>`)
            .join('')
        : leer('Heute noch nichts eingetragen.')}
      ${vorlageFormHtml(heuteListe)}
    </section>
    ${zuletzt.length
      ? `<section class="card"><span class="label">Zuletzt gegessen · mit einem Tipp nochmal</span>${zuletzt
          .map((e) => `<button class="row row-btn ess-zeile" type="button" data-action="essen-nochmal" data-id="${esc(e.id)}">${essBild(e)}<span class="grow">${esc(e.mahlzeit)}</span><span class="mono">${zahl(e.kcal, 0)} kcal</span><span class="tag-mini">＋</span></button>`)
          .join('')}</section>`
      : ''}`;
}

export const aktionen = {
  async 'vorlage-offen'() {
    vorlageForm.offen = !vorlageForm.offen;
    vorlageForm.ohne = new Set();
    vorlageForm.name = '';
    store.aktualisieren();
  },

  async 'vorlage-wahl'(el) {
    if (el.checked) vorlageForm.ohne.delete(el.dataset.id);
    else vorlageForm.ohne.add(el.dataset.id);
  },

  async 'vorlage-name'(el) {
    vorlageForm.name = el.value;
  },

  async 'vorlage-speichern'() {
    const heute = iso();
    const teile = store
      .alle('essen')
      .filter((e) => e.datum === heute && !vorlageForm.ohne.has(e.id))
      .map((e) => ({
        mahlzeit: e.mahlzeit,
        kcal: Number(e.kcal) || 0,
        eiweiss: Number(e.eiweiss) || 0,
        menge: e.menge || '',
        einheit: e.einheit || '',
        barcode: e.barcode || '',
        quelle: e.quelle || 'hand',
        // Fotos bleiben weg, damit die Vorlage klein bleibt; Produktbilder (Adresse) bleiben
        bild: /^https:\/\//.test(String(e.bild || '')) ? e.bild : '',
      }));
    if (!teile.length) throw new Error('Wähle mindestens eine Mahlzeit');
    const name = vorlageForm.name.trim() || teile.map((t) => t.mahlzeit).slice(0, 2).join(' + ');
    await store.speichern('vorlagen', { name, teile: JSON.stringify(teile) });
    vorlageForm.offen = false;
    vorlageForm.name = '';
    store.aktualisieren();
    toast(`Vorlage «${name}» gespeichert`);
  },

  async 'vorlage-eintragen'(el) {
    const v = store.alle('vorlagen').find((x) => x.id === el.dataset.id);
    if (!v) return;
    const heute = iso();
    await store.speichernViele('essen', teileVon(v).map((t) => ({ ...t, datum: heute })));
    toast(`${v.name} eingetragen`);
  },

  async 'vorlage-weg'(el) {
    const v = store.alle('vorlagen').find((x) => x.id === el.dataset.id);
    if (!v || !confirm(`Vorlage «${v.name}» löschen?`)) return;
    await store.entfernen('vorlagen', v.id);
  },

  async 'hand-feld'(el) {
    const feld = el.id.replace('hand-', '');
    hand[feld] = el.value;
    if (feld === 'mahlzeit') {
      const sym = document.getElementById('hand-symbol');
      if (sym) sym.textContent = symbolFuer(el.value);
    }
  },

  async foto(el) {
    const datei = el.files && el.files[0];
    if (!datei) return;
    hand.laedt = true;
    store.aktualisieren();
    try {
      hand.foto = await fotoVerkleinern(datei);
    } finally {
      hand.laedt = false;
      store.aktualisieren();
    }
  },

  async 'foto-weg'() {
    hand.foto = '';
    store.aktualisieren();
  },

  async 'essen-scan'() {
    await scanner.oeffnen((code) => {
      if (code.length < 6) {
        toast('Strichcode nicht erkannt, bitte nochmal', true);
        return;
      }
      sucheCode(code);
    });
  },

  async 'menge-waehlen'(el) {
    bc.gramm = Number(el.dataset.wert) || 100;
    store.aktualisieren();
  },

  async menge(el) {
    bc.gramm = Math.max(0, Math.round(leseZahl(el.value)));
    store.aktualisieren();
  },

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
    await sucheCode(code);
  },

  async 'barcode-add'(form) {
    const p = bc.produkt;
    if (!p) return;
    const gramm = Math.round(leseZahl(new FormData(form).get('gramm')));
    if (!gramm) throw new Error('Bitte die Menge in Gramm eintragen');
    const w = fuerMenge(p, gramm);
    await store.speichern('essen', {
      datum: iso(),
      mahlzeit: p.name,
      kcal: w.kcal,
      eiweiss: w.eiweiss,
      menge: gramm,
      einheit: p.einheit === 'ml' ? 'ml' : 'g',
      barcode: bc.code,
      quelle: 'barcode',
      bild: p.bild || '',
    });
    cacheSchreiben(bc.code, { produkt: p, zuletzt: gramm });
    toast(`${p.name} eingetragen`);
    bc.status = '';
    bc.produkt = null;
    bc.code = '';
    bc.gramm = 100;
    store.aktualisieren();
  },

  async essen(form) {
    const f = new FormData(form);
    const mahlzeit = String(f.get('mahlzeit') || '').trim();
    if (!mahlzeit) throw new Error('Bitte eine Mahlzeit eintragen');
    await store.speichern('essen', {
      datum: iso(),
      mahlzeit,
      kcal: Math.round(leseZahl(f.get('kcal'))),
      eiweiss: Math.round(leseZahl(f.get('eiweiss')) * 10) / 10,
      menge: '',
      barcode: '',
      quelle: 'hand',
      bild: hand.foto || '',
    });
    Object.assign(hand, { mahlzeit: '', kcal: '', eiweiss: '', foto: '' });
    store.aktualisieren();
    toast('Essen eingetragen');
  },
};
