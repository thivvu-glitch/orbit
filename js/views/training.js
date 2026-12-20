// Training: eine laufende Einheit, Übung für Übung, Satz für Satz (kg, Wdh, RPE).
// Die laufende Einheit liegt nur auf dem Gerät, bis sie beendet wird. Dann gehen alle Sätze ins Sheet.
import * as store from '../store.js';
import { iso, kcal, naechsteTag, zielFuer, zielGewicht } from '../logic.js';
import { esc, leer, toast } from '../ui.js';
import { FARBE, pool, uebungVon, kg, blockInfo, aktiverGym, hatGeraet, fitnessNav, vorschau, zahlDe } from './fit.js';

const KEY = 'orbit.sitzung';
const RPE_WERTE = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

export function ladeSitzung() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
}

function speichere(s) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s));
    else localStorage.removeItem(KEY);
  } catch {
    /* Speicher voll oder gesperrt: Einheit läuft im Speicher weiter */
  }
}

// Eine Planzeile für die Einheit vorbereiten: Ziel der Phase, Gewicht nach RPE, leere Sätze.
function bereiteZeile(planZeile, uebungId, phase) {
  const u = uebungVon(uebungId);
  if (u.typ === 'Ausdauer') {
    const dauer = Number(planZeile.dauer) || 30;
    return { planId: planZeile.id, uebungId, typ: u.typ, dauer, minuten: dauer, erledigt: false, saetze: [], text: `${dauer} Minuten locker.`, letzte: null, ziel: null };
  }
  const ziel = zielFuer(u, planZeile, phase);
  const zg = zielGewicht({ uebung: u, planZeile, training: store.alle('training'), ziel });
  const saetze = Array.from({ length: ziel.saetze }, () => ({ kg: zg.gewicht ?? '', wdh: ziel.wdh, rpe: null, done: false }));
  return { planId: planZeile.id, uebungId, typ: u.typ, ziel, saetze, text: zg.text, letzte: zg.letzte, gewicht: zg.gewicht };
}

export function neueSitzung(tag) {
  const { blockPlan, phase } = blockInfo();
  const t = tag || naechsteTag(blockPlan, store.alle('einheiten'));
  const zeilen = blockPlan.filter((p) => p.tag === t).sort((a, b) => a.reihenfolge - b.reihenfolge);
  if (!zeilen.length) throw new Error('Für diesen Tag gibt es keine Übungen im Plan');
  return {
    tag: t,
    tagName: zeilen[0].tagName,
    start: Date.now(),
    idx: 0,
    pick: 8,
    pauseBis: 0,
    tauschen: false,
    zeilen: zeilen.map((z) => bereiteZeile(z, z.uebungId, phase)),
  };
}

function aktuellerSatz(z) {
  return z.saetze.findIndex((x) => !x.done);
}

function zielText(z) {
  if (z.typ === 'Ausdauer') return `${z.dauer} MIN LOCKER`;
  return `ZIEL ${z.ziel.saetze}×${z.ziel.wdh} @ RPE ${zahlDe(z.ziel.rpe)}`;
}

function rirText(rpe) {
  const rir = 10 - rpe;
  if (rir <= 0) return `RPE ${zahlDe(rpe)} = keine Wiederholung mehr im Tank`;
  if (rir === 1) return `RPE ${zahlDe(rpe)} = noch 1 Wiederholung im Tank`;
  return `RPE ${zahlDe(rpe)} = noch ${zahlDe(rir)} Wiederholungen im Tank`;
}

function keinTraining() {
  const { blockPlan } = blockInfo();
  const tag = naechsteTag(blockPlan, store.alle('einheiten'));
  const name = blockPlan.find((p) => p.tag === tag)?.tagName || '';
  return `<header class="head" style="--c:${FARBE}"><span class="kicker">// TRAINING</span><h1>Bereit?</h1><span class="sub">Nächste Einheit: Tag ${esc(tag || '–')} · ${esc(name)}</span></header>
    ${fitnessNav('training')}
    <section class="card">
      ${leer('Gerade läuft kein Training. Starte die nächste Einheit, dann führt dich die App Übung für Übung durch.')}
      ${tag ? `<button class="btn big" type="button" data-action="training-start">Tag ${esc(tag)} starten</button>` : ''}
    </section>`;
}

