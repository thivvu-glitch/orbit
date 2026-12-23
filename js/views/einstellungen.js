// Mehr: Verbindung zu Google Sheets, Körpergewicht (für die Kalorien beim Training), Kalorien- und Protein-Ziel.
import * as store from '../store.js';
import { kopf, esc, toast } from '../ui.js';

const FARBE = '#A4C06D';

export function viewEinstellungen() {
  const e = store.getEinstellungen();
  const modus = store.istRemote() ? 'Google Sheets verbunden' : 'Nur lokal auf diesem Gerät';
  return `${kopf('MEHR', 'Einstellungen', modus, FARBE)}
    <form class="card" data-form="einstellungen">
      <span class="label">Google Sheets</span>
      <p class="hint">Die Web-App-URL und das Token stehen nur in diesem Browser, nicht im Code. Anleitung in der README.</p>
      <label class="field">Web-App-URL<input name="url" type="url" value="${esc(e.url || '')}" placeholder="https://script.google.com/macros/s/…/exec"></label>
      <label class="field">Token<input name="token" type="password" value="${esc(e.token || '')}" autocomplete="off"></label>
      <button class="btn" type="submit">Speichern</button>
    </form>
    <section class="card">
      <span class="label">Verbindung prüfen</span>
      <button class="btn ghost" type="button" data-action="testen">Verbindung testen</button>
    </section>
    <form class="card" data-form="einstellungen">
      <span class="label">Körper und Ziele</span>
      <p class="hint">Das Körpergewicht braucht die App für die Kalorien beim Training. Kalorien- und Protein-Ziel gelten für die Ernährung.</p>
      <div class="grid2">
        <label class="field">Körpergewicht kg<input name="kg" type="number" step="0.5" value="${esc(e.kg || 83)}"></label>
        <label class="field">Kalorienziel<input name="kcalZiel" type="number" step="50" value="${esc(e.kcalZiel || 2600)}"></label>
        <label class="field">Protein-Ziel g<input name="proteinZiel" type="number" step="5" value="${esc(e.proteinZiel || '')}" placeholder="z. B. 150"></label>
      </div>
      <button class="btn" type="submit">Speichern</button>
    </form>
    <section class="card">
      <span class="label">Zurücksetzen</span>
      <p class="hint">Setzt die lokalen Daten auf die Startwerte zurück. Google Sheets bleibt unverändert.</p>
      <button class="btn danger" type="button" data-action="zuruecksetzen">Lokale Daten zurücksetzen</button>
    </section>`;
}

export const aktionen = {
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

export const formulare = {
  async einstellungen(form) {
    const f = new FormData(form);
    const patch = {};
    for (const [key, value] of f.entries()) {
      if (key === 'kg' || key === 'kcalZiel' || key === 'proteinZiel') patch[key] = Number(value) || 0;
      else patch[key] = String(value).trim();
    }
    // Felder der anderen Karte nicht überschreiben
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
