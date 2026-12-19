// Haushalt: Wochen- und Monatsaufgaben, Ausmisten mit Entscheidung.
import * as store from '../store.js';
import { iso, istErledigt } from '../logic.js';
import { kopf, esc, ring, bar, slot, leer, toast } from '../ui.js';

const FARBE = '#2DD4BF';
const ENTSCHEIDUNGEN = [
  { key: 'behalten', label: 'Behalten' },
  { key: 'keller', label: 'Keller' },
  { key: 'weg', label: 'Weg' },
];

function aufgabenListe(bereich) {
  const items = store.alle('haushalt').filter((h) => h.bereich === bereich);
  if (!items.length) return leer('Noch keine Aufgaben.');
  return items
    .map((h) => {
      const erledigt = istErledigt(h, bereich);
      return `<div class="row">
        <button class="check ${erledigt ? 'on' : ''}" type="button" data-action="haus-toggle" data-id="${esc(h.id)}" aria-pressed="${erledigt}" aria-label="${esc(h.name)} ${erledigt ? 'zurücksetzen' : 'erledigt'}"></button>
        <span class="grow ${erledigt ? 'done' : ''}">${esc(h.name)}</span>
        <button class="icon" type="button" data-action="haus-del" data-id="${esc(h.id)}" aria-label="${esc(h.name)} löschen">×</button>
      </div>`;
    })
    .join('');
}

export function viewHaushalt() {
  const haus = store.alle('haushalt');
  const woche = haus.filter((h) => h.bereich === 'woche');
  const wocheErledigt = woche.filter((h) => istErledigt(h, 'woche')).length;
  const prozent = woche.length ? (wocheErledigt / woche.length) * 100 : 0;
  const ausmisten = store.alle('ausmisten');
  const entschieden = ausmisten.filter((a) => a.entscheidung).length;

  const ausmistListe = ausmisten.length
    ? ausmisten
        .map(
          (a) => `<div class="ausmist">
            <div class="ex-head">${slot(a.bild, FARBE, a.name[0])}<div class="grow"><b>${esc(a.name)}</b></div>
              <button class="icon" type="button" data-action="ausmist-del" data-id="${esc(a.id)}" aria-label="${esc(a.name)} löschen">×</button>
            </div>
            <div class="seg">${ENTSCHEIDUNGEN.map(
              (e) => `<button type="button" class="${a.entscheidung === e.key ? 'on' : ''}" data-action="ausmist" data-id="${esc(a.id)}" data-val="${e.key}">${e.label}</button>`
            ).join('')}</div>
          </div>`
        )
        .join('')
    : leer('Noch nichts erfasst. Gegenstand hinzufügen und entscheiden.');

  return `${kopf('HAUSHALT', 'Putzen & Ausmisten', 'Wöchentlich das Wichtige, monatlich gründlich', FARBE)}
    <section class="card hero-row">
      ${ring(prozent, FARBE, `${wocheErledigt}/${woche.length}`, 'Woche')}
      <div class="grow">
        <span class="label"><span class="pulse dot"></span> Roborock</span>
        <p class="hint">Der Saugroboter übernimmt den Boden. „Boden prüfen“ ist nur ein kurzer Blick.</p>
      </div>
      <div class="cube-wrap" aria-hidden="true"><div class="cube">
        <div class="face" style="transform:translateZ(30px)">KELLER</div>
        <div class="face" style="transform:rotateY(180deg) translateZ(30px)"></div>
        <div class="face" style="transform:rotateY(90deg) translateZ(30px)"></div>
        <div class="face" style="transform:rotateY(-90deg) translateZ(30px)"></div>
        <div class="face" style="transform:rotateX(90deg) translateZ(30px)"></div>
        <div class="face" style="transform:rotateX(-90deg) translateZ(30px)"></div>
      </div></div>
    </section>
    <section class="card">
      <span class="label">Wöchentlich · seit Montag</span>
      ${aufgabenListe('woche')}
    </section>
    <section class="card">
      <span class="label">Monatlich · dieser Monat</span>
      ${aufgabenListe('monat')}
    </section>
    <section class="card">
      <span class="label">Ausmisten · ${entschieden} / ${ausmisten.length} entschieden</span>
      ${bar(ausmisten.length ? (entschieden / ausmisten.length) * 100 : 0, FARBE)}
      ${ausmistListe}
    </section>
    <form class="card" data-form="ausmist-neu">
      <span class="label">Gegenstand erfassen</span>
      <label class="field">Name<input name="name" required placeholder="z. B. Winterjacke (alt)"></label>
      <label class="field">Bild<input name="bild" placeholder="optional: Pfad oder Link"></label>
      <button class="btn" type="submit">Hinzufügen</button>
    </form>
    <form class="card" data-form="haus-neu">
      <span class="label">Aufgabe hinzufügen</span>
      <div class="grid2">
        <label class="field">Aufgabe<input name="name" required></label>
        <label class="field">Rhythmus<select name="bereich"><option value="woche">Wöchentlich</option><option value="monat">Monatlich</option></select></label>
      </div>
      <button class="btn ghost" type="submit">Speichern</button>
    </form>`;
}

export const aktionen = {
  async 'haus-toggle'(el) {
    const id = el.dataset.id;
    const h = store.alle('haushalt').find((x) => x.id === id);
    if (!h) return;
    const jetzt = istErledigt(h, h.bereich);
    await store.speichern('haushalt', { ...h, letzte: jetzt ? '' : iso() });
  },

  async 'haus-del'(el) {
    await store.entfernen('haushalt', el.dataset.id);
  },

  async ausmist(el) {
    const a = store.alle('ausmisten').find((x) => x.id === el.dataset.id);
    if (!a) return;
    const neu = a.entscheidung === el.dataset.val ? '' : el.dataset.val;
    await store.speichern('ausmisten', { ...a, entscheidung: neu, datum: iso() });
  },

  async 'ausmist-del'(el) {
    await store.entfernen('ausmisten', el.dataset.id);
  },
};

export const formulare = {
  async 'ausmist-neu'(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte einen Namen eintragen');
    await store.speichern('ausmisten', { name, bild: String(f.get('bild') || '').trim(), entscheidung: '', datum: iso() });
    form.reset();
    toast('Gegenstand erfasst');
  },

  async 'haus-neu'(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte eine Aufgabe eintragen');
    await store.speichern('haushalt', { name, bereich: String(f.get('bereich')), letzte: '' });
    form.reset();
    toast('Aufgabe gespeichert');
  },
};