export function viewTraining() {
  const s = ladeSitzung();
  if (!s || !s.zeilen || !s.zeilen.length) return keinTraining();
  const idx = Math.min(Math.max(0, s.idx || 0), s.zeilen.length - 1);
  const z = s.zeilen[idx];
  const u = uebungVon(z.uebungId);
  const gym = aktiverGym();
  const letzte = z.letzte
    ? `LETZTES MAL · ${z.letzte.saetze}×${z.letzte.wdh} · ${zahlDe(z.letzte.gewicht)} KG${z.letzte.rpe ? ` · RPE ${zahlDe(z.letzte.rpe)}` : ''}`
    : 'ERSTES MAL';

  const foto = `<div class="hero hero-foto" style="--c:${FARBE}">
      ${u.bild ? `<img src="${esc(u.bild)}" alt="${esc(u.name)}" loading="lazy">` : ''}
      <span class="hero-label">${esc(letzte)}</span>
      <div class="hero-actions">
        <a class="mini on" href="#/uebung/${esc(u.id)}">Anleitung</a>
        <button class="mini" type="button" data-action="tauschen-zeigen" aria-expanded="${s.tauschen ? 'true' : 'false'}">⇄ Tauschen</button>
      </div>
    </div>`;

  const geraetFehlt = !hatGeraet(u, gym)
    ? `<section class="card warn"><p class="hint">${esc(u.geraet)} fehlt im ${esc(gym.name)}. Tipp auf «Tauschen» für eine passende Alternative.</p></section>`
    : '';

  let tausch = '';
  if (s.tauschen) {
    const imTraining = new Set(s.zeilen.map((x) => x.uebungId));
    const alternativen = pool()
      .filter((x) => x.id !== u.id && !imTraining.has(x.id) && x.gruppe === u.gruppe && (x.typ === 'Zusatz' || x.typ === 'Haupt') && x.bild && hatGeraet(x, gym))
      .slice(0, 6);
    tausch = `<section class="card">
      <span class="label">Tauschen gegen · gleiche Muskelgruppe, im ${esc(gym.name)} möglich</span>
      ${alternativen.length
        ? alternativen.map((x) => `<button class="row row-btn" type="button" data-action="tauschen" data-id="${esc(x.id)}">${vorschau(x)}<span class="grow"><b>${esc(x.name)}</b><span class="hint">${esc(x.geraet)}</span></span><span class="tag-mini">wählen</span></button>`).join('')
        : leer('Keine Alternative im Pool. Im Pool kannst du neue Übungen aus der Datenbank holen.')}
    </section>`;
  }

  let hauptteil = '';
  if (z.typ === 'Ausdauer') {
    hauptteil = `<section class="card">
      <span class="label">Ausdauer</span>
      <label class="field">Minuten<input type="number" inputmode="numeric" value="${esc(z.minuten)}" data-change="cardio-min"></label>
      <button class="btn ${z.erledigt ? '' : 'ghost'}" type="button" data-action="cardio-ok">${z.erledigt ? '✓ Erledigt' : 'Als erledigt markieren'}</button>
    </section>`;
  } else {
    const cur = aktuellerSatz(z);
    const zeilen = z.saetze
      .map((x, i) => {
        const istCur = i === cur;
        const rpe = x.rpe != null ? zahlDe(x.rpe) : istCur ? zahlDe(s.pick) : '–';
        return `<div class="satz ${istCur ? 'cur' : ''} ${x.done ? 'fertig' : ''}">
          <span class="mono">${i + 1}</span>
          <input type="number" step="0.5" inputmode="decimal" value="${esc(x.kg)}" data-change="satz-kg" data-i="${i}" aria-label="Satz ${i + 1} kg">
          <input type="number" inputmode="numeric" value="${esc(x.wdh)}" data-change="satz-wdh" data-i="${i}" aria-label="Satz ${i + 1} Wiederholungen">
          <span class="mono rpe">${esc(rpe)}</span>
          <button class="ok ${x.done ? 'on' : ''}" type="button" data-action="satz-ok" data-i="${i}" aria-label="Satz ${i + 1} ${x.done ? 'als offen markieren' : 'abschliessen'}">✓</button>
        </div>`;
      })
      .join('');
    const chips = RPE_WERTE.map(
      (v) => `<button type="button" class="rpe-chip ${v === s.pick ? 'on' : ''}" data-action="rpe" data-val="${v}" aria-pressed="${v === s.pick}">${zahlDe(v)}</button>`
    ).join('');
    hauptteil = `<section class="card">
        <div class="satz satz-kopf"><span>Satz</span><span>kg</span><span>Wdh</span><span>RPE</span><span>OK</span></div>
        ${zeilen}
        <div class="satz-aktionen">
          <button class="mini" type="button" data-action="satz-plus">+ Satz</button>
          <button class="mini" type="button" data-action="satz-minus">− Satz</button>
        </div>
      </section>
      <section class="card">
        <span class="label">RPE für Satz ${cur >= 0 ? cur + 1 : z.saetze.length}</span>
        <div class="rpe-chips">${chips}</div>
        <p class="hint">${esc(rirText(s.pick))}</p>
      </section>
      <section class="card coach" style="--c:${FARBE}"><span class="label">Coach</span><p>${esc(z.text)}</p></section>`;
  }

  const letzteUebung = idx === s.zeilen.length - 1;
  const leiste = `<div class="leiste">
      <div class="pause"><span aria-hidden="true">⏱</span><span data-uhr="pause" data-bis="${esc(s.pauseBis || 0)}">Pause –</span></div>
      ${idx > 0 ? '<button class="btn ghost" type="button" data-action="uebung-zurueck" aria-label="Vorherige Übung">←</button>' : ''}
      ${letzteUebung
        ? '<button class="btn" type="button" data-action="training-ende">Training beenden</button>'
        : '<button class="btn" type="button" data-action="uebung-weiter">Nächste Übung →</button>'}
    </div>`;

  const uebersicht = `<section class="card">
      <span class="label">Heute · Tag ${esc(s.tag)} · ${esc(s.tagName)}</span>
      ${s.zeilen
        .map((x, i) => {
          const ux = uebungVon(x.uebungId);
          const fertig = x.typ === 'Ausdauer' ? x.erledigt : x.saetze.length && x.saetze.every((y) => y.done);
          const zahl = x.typ === 'Ausdauer' ? (x.erledigt ? '✓' : '–') : `${x.saetze.filter((y) => y.done).length}/${x.saetze.length}`;
          return `<button class="row row-btn ${i === idx ? 'aktiv' : ''}" type="button" data-action="uebung-springen" data-i="${i}">${vorschau(ux)}<span class="grow"><b>${esc(ux.name)}</b></span><span class="mono ${fertig ? 'ok-text' : ''}">${zahl}</span></button>`;
        })
        .join('')}
      <button class="link-btn" type="button" data-action="training-abbrechen">Training abbrechen</button>
    </section>`;

  return `<header class="head" style="--c:${FARBE}">
      <span class="kicker">// Training läuft · <span data-uhr="seit" data-start="${esc(s.start)}">0:00</span></span>
      <h1>${esc(u.name)}</h1>
      <span class="sub">Übung ${idx + 1}/${s.zeilen.length} · ${esc(zielText(z))}</span>
    </header>
    ${fitnessNav('training')}
    ${foto}
    ${geraetFehlt}
    ${tausch}
    ${hauptteil}
    ${leiste}
    ${uebersicht}`;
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

const aktuelleZeile = (s) => s.zeilen[Math.min(s.idx || 0, s.zeilen.length - 1)];

export const aktionen = {
  async 'training-start'(el) {
    const alt = ladeSitzung();
    const tag = el.dataset.tag || '';
    if (!alt || (tag && alt.tag !== tag)) {
      if (alt && !confirm(`Es läuft noch Tag ${alt.tag}. Verwerfen und Tag ${tag} starten?`)) return;
      speichere(neueSitzung(tag));
    }
    if (location.hash === '#/training') store.aktualisieren();
    else location.hash = '#/training';
  },

  async 'satz-ok'(el) {
    mitSitzung((s) => {
      const z = aktuelleZeile(s);
      const i = Number(el.dataset.i);
      const satz = z.saetze[i];
      if (!satz) return;
      if (satz.done) {
        satz.done = false;
        satz.rpe = null;
        return;
      }
      satz.done = true;
      if (satz.rpe == null) satz.rpe = s.pick;
      const naechster = z.saetze[i + 1];
      if (naechster && !naechster.done && satz.kg !== '') naechster.kg = naechster.kg === '' ? satz.kg : naechster.kg;
      s.pauseBis = Date.now() + (z.typ === 'Haupt' ? 180 : 90) * 1000;
    });
  },

  async rpe(el) {
    mitSitzung((s) => {
      s.pick = Number(el.dataset.val);
      const z = aktuelleZeile(s);
      const cur = z.saetze ? aktuellerSatz(z) : -1;
      if (cur >= 0) z.saetze[cur].rpe = s.pick;
    });
  },

  async 'satz-kg'(el) {
    mitSitzung((s) => {
      const satz = aktuelleZeile(s).saetze[Number(el.dataset.i)];
      if (satz) satz.kg = el.value === '' ? '' : Number(el.value);
    }, false);
  },

  async 'satz-wdh'(el) {
    mitSitzung((s) => {
      const satz = aktuelleZeile(s).saetze[Number(el.dataset.i)];
      if (satz) satz.wdh = Number(el.value) || 0;
    }, false);
  },

  async 'satz-plus'() {
    mitSitzung((s) => {
      const z = aktuelleZeile(s);
      const vorlage = z.saetze[z.saetze.length - 1] || { kg: '', wdh: z.ziel ? z.ziel.wdh : 5 };
      z.saetze.push({ kg: vorlage.kg, wdh: vorlage.wdh, rpe: null, done: false });
    });
  },

  async 'satz-minus'() {
    mitSitzung((s) => {
      const z = aktuelleZeile(s);
      const letzte = z.saetze[z.saetze.length - 1];
      if (letzte && !letzte.done && z.saetze.length > 1) z.saetze.pop();
    });
  },

  async 'cardio-min'(el) {
    mitSitzung((s) => {
      aktuelleZeile(s).minuten = Number(el.value) || 0;
    }, false);
  },

  async 'cardio-ok'() {
    mitSitzung((s) => {
      const z = aktuelleZeile(s);
      z.erledigt = !z.erledigt;
    });
  },

  async 'uebung-weiter'() {
    mitSitzung((s) => {
      s.idx = Math.min((s.idx || 0) + 1, s.zeilen.length - 1);
      s.tauschen = false;
    });
  },

  async 'uebung-zurueck'() {
    mitSitzung((s) => {
      s.idx = Math.max((s.idx || 0) - 1, 0);
      s.tauschen = false;
    });
  },

  async 'uebung-springen'(el) {
    mitSitzung((s) => {
      s.idx = Number(el.dataset.i) || 0;
      s.tauschen = false;
    });
  },

  async 'tauschen-zeigen'() {
    mitSitzung((s) => {
      s.tauschen = !s.tauschen;
    });
  },

  async tauschen(el) {
    const { blockPlan, phase } = blockInfo();
    mitSitzung((s) => {
      const z = aktuelleZeile(s);
      const planZeile = blockPlan.find((p) => p.id === z.planId) || { saetze: 3, wdh: 10, startgewicht: 0 };
      s.zeilen[s.idx || 0] = bereiteZeile({ ...planZeile, startgewicht: 0 }, el.dataset.id, phase);
      s.tauschen = false;
    });
    toast('Übung getauscht. Nur für heute, der Plan bleibt gleich.');
  },

  async 'training-abbrechen'() {
    if (!confirm('Training abbrechen? Die Sätze von heute werden nicht gespeichert.')) return;
    speichere(null);
    store.aktualisieren();
  },

  async 'training-ende'() {
    const s = ladeSitzung();
    if (!s) return;
    const datum = iso();
    const saetze = [];
    let metSumme = 0;
    let anzahl = 0;
    for (const z of s.zeilen) {
      const u = uebungVon(z.uebungId);
      if (z.typ === 'Ausdauer') {
        if (z.erledigt) {
          metSumme += Number(u.met) || 0;
          anzahl += 1;
        }
        continue;
      }
      const fertig = z.saetze.filter((x) => x.done);
      if (fertig.length) {
        metSumme += Number(u.met) || 0;
        anzahl += 1;
      }
      fertig.forEach((x, i) =>
        saetze.push({ datum, uebungId: z.uebungId, satz: i + 1, zielWdh: z.ziel.wdh, wdh: Number(x.wdh) || 0, gewicht: Number(x.kg) || 0, rpe: Number(x.rpe) || 0 })
      );
    }
    if (!saetze.length && !anzahl) {
      if (!confirm('Noch kein Satz abgehakt. Trotzdem beenden?')) return;
    }
    const minuten = Math.max(1, Math.round((Date.now() - Number(s.start)) / 60000));
    const wert = kcal(anzahl ? metSumme / anzahl : 5, kg(), minuten);
    speichere(null);
    if (saetze.length) await store.speichernViele('training', saetze);
    await store.speichern('einheiten', { datum, tag: s.tag, minuten, kcal: wert, notiz: '' });
    location.hash = '#/fortschritt';
    toast(`Training gespeichert · ${minuten} min · ca. ${wert} kcal`);
  },
};

export const formulare = {};
