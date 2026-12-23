// Training: deine Pläne, Statistik (Bankdrücken, Kniebeuge, Kreuzheben), diese Woche.
import * as store from '../store.js';
import { zahl, aktuellesGewicht, gewichtSerie, wochenStatistik, naechsterPlan, zuletztProPlan, zuletztText, kcalUebung, minutenFuer, WOCHENTAG } from '../logic.js';
import { esc, toast } from '../ui.js';
import { BIG3, uebungVon } from '../uebungsdb.js';
import * as plan from '../plan.js';
import { kg, icon, daumen, linie } from './fit.js';
import { ladeSitzung, starte } from './training.js';

function kachel({ id, kurz }) {
  const training = store.alle('training');
  const a = aktuellesGewicht(id, training);
  const serie = gewichtSerie(id, training, 8).map((x) => x.kg);
  const diff = a && a.diff != null
    ? `<small class="${a.diff > 0 ? 'akzent' : ''}">${a.diff > 0 ? '+' : ''}${esc(zahl(a.diff))} kg</small>`
    : `<small>${a ? 'erstes Training' : 'noch keine Daten'}</small>`;
  return `<a class="kachel" href="#/verlauf/${esc(id)}">
    <span class="label">${esc(kurz.toUpperCase())}</span>
    <b>${a ? `${esc(zahl(a.kg))}<span class="einheit"> kg</span>` : '–'}</b>
    ${diff}
    <span class="mini-linie">${linie(serie, { breite: 100, hoehe: 28, achse: false, label: `${kurz}: Verlauf` })}</span>
  </a>`;
}

function planKarte(p, gross, zuletzt) {
  const zeilen = plan.zeilenVon(p.id);
  const uebungen = zeilen.map((z) => uebungVon(z.uebungId));
  const saetze = zeilen.reduce((s, z) => s + (Number(z.saetze) || 0), 0);
  const kcal = zeilen.reduce((s, z, i) => s + kcalUebung(uebungen[i], z.saetze, kg()), 0);
  const meta = `${zeilen.length} ${zeilen.length === 1 ? 'Übung' : 'Übungen'} · ${zuletztText(zuletzt)}`;
  const nr = `PLAN ${plan.nummer(p.id)}`;
  if (!gross) {
    return `<div class="card plan-kompakt">
      <span class="label">${esc(nr)}</span>
      <div class="plan-zeile">
        <a class="plan-link" href="#/plan/${esc(p.id)}"><b class="plan-name">${esc(p.name)}</b><span class="hint">${esc(meta)}</span></a>
        ${zeilen.length ? `<button class="rund" type="button" data-action="training-start" data-id="${esc(p.id)}" aria-label="${esc(p.name)} starten">${icon('play', 18)}</button>` : ''}
      </div>
    </div>`;
  }
  const bilder = uebungen.slice(0, 4).map((u) => daumen(u)).join('');
  const mehr = uebungen.length > 4 ? `<span class="thumb mehr">+${uebungen.length - 4}</span>` : '';
  return `<div class="card plan-gross ecken akzent">
    <div class="kv"><span class="label">${esc(nr)}</span><span class="marke">ALS NÄCHSTES</span></div>
    <a class="plan-link" href="#/plan/${esc(p.id)}">
      <span class="grow"><b class="plan-name gross">${esc(p.name)}</b><span class="hint">${esc(meta)}</span></span>${icon('rechts')}
    </a>
    ${zeilen.length
      ? `<div class="daumen-reihe">${bilder}${mehr}</div>
         <span class="label">≈ ${esc(minutenFuer(saetze))} MIN · ≈ ${esc(zahl(kcal, 0))} KCAL · ${esc(saetze)} SÄTZE</span>
         <button class="btn" type="button" data-action="training-start" data-id="${esc(p.id)}">TRAINING STARTEN ${icon('play', 18)}</button>`
      : `<p class="hint">Noch keine Übungen. Tippe auf den Plan und füge Übungen aus dem Pool hinzu.</p>
         <a class="btn ghost" href="#/plan/${esc(p.id)}">ÜBUNGEN HINZUFÜGEN</a>`}
  </div>`;
}

