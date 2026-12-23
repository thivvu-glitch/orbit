// Plan bearbeiten: Name, Übungen mit Sätzen und Wiederholungen, Reihenfolge, Training starten.
import * as store from '../store.js';
import { zahl, kcalUebung, minutenFuer } from '../logic.js';
import { esc, toast } from '../ui.js';
import { uebungVon } from '../uebungsdb.js';
import * as plan from '../plan.js';
import { kg, icon, daumen } from './fit.js';
import { starte } from './training.js';

let offen = '';

function stepper(titel, feld, wert, zeilenId) {
  return `<span class="stepper-feld">
    <span class="label">${esc(titel)}</span>
    <span class="stepper">
      <button type="button" data-action="zeile-aendern" data-id="${esc(zeilenId)}" data-feld="${feld}" data-delta="-1" aria-label="${esc(titel)} weniger">${icon('minus', 16)}</button>
      <b>${esc(wert)}</b>
      <button type="button" data-action="zeile-aendern" data-id="${esc(zeilenId)}" data-feld="${feld}" data-delta="1" aria-label="${esc(titel)} mehr">${icon('plus', 16)}</button>
    </span>
  </span>`;
}

export function viewPlan(id) {
  const p = plan.planVon(id);
  if (!p) {
    return `<header class="head"><span class="kicker">// PLAN</span><h1>Nicht gefunden</h1></header>
      <section class="card"><p class="hint">Diesen Plan gibt es nicht mehr.</p><a class="btn" href="#/training">ZU DEN PLÄNEN</a></section>`;
  }
  const zeilen = plan.zeilenVon(id);
  const saetze = zeilen.reduce((s, z) => s + (Number(z.saetze) || 0), 0);
  const kcal = zeilen.reduce((s, z) => s + kcalUebung(uebungVon(z.uebungId), z.saetze, kg()), 0);

  const liste = zeilen
    .map((z, i) => {
      const u = uebungVon(z.uebungId);
      const istOffen = offen === z.id;
      const meta = `${z.saetze} × ${z.wdh} · ≈ ${zahl(kcalUebung(u, z.saetze, kg()), 0)} KCAL`;
      return `<li class="plan-zeile-li ${istOffen ? 'offen' : ''}">
        <div class="zeile">
          <a class="zeile-haupt" href="#/uebung/${esc(u.id)}">${daumen(u)}<span class="grow"><b>${esc(u.name)}</b><span class="label">${esc(meta)}</span></span></a>
          <button class="quadrat-icon" type="button" data-action="zeile-offen" data-id="${esc(z.id)}" aria-expanded="${istOffen}" aria-label="${esc(u.name)} ${istOffen ? 'zuklappen' : 'bearbeiten'}">${icon(istOffen ? 'hoch' : 'runter')}</button>
        </div>
        ${istOffen
          ? `<div class="zeile-edit">
              ${stepper('SÄTZE', 'saetze', z.saetze, z.id)}
              ${stepper('WDH', 'wdh', z.wdh, z.id)}
              <span class="zeile-edit-knoepfe">
                <button class="quadrat-icon rand" type="button" data-action="zeile-hoch" data-id="${esc(z.id)}" aria-label="Nach oben" ${i === 0 ? 'disabled' : ''}>${icon('hoch', 18)}</button>
                <button class="quadrat-icon rand" type="button" data-action="zeile-runter" data-id="${esc(z.id)}" aria-label="Nach unten" ${i === zeilen.length - 1 ? 'disabled' : ''}>${icon('runter', 18)}</button>
                <button class="quadrat-icon rand" type="button" data-action="zeile-weg" data-id="${esc(z.id)}" aria-label="${esc(u.name)} entfernen">${icon('tonne', 18)}</button>
              </span>
            </div>`
          : ''}
      </li>`;
    })
    .join('');

  return `<header class="head">
      <a class="zurueck-text" href="#/training">${icon('links', 18)} TRAINING</a>
      <span class="kicker">// PLAN ${esc(plan.nummer(id))}</span>
      <input class="titel-eingabe" id="plan-name" type="text" value="${esc(p.name)}" data-change="plan-name" data-id="${esc(id)}" aria-label="Name des Plans" maxlength="40">
      <span class="sub">${zeilen.length} ÜBUNGEN · ≈ ${esc(minutenFuer(saetze))} MIN · ≈ ${esc(zahl(kcal, 0))} KCAL · WIRD AUTOMATISCH GESPEICHERT</span>
    </header>
    ${zeilen.length ? `<ol class="card plan-liste">${liste}</ol>` : '<section class="card"><p class="hint">Noch keine Übungen in diesem Plan.</p></section>'}
    <a class="btn gestrichelt" href="#/uebungen/${esc(id)}">${icon('plus', 18)} ÜBUNG AUS DEM POOL</a>
    ${zeilen.length ? `<button class="btn" type="button" data-action="plan-start" data-id="${esc(id)}">TRAINING STARTEN ${icon('play', 18)}</button>` : ''}
    <button class="link gefahr" type="button" data-action="plan-loeschen" data-id="${esc(id)}">PLAN LÖSCHEN</button>`;
}

export const aktionen = {
  async 'plan-name'(el) {
    await plan.umbenennen(el.dataset.id, el.value);
  },

  async 'zeile-offen'(el) {
    offen = offen === el.dataset.id ? '' : el.dataset.id;
    store.aktualisieren();
  },

  async 'zeile-aendern'(el) {
    await plan.zeileAendern(el.dataset.id, el.dataset.feld, Number(el.dataset.delta) || 0);
  },

  async 'zeile-hoch'(el) {
    await plan.zeileVerschieben(el.dataset.id, -1);
  },

  async 'zeile-runter'(el) {
    await plan.zeileVerschieben(el.dataset.id, 1);
  },

  async 'zeile-weg'(el) {
    offen = '';
    await plan.zeileEntfernen(el.dataset.id);
    toast('Übung entfernt');
  },

  async 'plan-start'(el) {
    starte(el.dataset.id);
  },

  async 'plan-loeschen'(el) {
    const p = plan.planVon(el.dataset.id);
    if (!p || !confirm(`Plan «${p.name}» löschen? Deine bisherigen Trainings bleiben gespeichert.`)) return;
    await plan.planLoeschen(p.id);
    location.hash = '#/training';
    toast('Plan gelöscht');
  },
};

export const formulare = {};
