// Mehr: Körper und Ziel (für den Kalorienverbrauch), Design (Farben, Schrift), Übungen,
// Verbindung zu Google Sheets, Zurücksetzen.
import * as store from '../store.js';
import { kopf, esc, toast } from '../ui.js';
import { zahl } from '../logic.js';
import * as E from '../energie.js';
import { FARBEN, SCHEMATA, GRUENDE, SCHRIFTEN, designVon, hexZuRgb, schriftUrl, sichtbar } from '../farbe.js';
import { alleUebungen } from '../uebungsdb.js';
import { profil, icon } from './fit.js';

const FARBE = '#A4C06D';

const auswahl = (name, optionen, wert) =>
  `<select name="${name}">${optionen.map(([v, t]) => `<option value="${esc(v)}" ${String(wert) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;

function koerperKarte(e, ziel) {
  const p = profil();
  const gu = E.grundumsatz(p);
  const alltag = E.alltagsVerbrauch(p);
  const pz = E.proteinZiel(p.kg);
  return `<form class="card" data-form="einstellungen" id="koerper" ${ziel === 'koerper' ? 'data-ziel' : ''}>
      <span class="label">Körper und Ziel</span>
      <p class="hint">Daraus schätzt Orbit deinen Verbrauch pro Tag und sagt dir auf der Home-Seite, ob deine Kalorien passen. Dein Gewicht kommt aus dem Gewichtsverlauf auf der Home-Seite.</p>
      <label class="field">Ziel${auswahl('ziel', Object.entries(E.ZIELE).map(([id, z]) => [id, z.name]), e.ziel || 'rekomp')}</label>
      <div class="grid2">
        <label class="field">Grösse cm<input name="cm" type="number" inputmode="numeric" min="120" max="230" value="${esc(e.cm || '')}" placeholder="z. B. 178"></label>
        <label class="field">Alter<input name="alter" type="number" inputmode="numeric" min="14" max="100" value="${esc(e.alter || '')}" placeholder="z. B. 30"></label>
        <label class="field">Geschlecht${auswahl('geschlecht', [['m', 'Mann'], ['w', 'Frau']], e.geschlecht || 'm')}</label>
        <label class="field">Alltag ohne Training${auswahl('alltag', Object.entries(E.ALLTAG).map(([id, a]) => [id, a.name]), e.alltag || 'sitzend')}</label>
      </div>
      <details class="mehr-felder" ${e.proteinZiel || e.eigenerBedarf ? 'open' : ''}>
        <summary>Eigene Werte statt Schätzung</summary>
        <div class="grid2">
          <label class="field">Protein-Ziel g<input name="proteinZiel" type="number" inputmode="numeric" step="5" value="${esc(e.proteinZiel || '')}" placeholder="${esc(pz)} (2 g/kg)"></label>
          <label class="field">Bedarf ohne Training<input name="eigenerBedarf" type="number" inputmode="numeric" step="50" value="${esc(e.eigenerBedarf || '')}" placeholder="${alltag ? esc(alltag) : 'kcal'}"></label>
        </div>
      </details>
      ${gu
        ? `<div class="rechnung"><span>Grundumsatz <b>${esc(zahl(gu, 0))}</b> kcal</span><span>Alltag <b>${esc(zahl(alltag, 0))}</b> kcal</span><span>+ Training aus deinen Einheiten</span></div>`
        : '<p class="hint">Trag Grösse und Alter ein, dann rechnet Orbit deinen Verbrauch aus.</p>'}
      <button class="btn" type="submit">Speichern</button>
      <p class="fuss">Schätzung nach Mifflin-St Jeor. Sie liegt bei den meisten Menschen bis etwa 10 % neben dem gemessenen Wert. Wenn dein Gewicht über Wochen anders läuft als erwartet, pass den Bedarf unter «Eigene Werte» an.</p>
    </form>`;
}

function designKarte(e, ziel) {
  const d = designVon(e);
  const vorschauLinks = Object.keys(SCHRIFTEN).map(schriftUrl).filter(Boolean).map((u) => `<link rel="stylesheet" href="${esc(u)}">`).join('');
  const linien = d.linien || d.akzent;
  return `<section class="card design" id="design" ${ziel === 'design' ? 'data-ziel' : ''}>
      ${vorschauLinks}
      <span class="label">Design · Farben und Schrift</span>
      <span class="label leise">FARBSCHEMA</span>
      <div class="schemata">${SCHEMATA.map((x) => {
        const an = sichtbar(x.akzent) === sichtbar(d.akzent) && (x.linien || '') === (d.linien || '') && x.grund === d.grund;
        return `<button class="schema ${an ? 'an' : ''}" type="button" data-action="schema-waehlen" data-wert="${x.id}" aria-pressed="${an}">
          <span class="stil-muster" aria-hidden="true"><i style="background:${x.grund === 'schwarz' ? '#0A0A0A' : '#0C0C08'}"></i><i style="background:${x.linien || x.akzent}"></i><i style="background:${x.akzent}"></i></span>
          <span>${esc(x.name)}</span>
        </button>`;
      }).join('')}</div>

      <span class="label leise">AKZENTFARBE · KNÖPFE, ZAHLEN, KURVEN</span>
      <div class="farben" role="group" aria-label="Akzentfarbe">
        ${FARBEN.map((f) => `<button class="farbe ${sichtbar(f.wert) === sichtbar(d.akzent) ? 'an' : ''}" type="button" data-action="farbe-waehlen" data-feld="akzent" data-wert="${f.wert}" style="--f:${f.wert}" aria-label="${esc(f.name)}" title="${esc(f.name)}"></button>`).join('')}
        <label class="farbe eigene ${FARBEN.some((f) => sichtbar(f.wert) === sichtbar(d.akzent)) ? '' : 'an'}" style="--f:${esc(d.akzent)}" title="Eigene Farbe">${icon('pinsel', 16)}<input class="unsichtbar" type="color" value="${esc(d.akzent.toLowerCase())}" data-change="farbe-eigen" data-feld="akzent" aria-label="Eigene Akzentfarbe"></label>
      </div>

      <span class="label leise">LINIEN UND ZEICHNUNGEN</span>
      <div class="farben" role="group" aria-label="Farbe der Linien und Zeichnungen">
        <button class="chip ${d.linien ? '' : 'an'}" type="button" data-action="farbe-waehlen" data-feld="linien" data-wert="">WIE AKZENT</button>
        ${FARBEN.slice(0, 5).map((f) => `<button class="farbe ${d.linien && sichtbar(f.wert) === sichtbar(d.linien) ? 'an' : ''}" type="button" data-action="farbe-waehlen" data-feld="linien" data-wert="${f.wert}" style="--f:${f.wert}" aria-label="${esc(f.name)}" title="${esc(f.name)}"></button>`).join('')}
        <label class="farbe eigene ${d.linien && !FARBEN.slice(0, 5).some((f) => sichtbar(f.wert) === sichtbar(d.linien)) ? 'an' : ''}" style="--f:${esc(linien)}" title="Eigene Farbe">${icon('pinsel', 16)}<input class="unsichtbar" type="color" value="${esc(linien.toLowerCase())}" data-change="farbe-eigen" data-feld="linien" aria-label="Eigene Linienfarbe"></label>
      </div>

      <span class="label leise">HINTERGRUND</span>
      <div class="chips umbruch">${Object.entries(GRUENDE).map(([id, g]) => `<button class="chip ${d.grund === id ? 'an' : ''}" type="button" data-action="grund-waehlen" data-wert="${id}" title="${esc(g.text)}">${esc(g.name.toUpperCase())}</button>`).join('')}</div>

      <span class="label leise">SCHRIFT</span>
      <div class="schriften">${Object.entries(SCHRIFTEN).map(([id, s]) => `<button class="schrift ${d.schrift === id ? 'an' : ''}" type="button" data-action="schrift-waehlen" data-wert="${id}" aria-pressed="${d.schrift === id}">
        <b style="font-family:${esc(s.anzeige)}">${esc(s.name)} 142,5</b><span class="hint" style="font-family:${esc(s.sans)}">${esc(s.probe)}</span>
      </button>`).join('')}</div>
    </section>`;
}

export function viewEinstellungen(ziel = '') {
  const e = store.getEinstellungen();
  const modus = store.istRemote() ? 'Google Sheets verbunden' : 'Nur lokal auf diesem Gerät';
  const anzahl = alleUebungen().length;
  return `${kopf('MEHR', 'Mehr', modus, FARBE)}
    ${koerperKarte(e, ziel)}
    <section class="card links-karte">
      <span class="label">Training</span>
      <a class="row row-btn" href="#/coach">${icon('kurve')}<span class="grow"><b>Plan-Coach</b><span class="hint">Standortbestimmung und Plan nach deinem Ziel</span></span>${icon('rechts')}</a>
      <a class="row row-btn" href="#/uebungen">${icon('raster')}<span class="grow"><b>Übungspool</b><span class="hint">${esc(anzahl)} Übungen mit Zeichnungen, eigene Übungen</span></span>${icon('rechts')}</a>
      <a class="row row-btn" href="#/verlauf">${icon('kurve')}<span class="grow"><b>Verlauf</b><span class="hint">Gewichte aller Übungen</span></span>${icon('rechts')}</a>
    </section>
    ${designKarte(e, ziel)}
    <form class="card" data-form="einstellungen" id="sheets" ${ziel === 'sheets' ? 'data-ziel' : ''}>
      <span class="label">Google Sheets</span>
      <p class="hint">Die Web-App-URL und der Token stehen nur auf diesem Gerät, nicht im Code. Du findest beide in deinem Apps-Script-Projekt: die URL unter Bereitstellen → Bereitstellungen verwalten, den Token unter Projekteinstellungen → Skripteigenschaften (ALLTAG_TOKEN).</p>
      <label class="field">Web-App-URL<input name="url" type="url" value="${esc(e.url || '')}" placeholder="https://script.google.com/macros/s/…/exec"></label>
      <label class="field">Token<input name="token" type="password" value="${esc(e.token || '')}" autocomplete="off"></label>
      <button class="btn" type="submit">Speichern</button>
    </form>
    <section class="card">
      <span class="label">Verbindung prüfen</span>
      ${store.wartend()
        ? `<p class="hint">${store.wartend()} ${store.wartend() === 1 ? 'Änderung wartet' : 'Änderungen warten'} aufs Netz. Sie gehen automatisch raus, sobald wieder Empfang da ist.</p>
           <button class="btn" type="button" data-action="nachsenden">Jetzt senden</button>`
        : store.istRemote() ? '<p class="hint">Alles ist im Sheet. Ohne Netz merkt sich die App Änderungen und sendet sie später.</p>' : ''}
      <button class="btn ghost" type="button" data-action="testen">Verbindung testen</button>
    </section>
    <section class="card">
      <span class="label">Zurücksetzen</span>
      <p class="hint">Setzt die lokalen Daten auf die Startwerte zurück. Google Sheets bleibt unverändert.</p>
      <button class="btn danger" type="button" data-action="zuruecksetzen">Lokale Daten zurücksetzen</button>
    </section>`;
}

function designAendern(patch) {
  const e = store.getEinstellungen();
  const { stil, ...rest } = e;
  store.setEinstellungen({ ...rest, stil: '', design: { ...designVon(e), ...patch } });
}

export const aktionen = {
  async nachsenden() {
    const fertig = await store.nachsenden();
    toast(fertig ? 'Alles gesendet' : 'Noch kein Netz. Die App versucht es später wieder.', !fertig);
  },

  async 'schema-waehlen'(el) {
    const x = SCHEMATA.find((s) => s.id === el.dataset.wert);
    if (x) designAendern({ akzent: x.akzent, linien: x.linien, grund: x.grund });
  },

  async 'farbe-waehlen'(el) {
    const feld = el.dataset.feld === 'linien' ? 'linien' : 'akzent';
    const wert = el.dataset.wert;
    if (wert && !hexZuRgb(wert)) return;
    designAendern({ [feld]: wert ? wert.toUpperCase() : '' });
  },

  async 'farbe-eigen'(el) {
    const feld = el.dataset.feld === 'linien' ? 'linien' : 'akzent';
    if (!hexZuRgb(el.value)) return;
    designAendern({ [feld]: el.value.toUpperCase() });
  },

  async 'grund-waehlen'(el) {
    if (GRUENDE[el.dataset.wert]) designAendern({ grund: el.dataset.wert });
  },

  async 'schrift-waehlen'(el) {
    if (SCHRIFTEN[el.dataset.wert]) designAendern({ schrift: el.dataset.wert });
  },

  async 'stil-waehlen'(el) {
    // Ältere Knöpfe: Farbstil-Namen von früher
    const x = SCHEMATA.find((s) => s.id === el.dataset.wert);
    if (x) designAendern({ akzent: x.akzent, linien: x.linien, grund: x.grund });
  },

  async testen() {
    const antwort = await store.testen();
    toast(`Verbunden mit „${antwort.name}“`);
  },

  async zuruecksetzen() {
    if (!confirm('Lokale Daten wirklich zurücksetzen?')) return;
    store.zuruecksetzen();
    toast('Startwerte geladen');
  },
};

const ZAHLEN = new Set(['kg', 'cm', 'alter', 'proteinZiel', 'eigenerBedarf']);

export const formulare = {
  async einstellungen(form) {
    const f = new FormData(form);
    const patch = {};
    for (const [key, value] of f.entries()) {
      if (ZAHLEN.has(key)) patch[key] = Number(String(value).replace(',', '.')) || 0;
      else patch[key] = String(value).trim();
    }
    // Felder der anderen Karten nicht überschreiben
    const alt = store.getEinstellungen();
    store.setEinstellungen({ ...alt, ...patch });
    toast('Gespeichert');
    if (patch.url && patch.token) {
      try {
        await store.init();
      } catch (err) {
        toast(`Sheets nicht erreichbar: ${err.message}`, true);
      }
    }
  },
};
