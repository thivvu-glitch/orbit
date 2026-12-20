// Übungs-Pool: alle Übungen aus der Datenbank, eigene Übungen, Suche und Detailansicht.
import * as store from '../store.js';
import { MUSKELGRUPPEN, TYPEN, ALTE_UEBUNGEN, VORLAGE } from '../seed.js';
import { ladeDatenbank, datenbankPool, dbId2Id, DB_BASIS, DB_QUELLE } from '../uebungsdb.js';
import { baueBlock } from '../logic.js';
import { kopf, esc, leer, toast } from '../ui.js';
import { FARBE, pool, uebungNachId, blockInfo, aktiverGym, hatGeraet, fitnessNav, vorschau } from './fit.js';

const BLOCK_START = new Date(2027, 0, 1);
const ANZEIGE = 60;

// Zustand nur im Speicher: Filter im Pool
const filter = { text: '', gruppe: '' };

function passt(u) {
  if (filter.gruppe && u.gruppe !== filter.gruppe) return false;
  const woerter = filter.text.toLowerCase().split(/\s+/).filter(Boolean);
  const heu = `${u.name} ${u.gruppe} ${u.geraet} ${u.muskeln || ''} ${u.muskeln2 || ''}`.toLowerCase();
  return woerter.every((w) => heu.includes(w));
}

function slug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function liste(text) {
  return String(text || '').split(/\n|,/).map((x) => x.trim()).filter(Boolean);
}

export function viewUebungen() {
  const alle = pool();
  const gym = aktiverGym();
  const imPlan = new Set(blockInfo().blockPlan.map((p) => p.uebungId));
  const treffer = alle
    .filter(passt)
    .sort((a, b) => Number(imPlan.has(b.id)) - Number(imPlan.has(a.id)) || a.name.localeCompare(b.name));
  const chips = ['', ...MUSKELGRUPPEN]
    .map((g) => `<button type="button" class="chip ${filter.gruppe === g ? 'on' : ''}" data-action="pool-gruppe" data-val="${esc(g)}">${esc(g || 'Alle')}</button>`)
    .join('');
  const karten = treffer
    .slice(0, ANZEIGE)
    .map((u) => {
      const tags = [
        imPlan.has(u.id) ? '<span class="pill">Im Plan</span>' : '',
        !u.dbId ? '<span class="pill">Eigen</span>' : '',
        !hatGeraet(u, gym) ? '<span class="pill grau">Gerät fehlt</span>' : '',
      ].join('');
      return `<a class="uebung-karte" href="#/uebung/${esc(u.id)}">
        ${vorschau(u, true)}
        <span class="grow"><b>${esc(u.name)}</b><span class="hint">${esc(u.muskeln || u.gruppe)} · ${esc(u.geraet)}</span></span>
        <span class="pills">${tags}</span>
      </a>`;
    })
    .join('');
  const mehr = treffer.length > ANZEIGE
    ? `<p class="hint">Noch ${treffer.length - ANZEIGE} passende. Such nach einem Namen, um sie einzugrenzen.</p>`
    : '';
  const leerText = alle.length
    ? 'Keine Übung passt zu deiner Suche. Suche auf Englisch, z. B. squat, row oder press.'
    : 'Die Übungsdatenbank ist noch nicht geladen. Bitte einmal mit Netz öffnen.';
  return `${kopf('Übungspool', 'Übungen', `${alle.length} verfügbar · Geräte: ${gym.name}`, FARBE)}
    ${fitnessNav('uebungen')}
    <form class="suche" data-form="pool-filter">
      <label class="label" for="pool-suche">Suchen</label>
      <div class="suchfeld"><span aria-hidden="true">⌕</span><input id="pool-suche" name="text" type="search" value="${esc(filter.text)}" placeholder="squat, row, press oder Muskel" enterkeyhint="search"></div>
    </form>
    <div class="chips" style="--c:${FARBE}">${chips}</div>
    ${karten ? `<div class="stack">${karten}</div>` : `<section class="card">${leer(leerText)}</section>`}
    ${mehr}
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

export function viewUebung(id) {
  const u = uebungNachId(id);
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
    ? `<p class="hint">Name, Fotos und Anleitung: <a href="${DB_QUELLE}" target="_blank" rel="noopener">Free Exercise DB</a> (gemeinfrei).</p>`
    : '';
  const bearbeiten = u.dbId
    ? `<form class="card" data-form="uebung-bild">
        <span class="label">Eigenes Foto</span>
        <input type="hidden" name="id" value="${esc(u.id)}">
        <label class="field">Bild-Link (leer lassen = Foto aus der Datenbank)<input name="bild" value="${esc(u.bild && !u.bild.startsWith(DB_BASIS) ? u.bild : '')}" placeholder="assets/uebungen/name.jpg"></label>
        <button class="btn ghost" type="submit">Speichern</button>
      </form>`
    : `<form class="card" data-form="uebung-bearbeiten">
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
  return `${kopf('Übung · aus dem Pool', u.name, `${u.geraet} · ${u.gruppe} · ${u.typ}`, FARBE)}
    ${fitnessNav('uebungen')}
    ${fotos}
    ${chips.length ? `<section class="card"><span class="label">Muskeln · Hauptmuskel orange</span><div class="chips" style="--c:${FARBE}">${chips.join('')}</div></section>` : ''}
    <section class="card"><span class="label">So geht's</span>${anleitung}${sprache}${quelle}</section>
    ${bearbeiten}`;
}

