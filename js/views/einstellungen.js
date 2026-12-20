// Einstellungen: Verbindung zu Google Sheets, Körpergewicht, Kalorienziel.
import * as store from '../store.js';
import { kopf, esc, toast } from '../ui.js';
import { ersterBlockNeu } from '../plan.js';

const FARBE = '#E8F0FF';

export function viewEinstellungen() {
  const e = store.getEinstellungen();
  const modus = store.istRemote() ? 'Google Sheets verbunden' : 'Nur lokal auf diesem Gerät';
  return `${kopf('EINSTELLUNGEN', 'Verbindung', modus, FARBE)}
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
      <span class="label">Werte für die Schätzung</span>
      <div class="grid2">
        <label class="field">Körpergewicht kg<input name="kg" type="number" step="0.5" value="${esc(e.kg || 83)}"></label>
        <label class="field">Kalorienziel<input name="kcalZiel" type="number" step="50" value="${esc(e.kcalZiel || 2600)}"></label>
        <label class="field">Protein-Ziel g<input name="proteinZiel" type="number" step="5" value="${esc(e.proteinZiel || '')}" placeholder="z. B. 150"></label>
      </div>
      <button class="btn" type="submit">Speichern</button>
    </form>
    ${zieleForm(e)}
    <section class="card">
      <span class="label">Zurücksetzen</span>
      <p class="hint">Setzt die lokalen Daten auf die Startwerte zurück. Google Sheets bleibt unverändert.</p>
      <button class="btn danger" type="button" data-action="zuruecksetzen">Lokale Daten zurücksetzen</button>
    </section>`;
}

const SCHWAECHEN = ['Beine', 'Rücken', 'Brust', 'Schulter', 'Arme', 'Core'];
const MINUTEN = [[45, 'bis 45 Min.'], [60, 'etwa 60 Min.'], [90, '90 Min. oder mehr']];

function zieleForm(e) {
  const schwaechen = e.schwaechen || [];
  const minuten = Number(e.minuten) || 60;
  return `<form class="card" data-form="ziele">
    <span class="label">Ziele</span>
    <p class="hint">Ist ein Ziel gesetzt und bewegt sich das Gewicht zu wenig, passt die App das Kalorienziel automatisch an. Hier schaltest du das ab.</p>
    <div class="grid2">
      <label class="field">Zielgewicht kg<input name="zielGewicht" type="number" step="0.5" value="${esc(e.zielGewicht || '')}" placeholder="z. B. 80"></label>
      <label class="field">Ziel Bauchumfang cm<input name="zielBauch" type="number" step="0.5" value="${esc(e.zielBauch || '')}" placeholder="z. B. 85"></label>
    </div>
    <label class="field">Kalorien automatisch anpassen
      <select name="autoKalorien">
        <option value="an" ${e.autoKalorien === 'aus' ? '' : 'selected'}>An</option>
        <option value="aus" ${e.autoKalorien === 'aus' ? 'selected' : ''}>Aus</option>
      </select>
    </label>
    <span class="label">Coach-Fragen</span>
    <p class="hint">Wo sind deine Schwächen? Jede Schwäche bekommt eine Zusatzübung am passenden Trainingstag.</p>
    <div style="display:flex;flex-wrap:wrap;gap:10px 18px;margin:8px 0 14px">${SCHWAECHEN.map((g) => `<label class="geraet-check"><input type="checkbox" name="schwaeche" value="${g}" ${schwaechen.includes(g) ? 'checked' : ''}> ${g}</label>`).join('')}</div>
    <label class="field">Zeit pro Einheit
      <select name="minuten">${MINUTEN.map(([wert, text]) => `<option value="${wert}" ${minuten === wert ? 'selected' : ''}>${text}</option>`).join('')}</select>
    </label>
    <p class="hint">Bei bis 45 Min. kommt nur eine Schwäche dazu.</p>
    <button class="btn" type="submit">Speichern und Plan anpassen</button>
  </form>`;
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
  async ziele(form) {
    const f = new FormData(form);
    const alt = store.getEinstellungen();
    const schwaechen = f.getAll('schwaeche').map(String);
    const minuten = Number(f.get('minuten')) || 60;
    store.setEinstellungen({
      zielGewicht: Number(f.get('zielGewicht')) || 0,
      zielBauch: Number(f.get('zielBauch')) || 0,
      autoKalorien: f.get('autoKalorien') === 'aus' ? 'aus' : 'an',
      schwaechen,
      minuten,
    });
    const coachGeaendert = JSON.stringify([alt.schwaechen || [], Number(alt.minuten) || 60]) !== JSON.stringify([schwaechen, minuten]);
    if (!coachGeaendert) {
      toast('Gespeichert');
      return;
    }
    if (store.alle('training').length) {
      toast('Gespeichert. Die Antworten gelten ab dem nächsten Block.');
      return;
    }
    const n = await ersterBlockNeu();
    toast(n ? 'Gespeichert. Der erste Block ist mit deinen Antworten neu gebaut.' : 'Gespeichert, aber der Plan konnte nicht neu gebaut werden: Übungsdatenbank nicht geladen.', !n);
  },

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
