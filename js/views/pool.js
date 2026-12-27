// Übungspool: alle gezeichneten Übungen und deine eigenen, Suche, Muskelgruppen, Detailansicht mit "Zum Plan hinzufügen".
import * as store from '../store.js';
import { zahl, kcalUebung, aktuellesGewicht } from '../logic.js';
import { esc, toast } from '../ui.js';
import { GRUPPEN, GERAETE, ARTEN } from '../seed.js';
import { alleUebungen, uebungNachId, suche, QUELLE } from '../uebungsdb.js';
import * as plan from '../plan.js';
import { kg, icon, daumen, zeichnung } from './fit.js';

const SCHRITT_ANZEIGE = 30;
const filter = { text: '', gruppe: '' };
let anzahl = SCHRITT_ANZEIGE;
let kontext = ''; // Plan, zu dem gerade Übungen hinzugefügt werden

function karte(u, imPlan) {
  const knopf = kontext
    ? imPlan
      ? `<span class="karte-knopf an" aria-label="Im Plan">${icon('haken', 18)}</span>`
      : `<button class="karte-knopf" type="button" data-action="pool-plus" data-id="${esc(u.id)}" aria-label="${esc(u.name)} zum Plan hinzufügen">${icon('plus', 18)}</button>`
    : '';
  return `<div class="ue-karte ${imPlan ? 'im-plan' : ''}">
    <a class="ue-link" href="#/uebung/${esc(u.id)}">
      <span class="ue-bild">${u.bilder && u.bilder.length ? `<img src="${esc(u.bilder[u.bilder.length - 1])}" alt="" loading="lazy">` : `<span class="ue-buchstabe" aria-hidden="true">${esc(u.name[0])}</span>`}</span>
      <b>${esc(u.name)}</b>
      <span class="ue-meta"><span class="label">${esc((u.gruppe || '').toUpperCase())}</span>${imPlan ? '<span class="label akzent">IM PLAN</span>' : u.eigen ? '<span class="label akzent">EIGENE</span>' : ''}</span>
    </a>
    ${knopf}
  </div>`;
}

export function viewUebungen(planId = '') {
  if (planId !== kontext) anzahl = SCHRITT_ANZEIGE;
  kontext = plan.planVon(planId) ? planId : '';
  const alle = alleUebungen();
  const treffer = suche(alle, filter.text, filter.gruppe);
  const imPlan = new Set(kontext ? plan.zeilenVon(kontext).map((z) => z.uebungId) : []);
  const p = kontext ? plan.planVon(kontext) : null;
  const eigene = alle.filter((u) => u.eigen).length;

  const chips = ['', ...GRUPPEN, 'Eigene']
    .map((g) => `<button class="chip ${filter.gruppe === g ? 'an' : ''}" type="button" data-action="pool-gruppe" data-wert="${esc(g)}" aria-pressed="${filter.gruppe === g}">${esc((g || 'Alle').toUpperCase())}</button>`)
    .join('');

  const banner = p
    ? `<div class="card kontext ecken akzent">
        <span class="label">HINZUFÜGEN ZU</span>
        <div class="kv"><b class="plan-name">${esc(p.name)}</b><a class="btn klein" href="#/plan/${esc(p.id)}">FERTIG ${icon('haken', 16)}</a></div>
        <span class="hint">${imPlan.size} ${imPlan.size === 1 ? 'Übung' : 'Übungen'} im Plan. Tippe auf +, um eine Übung hinzuzufügen: Grundübungen mit 3 × 5, alle anderen mit 3 × 10. Ändern kannst du das danach im Plan.</span>
      </div>`
    : '';

  return `<header class="head">
      <span class="kicker">// ÜBUNGEN</span>
      <h1>Übungspool</h1>
      <span class="sub">${alle.length} ÜBUNGEN · ${alle.length - eigene} GEZEICHNET${eigene ? ` · ${eigene} EIGENE` : ''}</span>
    </header>
    ${banner}
    <label class="suchfeld">${icon('lupe', 18)}<input id="pool-suche" type="search" value="${esc(filter.text)}" placeholder="Suchen, z. B. Kniebeuge oder Bizeps" data-input="pool-suche" aria-label="Übung suchen" autocomplete="off"></label>
    <div class="chips" role="group" aria-label="Muskelgruppe">${chips}</div>
    ${treffer.length
      ? `<div class="raster">${treffer.slice(0, anzahl).map((u) => karte(u, imPlan.has(u.id))).join('')}</div>
         ${treffer.length > anzahl ? `<button class="btn ghost" type="button" data-action="pool-mehr">NOCH ${treffer.length - anzahl} ZEIGEN</button>` : ''}`
      : '<section class="card"><p class="hint">Keine Übung gefunden. Versuch ein anderes Wort oder erfasse unten eine eigene Übung.</p></section>'}
    <details class="card">
      <summary class="label">EIGENE ÜBUNG ERFASSEN ${icon('plus', 16)}</summary>
      <form class="stack" data-form="uebung-eigen">
        <label class="field">Name<input name="name" required maxlength="60" placeholder="z. B. Hip Thrust an der Maschine"></label>
        <div class="grid2">
          <label class="field">Muskelgruppe<select name="gruppe">${GRUPPEN.map((g) => `<option>${esc(g)}</option>`).join('')}</select></label>
          <label class="field">Gerät<select name="geraet">${GERAETE.map((g) => `<option>${esc(g)}</option>`).join('')}</select></label>
        </div>
        <label class="field">Art<select name="art">${ARTEN.map((a) => `<option>${esc(a)}</option>`).join('')}</select></label>
        <button class="btn" type="submit">ÜBUNG SPEICHERN</button>
      </form>
    </details>
    <p class="fuss">${esc(QUELLE)}</p>`;
}