export function viewTraining() {
  const heute = new Date();
  const liste = plan.plaene();
  const einheiten = store.alle('einheiten');
  const zuletzt = zuletztProPlan(einheiten);
  const naechster = naechsterPlan(liste, einheiten);
  const woche = wochenStatistik(einheiten, store.alle('training'), heute);
  const s = ladeSitzung();
  const letzte = [...einheiten].sort((a, b) => String(b.datum).localeCompare(String(a.datum)))[0];

  const laeuft = s
    ? `<a class="card laeuft ecken akzent" href="#/einheit">
        <span class="label akzent">TRAINING LÄUFT · <span data-uhr="seit" data-start="${esc(s.start)}">0:00</span></span>
        <span class="plan-zeile"><b class="plan-name">${esc(s.planName)}</b><span class="weiter">WEITER ${icon('pfeil', 18)}</span></span>
      </a>`
    : '';

  const plaeneHtml = liste.length
    ? [...liste]
        .sort((a, b) => (a.id === naechster ? -1 : b.id === naechster ? 1 : 0))
        .map((p) => planKarte(p, p.id === naechster, zuletzt.get(p.id)))
        .join('')
    : `<div class="card ecken akzent">
        <span class="label">LOS GEHT'S</span>
        <p>Noch kein Plan. Bau dir einen eigenen Plan aus dem Übungspool, oder starte mit den drei Grundübungen.</p>
        <button class="btn" type="button" data-action="plan-starter">PLAN MIT GRUNDÜBUNGEN ${icon('plus', 18)}</button>
      </div>`;

  return `<header class="head">
      <span class="kicker">// TRAINING · ${esc(WOCHENTAG[heute.getDay()])} ${esc(heute.toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit' }))}</span>
      <h1>Training</h1>
      <span class="sub">${liste.length} ${liste.length === 1 ? 'PLAN' : 'PLÄNE'}${letzte ? ` · ZULETZT ${esc(zuletztText(letzte.datum, heute).toUpperCase())}` : ''}</span>
      ${store.wartend() ? `<a class="offline-hinweis" href="#/einstellungen">${store.wartend()} ${store.wartend() === 1 ? 'ÄNDERUNG WARTET' : 'ÄNDERUNGEN WARTEN'} AUFS NETZ</a>` : ''}
    </header>
    ${laeuft}
    <section class="abschnitt">
      <div class="kv"><span class="label">STATISTIK · AKTUELLES GEWICHT</span><a class="link" href="#/verlauf">ALLE ${icon('rechts', 14)}</a></div>
      <div class="kacheln">${BIG3.map(kachel).join('')}</div>
      <div class="woche card">
        <div><b>${esc(woche.trainings)}</b><span class="label">TRAININGS</span></div>
        <div><b>${esc(woche.saetze)}</b><span class="label">SÄTZE</span></div>
        <div><b>${esc(zahl(woche.kcal, 0))}</b><span class="label">KCAL</span></div>
        <span class="woche-titel label">DIESE WOCHE</span>
      </div>
    </section>
    <section class="abschnitt">
      <span class="label">MEINE PLÄNE</span>
      ${plaeneHtml}
      <button class="btn gestrichelt" type="button" data-action="plan-neu">${icon('plus', 18)} NEUER PLAN</button>
    </section>`;
}

export const aktionen = {
  async 'plan-neu'() {
    const p = await plan.neuerPlan();
    location.hash = `#/plan/${p.id}`;
  },

  async 'plan-starter'() {
    const p = await plan.neuerPlan('Grundübungen', BIG3.map((b) => ({ id: b.id, saetze: 3, wdh: 5 })));
    toast('Plan «Grundübungen» erstellt');
    location.hash = `#/plan/${p.id}`;
  },

  async 'training-start'(el) {
    starte(el.dataset.id);
  },
};

export const formulare = {};

