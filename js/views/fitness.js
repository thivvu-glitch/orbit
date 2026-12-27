// Training: deine Pläne als Karten mit Titelbild. Statistik und Kurven stehen auf der Home-Seite.
import * as store from '../store.js';
import { zahl, naechsterPlan, zuletztProPlan, zuletztText, kcalUebung, minutenFuer, WOCHENTAG } from '../logic.js';
import { esc, toast } from '../ui.js';
import { BIG3, uebungVon } from '../uebungsdb.js';
import * as plan from '../plan.js';
import { kg, icon, daumen } from './fit.js';
import { titelbild, bildTitel } from '../titelbild.js';
import { ladeSitzung, starte } from './training.js';

// Titelbild mit Text, verlinkt auf den Plan
export function planCover(p, kicker, klein = false) {
  const text = p.bildText || p.name;
  return `<a class="plan-cover ${klein ? 'klein' : ''}" href="#/plan/${esc(p.id)}" aria-label="Plan ${esc(p.name)} öffnen">
    ${titelbild(text, p.motiv === '' || p.motiv == null ? undefined : p.motiv)}
    <span class="cover-text"><span class="label">${esc(kicker)}</span><b>${esc(bildTitel(text))}</b></span>
  </a>`;
}

function planKarte(p, gross, zuletzt) {
  const zeilen = plan.zeilenVon(p.id);
  const uebungen = zeilen.map((z) => uebungVon(z.uebungId));
  const saetze = zeilen.reduce((s, z) => s + (Number(z.saetze) || 0), 0);
  const kcal = zeilen.reduce((s, z, i) => s + kcalUebung(uebungen[i], z.saetze, kg()), 0);
  const nameZeile = p.bildText && p.bildText !== p.name ? `${p.name} · ` : '';
  const meta = `${nameZeile}${zeilen.length} ${zeilen.length === 1 ? 'Übung' : 'Übungen'} · ${zuletztText(zuletzt)}`;
  const nr = `PLAN ${plan.nummer(p.id)}`;
  if (!gross) {
    return `<div class="card plan-karte">
      ${planCover(p, nr, true)}
      <div class="plan-zeile">
        <a class="plan-link" href="#/plan/${esc(p.id)}"><span class="hint">${esc(meta)}</span></a>
        ${zeilen.length ? `<button class="rund" type="button" data-action="training-start" data-id="${esc(p.id)}" aria-label="${esc(p.name)} starten">${icon('play', 18)}</button>` : ''}
      </div>
    </div>`;
  }
  const bilder = uebungen.slice(0, 4).map((u) => daumen(u)).join('');
  const mehr = uebungen.length > 4 ? `<span class="thumb mehr">+${uebungen.length - 4}</span>` : '';
  return `<div class="card plan-karte gross ecken akzent">
    ${planCover(p, `${nr} · ALS NÄCHSTES`)}
    <span class="hint">${esc(meta)}</span>
    ${zeilen.length
      ? `<div class="daumen-reihe">${bilder}${mehr}</div>
         <span class="label">≈ ${esc(minutenFuer(saetze))} MIN · ≈ ${esc(zahl(kcal, 0))} KCAL · ${esc(saetze)} SÄTZE</span>
         <button class="btn" type="button" data-action="training-start" data-id="${esc(p.id)}">TRAINING STARTEN ${icon('play', 18)}</button>`
      : `<p class="hint">Noch keine Übungen. Tippe auf das Bild und füge Übungen aus dem Pool hinzu.</p>
         <a class="btn ghost" href="#/plan/${esc(p.id)}">ÜBUNGEN HINZUFÜGEN</a>`}
  </div>`;
}

export function viewTraining() {
  const heute = new Date();
  const liste = plan.plaene();
  const einheiten = store.alle('einheiten');
  const zuletzt = zuletztProPlan(einheiten);
  const naechster = naechsterPlan(liste, einheiten);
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
        <p>Noch kein Plan. Lass dir vom Coach einen Plan bauen, stell selbst einen aus dem Übungspool zusammen oder starte mit den drei Grundübungen.</p>
        <a class="btn" href="#/coach">PLAN VOM COACH ${icon('pfeil', 18)}</a>
        <button class="btn ghost" type="button" data-action="plan-starter">PLAN MIT GRUNDÜBUNGEN</button>
      </div>`;

  return `<header class="head">
      <span class="kicker">// TRAINING · ${esc(WOCHENTAG[heute.getDay()])} ${esc(heute.toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit' }))}</span>
      <h1>Training</h1>
      <span class="sub">${liste.length} ${liste.length === 1 ? 'PLAN' : 'PLÄNE'}${letzte ? ` · ZULETZT ${esc(zuletztText(letzte.datum, heute).toUpperCase())}` : ''}</span>
      ${store.wartend() ? `<a class="offline-hinweis" href="#/einstellungen">${store.wartend()} ${store.wartend() === 1 ? 'ÄNDERUNG WARTET' : 'ÄNDERUNGEN WARTEN'} AUFS NETZ</a>` : ''}
    </header>
    ${laeuft}
    <section class="abschnitt">
      <span class="label">MEINE PLÄNE</span>
      ${plaeneHtml}
      <div class="knopf-reihe">
        <button class="btn gestrichelt" type="button" data-action="plan-neu">${icon('plus', 18)} NEUER PLAN</button>
        <a class="btn gestrichelt" href="#/coach">${icon('kurve', 18)} PLAN-COACH</a>
      </div>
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

