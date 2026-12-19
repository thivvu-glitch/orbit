// Organisation: Termine, Aufgaben, Wochenübersicht und Kalender-Export (.ics).
import * as store from '../store.js';
import { iso, wocheTage, WOCHENTAG, ics } from '../logic.js';
import { kopf, esc, leer, toast } from '../ui.js';

const FARBE = '#60A5FA';

function terminListe(datum) {
  const termine = store.alle('termine')
    .filter((t) => t.datum === datum)
    .sort((a, b) => (a.zeit || '').localeCompare(b.zeit || ''));
  if (!termine.length) return leer('Keine Termine.');
  return termine
    .map(
      (t) => `<div class="row">
        <span class="mono term-zeit">${esc(t.zeit || 'ganztags')}</span>
        <span class="grow">${esc(t.titel)}</span>
        <button class="icon" type="button" data-action="termin-del" data-id="${esc(t.id)}" aria-label="${esc(t.titel)} löschen">×</button>
      </div>`
    )
    .join('');
}

export function viewOrga() {
  const heuteIso = iso();
  const tage = wocheTage(new Date());
  const termine = store.alle('termine');
  const aufgaben = store.alle('aufgaben');
  const offeneAufgaben = aufgaben.filter((a) => !a.erledigt).sort((a, b) => (a.faellig || '9').localeCompare(b.faellig || '9'));

  const woche = tage
    .map((d) => {
      const datum = iso(d);
      const anzahl = termine.filter((t) => t.datum === datum).length;
      const istHeute = datum === heuteIso;
      return `<div class="day ${istHeute ? 'today' : ''}">
        <span class="mono">${WOCHENTAG[d.getDay()]}</span>
        <b>${d.getDate()}</b>
        <i class="dots">${anzahl ? '•'.repeat(Math.min(anzahl, 3)) : ''}</i>
      </div>`;
    })
    .join('');

  const aufgabenListe = offeneAufgaben.length
    ? offeneAufgaben
        .map(
          (a) => `<div class="row">
            <button class="check" type="button" data-action="aufgabe-toggle" data-id="${esc(a.id)}" aria-pressed="false" aria-label="${esc(a.titel)} erledigt"></button>
            <div class="grow"><b>${esc(a.titel)}</b><div class="hint">${a.faellig ? `bis ${esc(a.faellig)}` : 'ohne Datum'}${a.bereich ? ` · ${esc(a.bereich)}` : ''}</div></div>
            <button class="icon" type="button" data-action="aufgabe-del" data-id="${esc(a.id)}" aria-label="${esc(a.titel)} löschen">×</button>
          </div>`
        )
        .join('')
    : leer('Keine offenen Aufgaben.');

  return `${kopf('ORGANISATION', 'Termine & Aufgaben', 'Kalender-Export für das iPhone', FARBE)}
    <section class="card">
      <span class="label">Diese Woche</span>
      <div class="week">${woche}</div>
    </section>
    <section class="card">
      <span class="label">Heute</span>
      ${terminListe(heuteIso)}
    </section>
    <form class="card" data-form="termin-neu">
      <span class="label">Termin</span>
      <label class="field">Titel<input name="titel" required></label>
      <div class="grid2">
        <label class="field">Datum<input name="datum" type="date" required value="${heuteIso}"></label>
        <label class="field">Zeit<input name="zeit" type="time" value="18:00"></label>
        <label class="field">Dauer min<input name="dauer" type="number" inputmode="numeric" value="60"></label>
      </div>
      <button class="btn" type="submit">Termin speichern</button>
    </form>
    <section class="card">
      <span class="label">Aufgaben</span>
      ${aufgabenListe}
    </section>
    <form class="card" data-form="aufgabe-neu">
      <span class="label">Aufgabe</span>
      <label class="field">Titel<input name="titel" required></label>
      <div class="grid2">
        <label class="field">Fällig bis<input name="faellig" type="date"></label>
        <label class="field">Bereich<input name="bereich" placeholder="z. B. Fitness"></label>
      </div>
      <button class="btn" type="submit">Aufgabe speichern</button>
    </form>
    <section class="card">
      <span class="label">Kalender</span>
      <p class="hint">Die Datei enthält alle Termine und Aufgaben mit Datum. Auf dem iPhone öffnen und „Zu Kalender hinzufügen“ wählen.</p>
      <button class="btn ghost" type="button" data-action="ics">Kalender-Datei herunterladen</button>
    </section>`;
}

export const aktionen = {
  async 'termin-del'(el) {
    await store.entfernen('termine', el.dataset.id);
  },

  async 'aufgabe-toggle'(el) {
    const a = store.alle('aufgaben').find((x) => x.id === el.dataset.id);
    if (a) await store.speichern('aufgaben', { ...a, erledigt: !a.erledigt });
  },

  async 'aufgabe-del'(el) {
    await store.entfernen('aufgaben', el.dataset.id);
  },

  async ics() {
    const datei = ics(store.alle('termine'), store.alle('aufgaben'));
    const url = URL.createObjectURL(new Blob([datei], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alltag.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  },
};

export const formulare = {
  async 'termin-neu'(form) {
    const f = new FormData(form);
    const titel = String(f.get('titel') || '').trim();
    if (!titel) throw new Error('Bitte einen Titel eintragen');
    await store.speichern('termine', {
      titel,
      datum: String(f.get('datum')),
      zeit: String(f.get('zeit') || ''),
      dauer: Number(f.get('dauer')) || 60,
    });
    form.reset();
    toast('Termin gespeichert');
  },

  async 'aufgabe-neu'(form) {
    const f = new FormData(form);
    const titel = String(f.get('titel') || '').trim();
    if (!titel) throw new Error('Bitte einen Titel eintragen');
    await store.speichern('aufgaben', {
      titel,
      faellig: String(f.get('faellig') || ''),
      bereich: String(f.get('bereich') || '').trim(),
      erledigt: false,
    });
    form.reset();
    toast('Aufgabe gespeichert');
  },
};
