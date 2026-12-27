// Training läuft: Übung für Übung, Satz für Satz (kg und Wiederholungen abhaken).
// Die laufende Einheit liegt nur auf dem Gerät, bis sie beendet wird. Dann gehen alle Sätze ins Sheet.
import * as store from '../store.js';
import { iso, zahl, leseZahl, gewichtVorschlag, kcalUebung } from '../logic.js';
import { esc, toast } from '../ui.js';
import { uebungVon } from '../uebungsdb.js';
import * as plan from '../plan.js';
import { kg, icon, zeichnung, daumen } from './fit.js';
import { aufwaermen, scheiben, SCHEIBEN_FARBE } from '../hantel.js';

const KEY = 'orbit.einheit';

export function ladeSitzung() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s && Array.isArray(s.zeilen) && s.zeilen.length ? s : null;
  } catch {
    return null;
  }
}

function speichere(s) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* Speicher voll oder gesperrt */
  }
}

export function neueSitzung(planId) {
  const p = plan.planVon(planId);
  if (!p) throw new Error('Plan nicht gefunden');
  const zeilen = plan.zeilenVon(planId);
  if (!zeilen.length) throw new Error('Dieser Plan hat noch keine Übungen');
  const training = store.alle('training');
  return {
    planId,
    planName: p.name,
    start: Date.now(),
    idx: 0,
    zeilen: zeilen.map((z) => {
      const u = uebungVon(z.uebungId);
      const ziel = Number(z.wdh) || 10;
      const v = gewichtVorschlag(u, training, ziel);
      // Noch kein Training mit dieser Übung: Startgewicht aus dem Plan (z. B. vom Coach)
      const start = v.gewicht == null && Number(z.kg) > 0 ? Number(z.kg) : null;
      const gewicht = start ?? v.gewicht;
      return {
        uebungId: z.uebungId,
        zielWdh: ziel,
        vorschlag: gewicht,
        text: start ? `Startgewicht aus deinem Plan${z.notiz ? ` (${z.notiz})` : ''}. Geht es zu leicht oder zu schwer, pass es einfach an.` : v.text,
        notiz: z.notiz || '',
        saetze: Array.from({ length: Number(z.saetze) || 3 }, () => ({ kg: gewicht ?? '', wdh: ziel, done: false })),
      };
    }),
  };
}

// Training starten (oder ein laufendes fortsetzen)
export function starte(planId) {
  const alt = ladeSitzung();
  if (alt && alt.planId !== planId) {
    if (!confirm(`Es läuft noch «${alt.planName}». Verwerfen und neu starten?`)) return;
    speichere(null);
  }
  if (!alt || alt.planId !== planId) speichere(neueSitzung(planId));
  if (location.hash === '#/einheit') store.aktualisieren();
  else location.hash = '#/einheit';
}

const fertigeSaetze = (z) => z.saetze.filter((x) => x.done).length;

// Pause nach einem Satz: Grundübungen 2:30, alle anderen 1:30
export const pauseSekunden = (u) => (u && u.art === 'Grundübung' ? 150 : 90);

export function kcalBisher(s) {
  return s.zeilen.reduce((sum, z) => sum + kcalUebung(uebungVon(z.uebungId), fertigeSaetze(z), kg()), 0);
}

// Scheiben pro Seite als farbige Chips
export function scheibenHtml(kgGesamt) {
  const { proSeite, rest } = scheiben(kgGesamt);
  if (!proSeite.length) return '<span class="hint">nur die Stange</span>';
  return `<span class="scheiben">${proSeite.map((x) => `<i class="scheibe s-${SCHEIBEN_FARBE[x]}">${esc(zahl(x, 2))}</i>`).join('')}${rest ? `<span class="hint">+${esc(zahl(rest, 2))}</span>` : ''}</span>`;
}

