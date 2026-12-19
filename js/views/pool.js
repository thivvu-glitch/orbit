// Übungs-Pool: eigene Übungen mit Fotos, Suche, Übungen aus der Datenbank holen, Detailansicht.
import * as store from '../store.js';
import { ergaenzeUebungen } from '../logic.js';
import { MUSKELGRUPPEN, TYPEN, UEBUNGEN } from '../seed.js';
import { ladeDatenbank, suche, ausDatenbank, bildUrl, geraetDe, muskelnDe, gruppeVon, DB_QUELLE } from '../uebungsdb.js';
import { kopf, esc, slot, leer, toast } from '../ui.js';
import { FARBE, pool, blockInfo, aktiverGym, hatGeraet, fitnessNav, vorschau } from './fit.js';

// Zustand nur im Speicher: Filter im Pool und Suche in der Datenbank
const filter = { text: '', gruppe: '' };
const db = { status: '', text: '', gruppe: '', treffer: [], fehler: '' };
const SEED_IDS = new Set(UEBUNGEN.map((u) => u.id));

function passt(u) {
  if (filter.gruppe && u.gruppe !== filter.gruppe) return false;
  const woerter = filter.text.toLowerCase().split(/\s+/).filter(Boolean);
  const heu = `${u.name} ${u.gruppe} ${u.geraet} ${u.muskeln || ''} ${u.muskeln2 || ''}`.toLowerCase();
  return woerter.every((w) => heu.includes(w));
}

