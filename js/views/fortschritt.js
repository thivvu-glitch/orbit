// Verlauf: schwerstes Gewicht pro Training als Kurve, Bestwert und die letzten Trainings einer Übung.
import * as store from '../store.js';
import { zahl, einheitenVon, aktuellesGewicht, parseIso } from '../logic.js';
import { esc } from '../ui.js';
import { BIG3, uebungVon } from '../uebungsdb.js';
import { icon, linie } from './fit.js';

// Zuerst die drei Hauptübungen, dann alle anderen trainierten Übungen, die zuletzt trainierten zuerst.
function trainierte() {
  const zuletzt = new Map();
  for (const t of store.alle('training')) {
    if (!zuletzt.has(t.uebungId) || zuletzt.get(t.uebungId) < t.datum) zuletzt.set(t.uebungId, t.datum);
  }
  const haupt = BIG3.map((b) => b.id);
  const andere = [...zuletzt.entries()].filter(([id]) => !haupt.includes(id)).sort((a, b) => b[1].localeCompare(a[1])).map(([id]) => id);
  return [...haupt, ...andere];
}

const datumKurz = (d) => parseIso(d).toLocaleDateString('de-CH', { weekday: 'short', day: '2-digit', month: '2-digit' }).toUpperCase();

export function viewVerlauf(param = '') {
  const ids = trainierte();
  const id = param && ids.includes(param) ? param : param || ids[0];
  const u = uebungVon(id);
  const training = store.alle('training');
  const tage = einheitenVon(id, training);
  const a = aktuellesGewicht(id, training);
  const kurz = (x) => BIG3.find((b) => b.id === x)?.kurz || uebungVon(x).name;

  const chips = ids
    .map((x) => `<a class="chip ${x === id ? 'an' : ''}" href="#/verlauf/${esc(x)}" ${x === id ? 'aria-current="page"' : ''}>${esc(kurz(x).toUpperCase())}</a>`)
    .join('');

  const werte = tage.slice(-12).map((t) => t.top);
  const kurve = werte.length >= 2
    ? linie(werte, { breite: 320, hoehe: 150, label: `${u.name}: schwerstes Gewicht pro Training` })
    : `<p class="hint">${tage.length ? 'Nach dem zweiten Training siehst du hier die Kurve.' : 'Noch kein Training mit dieser Übung. Füge sie einem Plan hinzu und leg los.'}</p>`;

  const liste = [...tage]
    .reverse()
    .slice(0, 8)
    .map((t) => {
      const wdh = [...new Set(t.saetze.map((s) => Number(s.wdh) || 0))];
      const satzText = wdh.length === 1 ? `${t.saetze.length} × ${wdh[0]}` : `${t.saetze.length} Sätze · ${t.saetze.map((s) => s.wdh).join('/')}`;
      return `<div class="zeile-info"><span class="mono">${esc(datumKurz(t.datum))}</span><span class="grow">${esc(satzText)}</span><b>${esc(zahl(t.top))} kg</b></div>`;
    })
    .join('');

  return `<header class="head">
      <a class="zurueck-text" href="#/training">${icon('links', 18)} TRAINING</a>
      <span class="kicker">// VERLAUF</span>
      <h1>Fortschritt</h1>
      <span class="sub">SCHWERSTES GEWICHT PRO TRAINING</span>
    </header>
    <div class="chips">${chips}</div>
    <section class="card ecken akzent verlauf">
      <div class="kv unten">
        <span class="stack eng"><span class="label">${esc(u.name.toUpperCase())}</span><b class="riesig">${a ? `${esc(zahl(a.kg))} kg` : '–'}</b></span>
        ${a && a.anzahl > 1 ? `<span class="marke">${esc(a.kg - tage[0].top >= 0 ? '+' : '')}${esc(zahl(a.kg - tage[0].top))} KG</span>` : ''}
      </div>
      ${kurve}
      ${a ? `<div class="kv"><span class="label">BESTWERT ${esc(zahl(a.best))} KG</span><span class="label">${esc(a.anzahl)} TRAININGS</span></div>` : ''}
    </section>
    ${liste ? `<section class="card"><span class="label">LETZTE TRAININGS</span><div class="liste">${liste}</div></section>` : ''}
    <a class="link" href="#/uebung/${esc(id)}">ZUR ÜBUNG ${icon('rechts', 14)}</a>`;
}

export const aktionen = {};
export const formulare = {};