// Aufwärmen und Scheiben für Langhantel-Übungen
function aufwaermKarte(u, z, cur) {
  if (u.geraet !== 'Langhantel') return '';
  const satz = z.saetze[cur >= 0 ? cur : 0] || {};
  const arbeit = Number(satz.kg) || Number(z.vorschlag) || 0;
  if (arbeit < 20) return '';
  const auf = u.art === 'Grundübung' ? aufwaermen(arbeit, z.zielWdh) : [];
  const zeilen = auf
    .map((a) => `<div class="aufwaerm-zeile"><b>${a.kg === 20 ? 'Stange' : `${esc(zahl(a.kg))} kg`}</b><span class="mono">× ${esc(a.wdh)}</span>${scheibenHtml(a.kg)}</div>`)
    .join('');
  return `<details class="card aufwaermen" ${z.saetze.some((x) => x.done) ? '' : 'open'}>
      <summary><span class="label akzent">${auf.length ? 'AUFWÄRMEN UND SCHEIBEN' : 'SCHEIBEN'}</span><span class="hint">${esc(zahl(arbeit))} kg: ${scheibenHtml(arbeit)}</span></summary>
      ${zeilen ? `<div class="aufwaerm-liste">${zeilen}<div class="aufwaerm-zeile arbeit"><b>${esc(zahl(arbeit))} kg</b><span class="mono">× ${esc(z.zielWdh)}</span>${scheibenHtml(arbeit)}</div></div>` : ''}
      <p class="fuss">Pro Seite, Stange 20 kg. Farben wie bei Wettkampfscheiben.</p>
    </details>`;
}

export function viewEinheit() {
  const s = ladeSitzung();
  if (!s) {
    return `<header class="head"><span class="kicker">// TRAINING</span><h1>Kein Training</h1><span class="sub">GERADE LÄUFT NICHTS</span></header>
      <section class="card"><p class="hint">Starte ein Training über einen deiner Pläne.</p><a class="btn" href="#/training">ZU DEN PLÄNEN ${icon('pfeil', 18)}</a></section>`;
  }
  const idx = Math.min(Math.max(0, s.idx || 0), s.zeilen.length - 1);
  const z = s.zeilen[idx];
  const u = uebungVon(z.uebungId);
  const cur = z.saetze.findIndex((x) => !x.done);
  const letzte = idx === s.zeilen.length - 1;

  const segmente = s.zeilen
    .map((x, i) => `<span class="${fertigeSaetze(x) === x.saetze.length ? 'voll' : i === idx ? 'jetzt' : ''}"></span>`)
    .join('');

  const vorschlag = `<div class="card vorschlag">
      <div class="kv"><span class="label akzent">VORSCHLAG</span><b class="gross-zahl">${z.vorschlag != null && z.vorschlag !== '' ? `${esc(zahl(z.vorschlag))} kg` : '–'}</b></div>
      <p>${esc(z.text)}</p>
    </div>`;

  const zeilen = z.saetze
    .map((x, i) => {
      const zustand = x.done ? 'fertig' : i === cur ? 'jetzt' : 'offen';
      return `<div class="satz ${zustand}">
        <span class="satz-nr">${i + 1}</span>
        <input type="text" inputmode="decimal" value="${esc(x.kg === '' ? '' : zahl(x.kg, 2))}" placeholder="kg" data-change="satz-kg" data-i="${i}" aria-label="Satz ${i + 1} Gewicht in kg">
        <input type="text" inputmode="numeric" value="${esc(x.wdh)}" data-change="satz-wdh" data-i="${i}" aria-label="Satz ${i + 1} Wiederholungen">
        <button class="ok ${x.done ? 'an' : ''}" type="button" data-action="satz-ok" data-i="${i}" aria-pressed="${x.done}" aria-label="Satz ${i + 1} ${x.done ? 'wieder öffnen' : 'abhaken'}">${icon('haken', 20)}</button>
      </div>`;
    })
    .join('');

  const uebersicht = s.zeilen
    .map((x, i) => {
      const ux = uebungVon(x.uebungId);
      return `<button class="zeile-btn ${i === idx ? 'aktiv' : ''}" type="button" data-action="uebung-springen" data-i="${i}">${daumen(ux)}<span class="grow">${esc(ux.name)}</span><span class="mono ${fertigeSaetze(x) === x.saetze.length ? 'akzent' : ''}">${fertigeSaetze(x)}/${x.saetze.length}</span></button>`;
    })
    .join('');

  return `<header class="head kompakt">
      <div class="kv">
        <a class="zurueck" href="#/training" aria-label="Zurück zu den Plänen">${icon('links', 22)}</a>
        <span class="kicker grow">// ${esc(s.planName.toUpperCase())}</span>
        <span class="uhr"><i aria-hidden="true"></i><span data-uhr="seit" data-start="${esc(s.start)}">0:00</span></span>
      </div>
      <div class="segmente" aria-hidden="true">${segmente}</div>
      <span class="sub">ÜBUNG ${idx + 1} VON ${s.zeilen.length} · ≈ ${esc(zahl(kcalBisher(s), 0))} KCAL BISHER</span>
      <h1>${esc(u.name)}</h1>
      <span class="sub">${esc([u.gruppe, u.geraet].filter(Boolean).join(' · ').toUpperCase())} · ZIEL ${z.saetze.length} × ${esc(z.zielWdh)}${z.notiz ? ` · ${esc(z.notiz.toUpperCase())}` : ''}</span>
    </header>
    <a href="#/uebung/${esc(u.id)}" class="zeichnung-link" aria-label="Anleitung für ${esc(u.name)}">${zeichnung(u)}</a>
    ${vorschlag}
    ${aufwaermKarte(u, z, cur)}
    ${s.pause && s.pause.bis
      ? `<div class="card pause ${Number(s.pause.bis) <= Date.now() ? 'vorbei' : ''}" role="timer" aria-label="Pause">
          <span class="grow"><span class="label akzent">PAUSE</span><b class="pause-zeit" data-uhr="pause" data-bis="${esc(s.pause.bis)}">0:00</b></span>
          <button class="btn klein ghost" type="button" data-action="pause-aendern" data-delta="-30" aria-label="Pause 30 Sekunden kürzer">−30</button>
          <button class="btn klein ghost" type="button" data-action="pause-aendern" data-delta="30" aria-label="Pause 30 Sekunden länger">+30</button>
          <button class="quadrat-icon rand" type="button" data-action="pause-weg" aria-label="Pause beenden">${icon('pfeil', 18)}</button>
        </div>`
      : ''}
    <section class="card saetze">
      <div class="satz kopf"><span>SATZ</span><span>KG</span><span>WDH</span><span></span></div>
      ${zeilen}
      <div class="satz-knoepfe">
        <button class="btn klein ghost" type="button" data-action="satz-plus">${icon('plus', 16)} SATZ</button>
        <button class="btn klein ghost" type="button" data-action="satz-minus">${icon('minus', 16)} SATZ</button>
        <span class="hint grow rechts">≈ ${esc(zahl(kcalUebung(u, fertigeSaetze(z), kg()), 0))} kcal</span>
      </div>
    </section>
    <div class="leiste">
      ${idx > 0 ? `<button class="btn ghost quadrat" type="button" data-action="uebung-zurueck" aria-label="Vorherige Übung">${icon('links', 20)}</button>` : ''}
      ${letzte
        ? `<button class="btn" type="button" data-action="training-ende">TRAINING BEENDEN ${icon('haken', 18)}</button>`
        : `<button class="btn" type="button" data-action="uebung-weiter">NÄCHSTE ÜBUNG ${icon('pfeil', 18)}</button>`}
    </div>
    <section class="card">
      <span class="label">HEUTE IM PLAN</span>
      <div class="liste">${uebersicht}</div>
      <div class="kv knoepfe-unten">
        <button class="link" type="button" data-action="training-abbrechen">ABBRECHEN</button>
        ${letzte ? '' : `<button class="link akzent" type="button" data-action="training-ende">JETZT BEENDEN</button>`}
      </div>
    </section>`;
}