function dbKarte() {
  const imPool = new Set(pool().map((u) => u.dbId).filter(Boolean));
  let inhalt = '';
  if (db.status === 'laedt') inhalt = leer('Lade die Übungsdatenbank …');
  else if (db.status === 'fehler') inhalt = leer(`Datenbank nicht erreichbar: ${db.fehler}`);
  else if (db.status === 'ok' && !db.treffer.length) inhalt = leer('Nichts gefunden. Versuch ein anderes englisches Wort, z. B. squat, curl oder row.');
  else if (db.status === 'ok') {
    inhalt = db.treffer
      .map((e) => `<div class="row">
          ${slot(bildUrl(e.id, 0), FARBE, e.name[0])}
          <div class="grow"><b>${esc(e.name)}</b><div class="hint">${esc(gruppeVon(e))} · ${esc(geraetDe(e.equipment))} · ${esc(muskelnDe(e.primaryMuscles))}</div></div>
          ${imPool.has(e.id)
            ? '<span class="tag-mini">im Pool</span>'
            : `<button class="icon add" type="button" data-action="db-add" data-id="${esc(e.id)}" aria-label="${esc(e.name)} zum Pool hinzufügen">+</button>`}
        </div>`)
      .join('');
  }
  return `<form class="card" data-form="db-suche">
    <span class="label">Aus der Übungsdatenbank holen · über 800 Übungen mit Fotos</span>
    <div class="grid2">
      <label class="field">Suche (englisch)<input name="text" value="${esc(db.text)}" placeholder="z. B. squat, row, press"></label>
      <label class="field">Muskelgruppe<select name="gruppe"><option value="">Alle</option>${MUSKELGRUPPEN.map((g) => `<option ${g === db.gruppe ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
    </div>
    <button class="btn ghost" type="submit">In der Datenbank suchen</button>
    ${inhalt}
  </form>`;
}

export function viewUebungen() {
  const alle = pool();
  const gym = aktiverGym();
  const imPlan = new Set(blockInfo().blockPlan.map((p) => p.uebungId));
  const eigene = alle.filter((u) => !u.dbId && !SEED_IDS.has(u.id)).length;
  const liste = [...alle].filter(passt).sort((a, b) => Number(imPlan.has(b.id)) - Number(imPlan.has(a.id)) || a.name.localeCompare(b.name));
  const chips = ['', ...MUSKELGRUPPEN]
    .map((g) => `<button type="button" class="chip ${filter.gruppe === g ? 'on' : ''}" data-action="pool-gruppe" data-val="${esc(g)}">${esc(g || 'Alle')}</button>`)
    .join('');
  const karten = liste
    .map((u) => {
      const tags = [
        imPlan.has(u.id) ? '<span class="pill">Im Plan</span>' : '',
        !u.dbId && !SEED_IDS.has(u.id) ? '<span class="pill">Eigen</span>' : '',
        !hatGeraet(u, gym) ? '<span class="pill grau">Gerät fehlt</span>' : '',
      ].join('');
      return `<a class="uebung-karte" href="#/uebung/${esc(u.id)}">
        ${vorschau(u, true)}
        <span class="grow"><b>${esc(u.name)}</b><span class="hint">${esc(u.muskeln || u.gruppe)} · ${esc(u.geraet)}</span></span>
        <span class="pills">${tags}</span>
      </a>`;
    })
    .join('');
  return `${kopf('Übungspool', 'Übungen', `${alle.length} im Pool · ${eigene} eigene · Geräte: ${gym.name}`, FARBE)}
    ${fitnessNav('uebungen')}
    <form class="suche" data-form="pool-filter">
      <label class="label" for="pool-suche">Suchen</label>
      <div class="suchfeld"><span aria-hidden="true">⌕</span><input id="pool-suche" name="text" type="search" value="${esc(filter.text)}" placeholder="Übung, Muskel oder Gerät" enterkeyhint="search"></div>
    </form>
    <div class="chips" style="--c:${FARBE}">${chips}</div>
    ${karten || `<section class="card">${leer('Keine Übung passt zu deiner Suche. Unten kannst du in der Datenbank suchen.')}</section>`}
    ${dbKarte()}
    <details class="card">
      <summary class="label">＋ Eigene Übung erfassen</summary>
      <form data-form="uebung-neu" class="stack">
        <label class="field">Name<input name="name" required></label>
        <div class="grid2">
          <label class="field">Muskelgruppe<select name="gruppe">${MUSKELGRUPPEN.map((g) => `<option>${g}</option>`).join('')}</select></label>
          <label class="field">Typ<select name="typ">${TYPEN.map((t) => `<option ${t === 'Zusatz' ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label class="field">Gerät<input name="geraet" value="Langhantel"></label>
          <label class="field">MET<input name="met" type="number" step="0.5" value="5"></label>
          <label class="field">Schritt kg<input name="schritt" type="number" step="0.25" value="2.5"></label>
          <label class="field">Foto (Link)<input name="bild" placeholder="assets/uebungen/name.jpg"></label>
        </div>
        <button class="btn" type="submit">Übung speichern</button>
      </form>
    </details>`;
}

function liste(text) {
  return String(text || '').split(/\n|,/).map((x) => x.trim()).filter(Boolean);
}

export function viewUebung(id) {
  const u = pool().find((x) => x.id === id);
  if (!u) {
    return `${kopf('Fitness · Übung', 'Nicht gefunden', '', FARBE)}
      ${fitnessNav('uebungen')}
      <a class="link" href="#/uebungen">← zum Übungs-Pool</a>`;
  }
  const schritte = String(u.anleitung || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const fotos = u.bild
    ? `<div class="foto-paar">
        <figure class="foto"><img src="${esc(u.bild)}" alt="${esc(u.name)}, Startposition" loading="lazy"><figcaption>1 · Start</figcaption></figure>
        ${u.bild2 ? `<figure class="foto"><img src="${esc(u.bild2)}" alt="${esc(u.name)}, Endposition" loading="lazy"><figcaption>2 · Ende</figcaption></figure>` : ''}
      </div>`
    : `<section class="card">${leer('Noch kein Foto. Unten kannst du einen Bild-Link eintragen.')}</section>`;
  const chips = [
    ...liste(u.muskeln).map((m) => `<span class="chip on">${esc(m)}</span>`),
    ...liste(u.muskeln2).map((m) => `<span class="chip">${esc(m)}</span>`),
  ];
  const anleitung = schritte.length
    ? `<ol class="schritte">${schritte.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`
    : leer('Keine Anleitung hinterlegt.');
  const sprache = u.sprache === 'en' ? leer('Anleitung auf Englisch aus der Datenbank.') : '';
  const quelle = u.dbId
    ? `<p class="hint">Fotos und Anleitung: <a href="${DB_QUELLE}" target="_blank" rel="noopener">Free Exercise DB</a> (gemeinfrei).</p>`
    : '';
  return `${kopf('Übung · aus dem Pool', u.name, `${u.geraet} · ${u.gruppe} · ${u.typ}`, FARBE)}
    ${fitnessNav('uebungen')}
    ${fotos}
    ${chips.length ? `<section class="card"><span class="label">Muskeln · Hauptmuskel orange</span><div class="chips" style="--c:${FARBE}">${chips.join('')}</div></section>` : ''}
    <section class="card"><span class="label">So geht's</span>${anleitung}${sprache}${quelle}</section>
    <form class="card" data-form="uebung-bearbeiten">
      <span class="label">Bearbeiten</span>
      <input type="hidden" name="id" value="${esc(u.id)}">
      <label class="field">Name<input name="name" required value="${esc(u.name)}"></label>
      <div class="grid2">
        <label class="field">Muskelgruppe<select name="gruppe">${MUSKELGRUPPEN.map((g) => `<option ${g === u.gruppe ? 'selected' : ''}>${g}</option>`).join('')}</select></label>
        <label class="field">Typ<select name="typ">${TYPEN.map((t) => `<option ${t === u.typ ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <label class="field">Eigenes Foto (Link)<input name="bild" value="${esc(u.bild)}"></label>
      <button class="btn ghost" type="submit">Speichern</button>
      <p class="hint">Der Coach nimmt beim nächsten Block Übungen vom Typ «Zusatz», passend zur Muskelgruppe.</p>
    </form>
    <button class="link-btn danger" type="button" data-action="uebung-del" data-id="${esc(u.id)}">Aus dem Pool entfernen</button>`;
}

// Beim Start: ältere Pool-Einträge um Fotos und Anleitung aus den Startdaten ergänzen.
export async function uebungenAuffrischen() {
  const zeilen = ergaenzeUebungen(pool(), UEBUNGEN);
  if (zeilen.length) await store.speichernViele('uebungen', zeilen);
  return zeilen.length;
}

function slug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const aktionen = {
  async 'pool-gruppe'(el) {
    filter.gruppe = el.dataset.val || '';
    store.aktualisieren();
  },

  async 'uebung-del'(el) {
    const u = pool().find((x) => x.id === el.dataset.id);
    if (!u) return;
    if (blockInfo().blockPlan.some((p) => p.uebungId === u.id) && !confirm(`${u.name} ist im aktuellen Plan. Trotzdem entfernen?`)) return;
    await store.entfernen('uebungen', u.id);
    location.hash = '#/uebungen';
    toast('Übung entfernt');
  },

  async 'db-add'(el) {
    const alle = await ladeDatenbank();
    const e = alle.find((x) => x.id === el.dataset.id);
    if (!e) throw new Error('Übung nicht mehr in der Datenbank');
    if (pool().some((u) => u.dbId === e.id)) {
      toast('Schon im Pool');
      return;
    }
    await store.speichern('uebungen', ausDatenbank(e));
    toast(`${e.name} ist im Pool. Den Namen kannst du in der Übung ändern.`);
  },
};

export const formulare = {
  async 'pool-filter'(form) {
    filter.text = String(new FormData(form).get('text') || '').trim();
    store.aktualisieren();
  },

  async 'db-suche'(form) {
    const f = new FormData(form);
    db.text = String(f.get('text') || '').trim();
    db.gruppe = String(f.get('gruppe') || '');
    db.status = 'laedt';
    store.aktualisieren();
    try {
      const alle = await ladeDatenbank();
      db.treffer = suche(alle, db.text, db.gruppe, 20);
      db.status = 'ok';
    } catch (err) {
      db.status = 'fehler';
      db.fehler = err.message;
    }
    store.aktualisieren();
  },

  async 'uebung-bearbeiten'(form) {
    const f = new FormData(form);
    const u = pool().find((x) => x.id === f.get('id'));
    if (!u) throw new Error('Übung nicht gefunden');
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte einen Namen eintragen');
    const bild = String(f.get('bild') || '').trim();
    await store.speichern('uebungen', {
      ...u,
      name,
      gruppe: String(f.get('gruppe')),
      typ: String(f.get('typ')),
      bild,
      bild2: bild === u.bild ? u.bild2 || '' : '',
    });
    toast('Übung gespeichert');
  },

  async 'uebung-neu'(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte einen Namen eintragen');
    await store.speichern('uebungen', {
      id: `${slug(name) || 'uebung'}-${Date.now().toString(36).slice(-4)}`,
      name,
      gruppe: String(f.get('gruppe')),
      typ: String(f.get('typ')),
      geraet: String(f.get('geraet') || ''),
      met: Number(f.get('met')) || 3,
      schritt: Number(f.get('schritt')) || 0,
      bild: String(f.get('bild') || '').trim(),
      bild2: '',
      muskeln: '',
      muskeln2: '',
      anleitung: '',
    });
    form.reset();
    toast('Übung im Pool gespeichert');
  },
};
