// Einkauf: Liste nach Laden, Schnell-Hinzufügen, Abhaken.
import * as store from '../store.js';
import { kopf, esc, leer, toast } from '../ui.js';
import { EINKAUF_OFT, LADEN } from '../seed.js';

const FARBE = '#A78BFA';
let filter = 'alle';

export function viewEinkauf() {
  const alleItems = store.alle('einkauf');
  const offen = alleItems.filter((e) => !e.erledigt).length;
  const erledigt = alleItems.length - offen;
  const sichtbar = alleItems
    .filter((e) => filter === 'alle' || e.laden === filter)
    .sort((a, b) => Number(a.erledigt) - Number(b.erledigt) || a.name.localeCompare(b.name));

  const filterChips = ['alle', ...LADEN]
    .map(
      (f) => `<button type="button" class="chip ${f === filter ? 'on' : ''}" data-action="laden" data-val="${esc(f)}">${esc(f === 'alle' ? 'Alle' : f)}</button>`
    )
    .join('');

  const liste = sichtbar.length
    ? sichtbar
        .map(
          (e) => `<div class="row">
            <button class="check ${e.erledigt ? 'on' : ''}" type="button" data-action="einkauf-toggle" data-id="${esc(e.id)}" aria-pressed="${!!e.erledigt}" aria-label="${esc(e.name)} ${e.erledigt ? 'zurücksetzen' : 'abhaken'}"></button>
            <div class="grow ${e.erledigt ? 'done' : ''}">
              <b>${esc(e.name)}</b>
              <div class="hint">${esc(e.menge || '')}${e.menge ? ' · ' : ''}${esc(e.laden)}</div>
            </div>
            <button class="icon" type="button" data-action="einkauf-del" data-id="${esc(e.id)}" aria-label="${esc(e.name)} löschen">×</button>
          </div>`
        )
        .join('')
    : leer('Nichts auf der Liste.');

  return `${kopf('EINKAUF', 'Einkaufsliste', `${offen} offen · ${erledigt} erledigt`, FARBE)}
    <div class="chips">${filterChips}</div>
    <section class="card">${liste}</section>
    <section class="card">
      <span class="label">Oft gekauft · antippen zum Hinzufügen</span>
      <div class="chips">${EINKAUF_OFT.map((n) => `<button type="button" class="chip chip-line" data-action="einkauf-quick" data-val="${esc(n)}">${esc(n)}</button>`).join('')}</div>
    </section>
    <form class="card" data-form="einkauf-neu">
      <span class="label">Artikel hinzufügen</span>
      <label class="field">Artikel<input name="name" required></label>
      <div class="grid2">
        <label class="field">Menge<input name="menge" placeholder="z. B. 500 g"></label>
        <label class="field">Laden<select name="laden">${LADEN.map((l) => `<option>${esc(l)}</option>`).join('')}</select></label>
      </div>
      <button class="btn" type="submit">Hinzufügen</button>
    </form>
    ${erledigt ? `<button class="btn ghost" type="button" data-action="einkauf-clear">${erledigt} erledigte entfernen</button>` : ''}`;
}

async function hinzufuegen(name, menge = '', laden = 'Supermarkt') {
  await store.speichern('einkauf', { name, menge, laden, erledigt: false });
}

export const aktionen = {
  async laden(el) {
    filter = el.dataset.val;
    store.aktualisieren();
  },

  async 'einkauf-toggle'(el) {
    const e = store.alle('einkauf').find((x) => x.id === el.dataset.id);
    if (e) await store.speichern('einkauf', { ...e, erledigt: !e.erledigt });
  },

  async 'einkauf-del'(el) {
    await store.entfernen('einkauf', el.dataset.id);
  },

  async 'einkauf-quick'(el) {
    await hinzufuegen(el.dataset.val);
    toast(`${el.dataset.val} auf die Liste gesetzt`);
  },

  async 'einkauf-clear'() {
    const erledigt = store.alle('einkauf').filter((e) => e.erledigt);
    for (const e of erledigt) await store.entfernen('einkauf', e.id);
    toast('Erledigte Artikel entfernt');
  },
};

export const formulare = {
  async 'einkauf-neu'(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte einen Artikel eintragen');
    await hinzufuegen(name, String(f.get('menge') || '').trim(), String(f.get('laden')));
    form.reset();
    toast('Artikel hinzugefügt');
  },
};