// ---------- Aktionen ----------
function mitSitzung(fn, neuZeichnen = true) {
  const s = ladeSitzung();
  if (!s) throw new Error('Kein Training läuft');
  fn(s);
  speichere(s);
  if (neuZeichnen) store.aktualisieren();
  return s;
}

const aktuelle = (s) => s.zeilen[Math.min(s.idx || 0, s.zeilen.length - 1)];

export async function beenden() {
  const s = ladeSitzung();
  if (!s) return null;
  const datum = iso();
  const einheitId = store.neueId();
  const saetze = [];
  for (const z of s.zeilen) {
    z.saetze
      .filter((x) => x.done)
      .forEach((x, i) =>
        saetze.push({ datum, einheitId, planId: s.planId, uebungId: z.uebungId, satz: i + 1, zielWdh: z.zielWdh, wdh: leseZahl(x.wdh), gewicht: leseZahl(x.kg) })
      );
  }
  const minuten = Math.max(1, Math.round((Date.now() - Number(s.start)) / 60000));
  const kcal = kcalBisher(s);
  speichere(null);
  if (saetze.length) await store.speichernViele('training', saetze);
  const einheit = { id: einheitId, datum, planId: s.planId, planName: s.planName, minuten, kcal, saetze: saetze.length };
  await store.speichern('einheiten', einheit);
  return einheit;
}