export function viewUebung(id) {
  const u = uebungNachId(id);
  if (!u) {
    return `<header class="head"><span class="kicker">// ÜBUNG</span><h1>Nicht gefunden</h1></header>
      <section class="card"><p class="hint">Diese Übung gibt es nicht (mehr).</p><a class="btn" href="#/uebungen">ZUM POOL</a></section>`;
  }
  const liste = plan.plaene();
  const vorwahl = kontext && liste.some((p) => p.id === kontext) ? kontext : '';
  const standardWdh = u.art === 'Grundübung' ? 5 : 10;
  const a = aktuellesGewicht(u.id, store.alle('training'));
  const zurueck = kontext ? `#/uebungen/${kontext}` : '#/uebungen';
  const proSatz = kcalUebung(u, 1, kg());

  const muskeln = [
    u.muskeln && u.muskeln.length ? `<span class="chip an statisch">${u.muskeln.map(esc).join(' · ')}</span>` : '',
    ...(u.muskeln2 || []).map((m) => `<span class="chip statisch">${esc(m)}</span>`),
  ].join('');

  return `<header class="head">
      <a class="zurueck-text" href="${zurueck}">${icon('links', 18)} ÜBUNGEN</a>
      <span class="kicker">// ${esc([u.gruppe, u.geraet].filter(Boolean).join(' · ').toUpperCase())}</span>
      <h1>${esc(u.name)}</h1>
      <span class="sub">${esc(u.en ? `${u.en.toUpperCase()} · ` : '')}${esc((u.art || '').toUpperCase())}</span>
    </header>
    ${zeichnung(u)}
    <section class="card kcal-karte">
      <span class="label">KALORIEN · SCHÄTZUNG</span>
      <div class="woche kompakt">
        <div><b>≈ ${esc(zahl(proSatz, 0))}</b><span class="label">KCAL PRO SATZ</span></div>
        <div><b>≈ ${esc(zahl(kcalUebung(u, 3, kg()), 0))}</b><span class="label">BEI 3 SÄTZEN</span></div>
        <div><b>${esc(zahl(u.met, 1))}</b><span class="label">MET</span></div>
      </div>
      <p class="hint">Gerechnet mit deinem Körpergewicht von ${esc(zahl(kg()))} kg und rund 2,5 Minuten pro Satz inklusive Pause. Dein Gewicht trägst du auf der Home-Seite ein.</p>
    </section>
    ${a ? `<a class="card verlauf-link" href="#/verlauf/${esc(u.id)}"><span class="grow"><span class="label">DEIN VERLAUF</span><b>Aktuell ${esc(zahl(a.kg))} kg · Bestwert ${esc(zahl(a.best))} kg</b></span>${icon('kurve')}</a>` : ''}
    <form class="card stack ecken akzent" data-form="uebung-hinzu">
      <span class="label">ZUM PLAN HINZUFÜGEN</span>
      <input type="hidden" name="uebungId" value="${esc(u.id)}">
      <label class="field">Plan<select name="planId">
        ${liste.map((p) => `<option value="${esc(p.id)}" ${p.id === vorwahl ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
        <option value="neu" ${liste.length ? '' : 'selected'}>＋ Neuer Plan</option>
      </select></label>
      <div class="grid2">
        <label class="field">Sätze<input name="saetze" type="number" inputmode="numeric" min="1" max="10" value="3"></label>
        <label class="field">Wiederholungen<input name="wdh" type="number" inputmode="numeric" min="1" max="50" value="${standardWdh}"></label>
      </div>
      <button class="btn" type="submit">HINZUFÜGEN ${icon('plus', 18)}</button>
    </form>
    ${muskeln ? `<section class="card"><span class="label">MUSKELN · HAUPTMUSKEL HELL</span><div class="chips umbruch">${muskeln}</div></section>` : ''}
    ${u.anleitung && u.anleitung.length
      ? `<section class="card"><span class="label">SO GEHT'S · ANLEITUNG AUF ENGLISCH</span><ol class="anleitung">${u.anleitung.map((s) => `<li>${esc(s)}</li>`).join('')}</ol></section>`
      : ''}
    ${u.eigen ? `<button class="link gefahr" type="button" data-action="uebung-eigen-weg" data-id="${esc(u.id)}">EIGENE ÜBUNG LÖSCHEN</button>` : `<p class="fuss">${esc(QUELLE)}</p>`}`;
}

export const aktionen = {
  async 'pool-gruppe'(el) {
    filter.gruppe = el.dataset.wert || '';
    anzahl = SCHRITT_ANZEIGE;
    store.aktualisieren();
  },

  async 'pool-suche'(el) {
    filter.text = el.value;
    anzahl = SCHRITT_ANZEIGE;
    store.aktualisieren();
  },

  async 'pool-mehr'() {
    anzahl += SCHRITT_ANZEIGE;
    store.aktualisieren();
  },

  async 'pool-plus'(el) {
    if (!kontext) return;
    const u = uebungNachId(el.dataset.id);
    if (!u) return;
    await plan.uebungHinzufuegen(kontext, u.id, 3, u.art === 'Grundübung' ? 5 : 10);
    toast(`${u.name} hinzugefügt`);
  },

  async 'uebung-eigen-weg'(el) {
    const u = uebungNachId(el.dataset.id);
    if (!u || !u.eigen) return;
    const inPlaenen = store.alle('plan').filter((z) => z.uebungId === u.id);
    if (!confirm(`«${u.name}» löschen?${inPlaenen.length ? ` Sie wird aus ${inPlaenen.length} Plan-Zeile(n) entfernt.` : ''}`)) return;
    for (const z of inPlaenen) await store.entfernen('plan', z.id);
    await store.entfernen('uebungen', u.id);
    location.hash = '#/uebungen';
    toast('Übung gelöscht');
  },
};

export const formulare = {
  async 'uebung-hinzu'(form) {
    const f = new FormData(form);
    const u = uebungNachId(String(f.get('uebungId')));
    if (!u) throw new Error('Übung nicht gefunden');
    let planId = String(f.get('planId') || 'neu');
    if (planId === 'neu') planId = (await plan.neuerPlan()).id;
    await plan.uebungHinzufuegen(planId, u.id, f.get('saetze'), f.get('wdh'));
    const p = plan.planVon(planId);
    toast(`${u.name} ist jetzt in «${p.name}»`);
    location.hash = kontext === planId ? `#/uebungen/${planId}` : `#/plan/${planId}`;
  },

  async 'uebung-eigen'(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte einen Namen eingeben');
    const geraet = String(f.get('geraet'));
    const art = String(f.get('art'));
    const met = art === 'Grundübung' ? 5 : art === 'Ausdauer' ? 7 : 3.5;
    const schritt = { Langhantel: 2.5, Kurzhantel: 2, Kabelzug: 2.5, Maschine: 5, Multipresse: 2.5, Kettlebell: 4 }[geraet] || 0;
    const slug = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30);
    const u = await store.speichern('uebungen', {
      id: `eigen-${slug || 'uebung'}-${Date.now().toString(36)}`,
      name,
      gruppe: String(f.get('gruppe')),
      geraet,
      art,
      met,
      schritt,
      eigen: true,
    });
    form.reset();
    toast(`${name} gespeichert`);
    location.hash = `#/uebung/${u.id}`;
  },
};