// Beim Start: Datenbank laden (oder den Zwischenspeicher nehmen), Einträge aus früheren Versionen
// umstellen und, falls noch kein Plan da ist, den ersten Block bauen.
export async function datenVorbereiten() {
  await ladeDatenbank();
  return aufbereiten();
}

// Umstellen und Planbauen, wenn die Datenbank schon geladen ist (auch für Tests).
export async function aufbereiten() {
  // 1. Alte Startübungen: Id auf die Datenbank umstellen, Daten aus der Datenbank nicht mehr speichern
  const umbenennen = new Map(
    Object.entries(ALTE_UEBUNGEN).map(([alt, dbId]) => [alt, dbId ? dbId2Id(dbId) : null])
  );
  for (const u of store.alle('uebungen')) {
    if (u.dbId) {
      const neu = dbId2Id(u.dbId);
      const eigenesBild = u.bild && !u.bild.startsWith(DB_BASIS) ? u.bild : '';
      if (eigenesBild) await store.speichern('uebungen', { id: neu, dbId: u.dbId, bild: eigenesBild, bild2: '' });
      if (!eigenesBild || u.id !== neu) await store.entfernen('uebungen', u.id);
    } else if (umbenennen.has(u.id) && !umbenennen.get(u.id)) {
      await store.entfernen('uebungen', u.id);
    }
  }
  for (const coll of ['plan', 'training']) {
    const zeilen = store
      .alle(coll)
      .filter((r) => umbenennen.get(r.uebungId))
      .map((r) => ({ ...r, uebungId: umbenennen.get(r.uebungId) }));
    if (zeilen.length) await store.speichernViele(coll, zeilen);
  }

  // 2. Ersten Block bauen, wenn noch keiner da ist
  if (!store.alle('plan').length) {
    const zeilen = baueBlock({
      vorlage: VORLAGE,
      pool: pool(),
      training: store.alle('training'),
      blockNr: 1,
      start: BLOCK_START,
    });
    if (zeilen.length) await store.speichernViele('plan', zeilen);
  }
  return true;
}

export const aktionen = {
  async 'pool-gruppe'(el) {
    filter.gruppe = el.dataset.val || '';
    store.aktualisieren();
  },

  async 'uebung-del'(el) {
    const u = store.alle('uebungen').find((x) => x.id === el.dataset.id && !x.dbId);
    if (!u) return;
    if (blockInfo().blockPlan.some((p) => p.uebungId === u.id) && !confirm(`${u.name} ist im aktuellen Plan. Trotzdem entfernen?`)) return;
    await store.entfernen('uebungen', u.id);
    location.hash = '#/uebungen';
    toast('Übung entfernt');
  },
};

export const formulare = {
  async 'pool-filter'(form) {
    filter.text = String(new FormData(form).get('text') || '').trim();
    store.aktualisieren();
  },

  // Bei Datenbank-Übungen ändert man nur das Foto. Leer lassen = Foto aus der Datenbank.
  async 'uebung-bild'(form) {
    const f = new FormData(form);
    const id = String(f.get('id'));
    const u = uebungNachId(id);
    if (!u || !u.dbId) throw new Error('Übung nicht gefunden');
    const bild = String(f.get('bild') || '').trim();
    if (bild) {
      await store.speichern('uebungen', { id, dbId: u.dbId, bild, bild2: '' });
    } else {
      await store.entfernen('uebungen', id);
    }
    toast('Foto gespeichert');
  },

  async 'uebung-bearbeiten'(form) {
    const f = new FormData(form);
    const u = store.alle('uebungen').find((x) => x.id === f.get('id') && !x.dbId);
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