export const aktionen = {
  async 'satz-ok'(el) {
    mitSitzung((s) => {
      const z = aktuelle(s);
      const i = Number(el.dataset.i);
      const satz = z.saetze[i];
      if (!satz) return;
      satz.done = !satz.done;
      // Gewicht des fertigen Satzes für den nächsten übernehmen, wenn dort noch keins steht
      const naechster = z.saetze[i + 1];
      if (satz.done && naechster && !naechster.done && naechster.kg === '' && satz.kg !== '') naechster.kg = satz.kg;
      // Pause starten, ausser nach dem allerletzten Satz des Trainings
      const allesFertig = s.zeilen.every((x) => x.saetze.every((y) => y.done));
      s.pause = satz.done && !allesFertig ? { bis: Date.now() + pauseSekunden(uebungVon(z.uebungId)) * 1000 } : null;
    });
  },

  async 'satz-kg'(el) {
    mitSitzung((s) => {
      const z = aktuelle(s);
      const i = Number(el.dataset.i);
      const satz = z.saetze[i];
      if (!satz) return;
      satz.kg = String(el.value).trim() === '' ? '' : leseZahl(el.value);
      // Spätere offene Sätze ohne Gewicht bekommen dasselbe Gewicht
      if (satz.kg !== '') z.saetze.slice(i + 1).forEach((x) => { if (!x.done && x.kg === '') x.kg = satz.kg; });
    });
  },

  async 'satz-wdh'(el) {
    mitSitzung((s) => {
      const satz = aktuelle(s).saetze[Number(el.dataset.i)];
      if (satz) satz.wdh = Math.max(0, Math.round(leseZahl(el.value)));
    }, false);
  },

  async 'pause-aendern'(el) {
    mitSitzung((s) => {
      if (!s.pause) return;
      const neu = Number(s.pause.bis) + (Number(el.dataset.delta) || 0) * 1000;
      s.pause.bis = Math.max(Date.now(), neu);
    });
  },

  async 'pause-weg'() {
    mitSitzung((s) => {
      s.pause = null;
    });
  },

  async 'satz-plus'() {
    mitSitzung((s) => {
      const z = aktuelle(s);
      const vorlage = z.saetze[z.saetze.length - 1] || { kg: '', wdh: z.zielWdh };
      if (z.saetze.length < 12) z.saetze.push({ kg: vorlage.kg, wdh: vorlage.wdh, done: false });
    });
  },

  async 'satz-minus'() {
    mitSitzung((s) => {
      const z = aktuelle(s);
      const letzter = z.saetze[z.saetze.length - 1];
      if (letzter && !letzter.done && z.saetze.length > 1) z.saetze.pop();
    });
  },

  async 'uebung-weiter'() {
    mitSitzung((s) => {
      s.idx = Math.min((s.idx || 0) + 1, s.zeilen.length - 1);
    });
  },

  async 'uebung-zurueck'() {
    mitSitzung((s) => {
      s.idx = Math.max((s.idx || 0) - 1, 0);
    });
  },

  async 'uebung-springen'(el) {
    mitSitzung((s) => {
      s.idx = Math.max(0, Math.min(Number(el.dataset.i) || 0, s.zeilen.length - 1));
    });
  },

  async 'training-abbrechen'() {
    if (!confirm('Training abbrechen? Die Sätze von heute werden nicht gespeichert.')) return;
    speichere(null);
    location.hash = '#/training';
    store.aktualisieren();
  },

  async 'training-ende'() {
    const s = ladeSitzung();
    if (!s) return;
    const fertig = s.zeilen.reduce((n, z) => n + fertigeSaetze(z), 0);
    if (!fertig && !confirm('Noch kein Satz abgehakt. Trotzdem beenden?')) return;
    if (fertig && s.zeilen.some((z) => fertigeSaetze(z) < z.saetze.length) && !confirm('Noch nicht alle Sätze abgehakt. Training trotzdem beenden und speichern?')) return;
    const e = await beenden();
    location.hash = '#/training';
    toast(`Gespeichert · ${e.saetze} Sätze · ${e.minuten} min · ≈ ${zahl(e.kcal, 0)} kcal`);
  },
};

export const formulare = {};
