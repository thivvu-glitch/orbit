// Plan-Coach: Standortbestimmung mit ein paar Fragen, dann ein Vorschlag für deine Trainingspläne.
// Im Vorschlag kannst du Übungen tauschen, löschen und aus passenden Übungen ergänzen, dann übernehmen.
import * as store from '../store.js';
import { zahl, leseZahl } from '../logic.js';
import { esc, toast } from '../ui.js';
import { uebungVon } from '../uebungsdb.js';
import * as plan from '../plan.js';
import * as C from '../coach.js';
import { titelbild } from '../titelbild.js';
import { kg, icon, daumen } from './fit.js';

const KEY = 'orbit.coach';
const SCHRITTE = ['start', 'ziel', 'erfahrung', 'zeit', 'geraet', 'stand', 'fokus'];
let offenerTag = -1;

function lade() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.antworten) return s;
  } catch {
    /* nichts gespeichert */
  }
  return { schritt: 0, antworten: { fokus: [], maxe: {} }, vorschlag: null };
}
let zustand = lade();
function sichern() {
  try {
    localStorage.setItem(KEY, JSON.stringify(zustand));
  } catch {
    /* Speicher gesperrt */
  }
}
export function zuruecksetzenCoach() {
  zustand = { schritt: 0, antworten: { fokus: [], maxe: {} }, vorschlag: null };
  sichern();
}

// Bestwerte aus dem bisherigen Training vorschlagen
function vorbelegen(maxeAuch = true) {
  const a = zustand.antworten;
  a.maxe = a.maxe || {};
  const training = store.alle('training');
  for (const [lift, id] of Object.entries(C.LIFTS)) {
    if (!maxeAuch) break;
    if (a.maxe[lift] && a.maxe[lift].kg) continue;
    const m = C.maxAusTraining(id, training);
    if (m) a.maxe[lift] = { kg: m, wdh: 1, ausTraining: true };
  }
  const e = store.getEinstellungen();
  if (!a.kg) a.kg = kg();
  if (!a.geschlecht) a.geschlecht = e.geschlecht === 'w' ? 'w' : 'm';
  if (!a.zielTotal && Number(e.zielTotal)) a.zielTotal = Number(e.zielTotal);
  if (!a.wettkampf && e.wettkampf) a.wettkampf = e.wettkampf;
}

const karte = (feld, id, titel, text, an) =>
  `<button class="wahl ${an ? 'an' : ''}" type="button" data-action="coach-setzen" data-feld="${feld}" data-wert="${esc(id)}" aria-pressed="${an}">
    <b>${esc(titel)}</b>${text ? `<span class="hint">${esc(text)}</span>` : ''}
  </button>`;

function frage(schritt) {
  const a = zustand.antworten;
  switch (SCHRITTE[schritt]) {
    case 'ziel':
      return { titel: 'Was ist dein Ziel?', text: 'Danach richtet sich der ganze Plan: Übungen, Sätze und Wiederholungen.', inhalt: `<div class="wahlen">${Object.entries(C.ZIELE).map(([id, z]) => karte('ziel', id, z.name, z.text, a.ziel === id)).join('')}</div>`, fertig: !!a.ziel };
    case 'erfahrung':
      return { titel: 'Wie lange trainierst du schon?', text: 'Anfänger bekommen etwas weniger Sätze und leichtere Startgewichte.', inhalt: `<div class="wahlen">${Object.entries(C.ERFAHRUNG).map(([id, z]) => karte('erfahrung', id, z.name, z.text, a.erfahrung === id)).join('')}</div>`, fertig: !!a.erfahrung };
    case 'zeit':
      return {
        titel: 'Wie viel Zeit hast du?',
        text: 'Pro Training plant Orbit nur so viele Sätze, wie in die Zeit passen.',
        inhalt: `<span class="label">TAGE PRO WOCHE</span>
          <div class="chips umbruch">${[2, 3, 4, 5, 6].map((n) => `<button class="chip gross ${Number(a.tage) === n ? 'an' : ''}" type="button" data-action="coach-setzen" data-feld="tage" data-wert="${n}" aria-pressed="${Number(a.tage) === n}">${n}</button>`).join('')}</div>
          <span class="label">MINUTEN PRO TRAINING</span>
          <div class="chips umbruch">${[45, 60, 75, 90].map((n) => `<button class="chip gross ${Number(a.minuten) === n ? 'an' : ''}" type="button" data-action="coach-setzen" data-feld="minuten" data-wert="${n}" aria-pressed="${Number(a.minuten) === n}">${n}</button>`).join('')}</div>`,
        fertig: !!a.tage && !!a.minuten,
      };
    case 'geraet':
      return { titel: 'Wo trainierst du?', text: 'Orbit wählt nur Übungen, die du dort machen kannst.', inhalt: `<div class="wahlen">${Object.entries(C.GERAETE).map(([id, z]) => karte('geraet', id, z.name, z.text, a.geraet === id)).join('')}</div>`, fertig: !!a.geraet };
    case 'stand': {
      const zeile = (lift, name) => {
        const m = (a.maxe || {})[lift] || {};
        return `<div class="max-zeile">
          <span class="max-name">${esc(name)}${m.ausTraining ? '<span class="label">AUS DEINEM TRAINING</span>' : ''}</span>
          <label class="field">kg<input id="max-${lift}-kg" inputmode="decimal" value="${esc(m.kg ? zahl(m.kg) : '')}" placeholder="–" data-input="coach-max" data-lift="${lift}" data-teil="kg"></label>
          <span class="mal">×</span>
          <label class="field">Wdh<input id="max-${lift}-wdh" inputmode="numeric" value="${esc(m.wdh || 1)}" data-input="coach-max" data-lift="${lift}" data-teil="wdh"></label>
        </div>`;
      };
      return {
        titel: 'Wo stehst du gerade?',
        text: 'Dein schwerster sauberer Satz, zum Beispiel 120 kg × 3. Orbit rechnet daraus dein Maximum und die Startgewichte. Felder ohne Wert lässt du einfach leer.',
        inhalt: `<div class="grid2">
            <label class="field">Körpergewicht kg<input id="coach-kg" inputmode="decimal" value="${esc(a.kg ? zahl(a.kg) : '')}" data-input="coach-feld" data-feld="kg"></label>
            <label class="field">Geschlecht<select data-change="coach-wahl" data-feld="geschlecht"><option value="m" ${a.geschlecht !== 'w' ? 'selected' : ''}>Mann</option><option value="w" ${a.geschlecht === 'w' ? 'selected' : ''}>Frau</option></select></label>
          </div>
          ${zeile('kniebeuge', 'Kniebeuge')}${zeile('bank', 'Bankdrücken')}${zeile('kreuzheben', 'Kreuzheben')}
          ${a.ziel === 'powerlifting'
            ? `<div class="grid2">
                <label class="field">Ziel-Total kg<input id="coach-total" inputmode="numeric" value="${esc(a.zielTotal || '')}" placeholder="z. B. 600" data-input="coach-feld" data-feld="zielTotal"></label>
                <label class="field">Nächster Wettkampf<input id="coach-wk" type="date" value="${esc(a.wettkampf || '')}" data-change="coach-wahl" data-feld="wettkampf"></label>
              </div>`
            : ''}`,
        fertig: true,
      };
    }
    case 'fokus':
      return {
        titel: 'Wo willst du besser werden?',
        text: 'Wähle deine Schwachstellen oder was dir wichtig ist. Mehrere gehen. Orbit gibt dafür passende Hilfsübungen dazu.',
        inhalt: `<div class="chips umbruch">${Object.entries(C.FOKUS).map(([id, name]) => {
          const an = (a.fokus || []).includes(id);
          return `<button class="chip gross ${an ? 'an' : ''}" type="button" data-action="coach-fokus" data-wert="${id}" aria-pressed="${an}">${esc(name.toUpperCase())}</button>`;
        }).join('')}</div>`,
        fertig: true,
      };
    default:
      return null;
  }
}

function viewFragen() {
  const schritt = Math.max(0, Math.min(SCHRITTE.length - 1, Number(zustand.schritt) || 0));
  if (schritt === 0) {
    return `<header class="head">
        <a class="zurueck-text" href="#/training">${icon('links', 18)} TRAINING</a>
        <span class="kicker">// PLAN-COACH</span>
        <h1>Dein Plan in 2 Minuten</h1>
        <span class="sub">6 FRAGEN · GRATIS · OHNE NETZ</span>
      </header>
      <section class="card ecken akzent">
        <p>Orbit macht mit dir eine Standortbestimmung: Ziel, Erfahrung, Zeit, Geräte, Bestwerte und Schwachstellen. Daraus baut der Coach deine Trainingspläne mit Haupt- und Hilfsübungen und rechnet die Startgewichte aus.</p>
        <p class="hint">Danach schaust du den Vorschlag an, tauschst oder löschst Übungen und übernimmst die Pläne. Alles läuft in der App, ohne KI-Dienst und ohne Kosten.</p>
        <button class="btn" type="button" data-action="coach-weiter">LOS GEHT'S ${icon('pfeil', 18)}</button>
        ${zustand.vorschlag ? `<a class="btn ghost" href="#/coach/vorschlag">LETZTEN VORSCHLAG ANSEHEN</a>` : ''}
      </section>`;
  }
  const f = frage(schritt);
  const letzte = schritt === SCHRITTE.length - 1;
  return `<header class="head">
      <button class="zurueck-text" type="button" data-action="coach-zurueck">${icon('links', 18)} ZURÜCK</button>
      <span class="kicker">// PLAN-COACH · FRAGE ${schritt} VON ${SCHRITTE.length - 1}</span>
      <div class="segmente" aria-hidden="true">${SCHRITTE.slice(1).map((_, i) => `<span class="${i + 1 < schritt ? 'voll' : i + 1 === schritt ? 'jetzt' : ''}"></span>`).join('')}</div>
      <h1>${esc(f.titel)}</h1>
    </header>
    <section class="card coach-frage">
      <p class="hint">${esc(f.text)}</p>
      ${f.inhalt}
    </section>
    <button class="btn" type="button" data-action="${letzte ? 'coach-erstellen' : 'coach-weiter'}" ${f.fertig ? '' : 'disabled'}>${letzte ? `PLAN ERSTELLEN ${icon('haken', 18)}` : `WEITER ${icon('pfeil', 18)}`}</button>`;
}

function standortKarte(stand, antworten) {
  const namen = { kniebeuge: 'KNIEBEUGE', bank: 'BANKDRÜCKEN', kreuzheben: 'KREUZHEBEN' };
  const kacheln = Object.keys(C.LIFTS).map((l) => `<div class="kachel ${stand.schwach === l ? 'schwach' : ''}">
      <span class="label">${namen[l]}</span>
      <b>${stand.maxe[l] ? `${esc(zahl(stand.maxe[l]))}<span class="einheit"> kg</span>` : '–'}</b>
      <small>${stand.relativ[l] ? `${esc(zahl(stand.relativ[l], 2))} × KÖRPERGEW.` : 'KEIN WERT'}</small>
    </div>`).join('');
  return `<section class="card ecken akzent">
      <span class="label">STANDORT · ${esc(stand.typ.toUpperCase())}</span>
      <div class="kacheln">${kacheln}</div>
      ${stand.total ? `<div class="kv"><span>Total <b class="akzent">${esc(zahl(stand.total))} kg</b></span>${stand.dots ? `<span>DOTS <b class="akzent">${esc(zahl(stand.dots, 1))}</b></span>` : ''}</div>` : '<p class="hint">Ohne Bestwerte rechnet Orbit keine Startgewichte. Du kannst sie später im Training eintragen.</p>'}
      ${stand.zeilen.map((z) => `<p>${esc(z)}</p>`).join('')}
      ${stand.zielText ? `<p class="hint">${esc(stand.zielText)}</p>` : ''}
      ${antworten.wettkampf ? `<p class="hint">Nächster Wettkampf: ${esc(new Date(antworten.wettkampf).toLocaleDateString('de-CH'))}.</p>` : ''}
      <p class="fuss">Maximum geschätzt nach Epley aus deinem besten Satz. DOTS vergleicht dein Total über alle Gewichtsklassen.</p>
    </section>`;
}

const ROLLE = { haupt: 'HAUPT', variante: 'VARIANTE', fokus: 'FOKUS', hilfe: 'HILFE', kondition: 'KONDITION' };

function tagKarte(t, i, antworten) {
  const saetze = t.uebungen.reduce((s, u) => s + (Number(u.saetze) || 0), 0);
  const zeilen = t.uebungen
    .map((u, j) => {
      const ue = uebungVon(u.uebungId);
      const meta = `${u.saetze} × ${u.wdh}${u.kg ? ` · ${zahl(u.kg)} KG` : ''}${u.notiz ? ` · ${u.notiz.toUpperCase()}` : ''}`;
      return `<li class="vorschlag-zeile">
        ${daumen(ue)}
        <span class="grow">
          <span class="kv"><b>${esc(ue.name)}</b><span class="rolle rolle-${esc(u.rolle)}">${ROLLE[u.rolle] || ''}</span></span>
          <span class="label">${esc(meta)}</span>
          ${u.warum ? `<span class="hint">${esc(u.warum)}</span>` : ''}
        </span>
        <span class="zeile-knoepfe">
          ${u.alternativen && u.alternativen.length ? `<button class="quadrat-icon rand" type="button" data-action="coach-tauschen" data-tag="${i}" data-i="${j}" aria-label="${esc(ue.name)} tauschen">${icon('tauschen', 18)}</button>` : ''}
          <button class="quadrat-icon rand" type="button" data-action="coach-weg" data-tag="${i}" data-i="${j}" aria-label="${esc(ue.name)} löschen">${icon('tonne', 18)}</button>
        </span>
      </li>`;
    })
    .join('');
  const imTag = new Set(t.uebungen.map((u) => u.uebungId));
  const pool = offenerTag === i
    ? `<div class="passend">
        ${C.passendeUebungen(antworten).map((g) => `<span class="label">${esc(g.titel.toUpperCase())}</span>
          ${g.ids.map((id) => {
            const ue = uebungVon(id);
            const drin = imTag.has(id);
            return `<button class="row row-btn" type="button" data-action="coach-dazu" data-tag="${i}" data-id="${esc(id)}" ${drin ? 'disabled' : ''}>${daumen(ue)}<span class="grow">${esc(ue.name)}</span><span class="tag-mini">${drin ? '✓' : '＋'}</span></button>`;
          }).join('')}`).join('')}
        <a class="link akzent" href="#/uebungen">GANZER ÜBUNGSPOOL ${icon('rechts', 14)}</a>
      </div>`
    : '';
  return `<section class="card plan-karte vorschlag-tag">
      <div class="plan-cover">${titelbild(t.bildText, t.motiv)}<span class="cover-text"><span class="label">TAG ${t.tag}</span><b>${esc(t.bildText)}</b></span></div>
      <div class="kv"><b class="plan-name">${esc(t.name)}</b><span class="label">${esc(saetze)} SÄTZE</span></div>
      <ol class="vorschlag-liste">${zeilen}</ol>
      <button class="btn gestrichelt" type="button" data-action="coach-pool" data-tag="${i}">${icon(offenerTag === i ? 'hoch' : 'plus', 18)} ${offenerTag === i ? 'SCHLIESSEN' : 'PASSENDE ÜBUNG DAZU'}</button>
      ${pool}
    </section>`;
}

function viewVorschlag() {
  const v = zustand.vorschlag;
  if (!v) {
    return `<header class="head"><a class="zurueck-text" href="#/training">${icon('links', 18)} TRAINING</a><span class="kicker">// PLAN-COACH</span><h1>Noch kein Vorschlag</h1></header>
      <button class="btn" type="button" data-action="coach-neu">FRAGEN BEANTWORTEN ${icon('pfeil', 18)}</button>`;
  }
  const hatPlaene = plan.plaene().length > 0;
  return `<header class="head">
      <a class="zurueck-text" href="#/training">${icon('links', 18)} TRAINING</a>
      <span class="kicker">// PLAN-COACH · VORSCHLAG</span>
      <h1>${esc(v.titel)}</h1>
      <span class="sub">${esc(v.tage.length)} PLÄNE · TAUSCHEN, LÖSCHEN, ERGÄNZEN, DANN ÜBERNEHMEN</span>
    </header>
    ${standortKarte(v.stand, zustand.antworten)}
    <section class="card">
      <span class="label">SO IST DEIN PLAN GEBAUT</span>
      <ul class="tipps">${[...v.gruende, ...v.extras].map((g) => `<li>${esc(g)}</li>`).join('')}</ul>
    </section>
    ${v.tage.map((t, i) => tagKarte(t, i, zustand.antworten)).join('')}
    <section class="card ecken akzent">
      <span class="label">ÜBERNEHMEN</span>
      ${hatPlaene
        ? `<p class="hint">Du hast schon ${plan.plaene().length} ${plan.plaene().length === 1 ? 'Plan' : 'Pläne'}. Deine bisherigen Trainings bleiben in jedem Fall gespeichert.</p>
           <button class="btn" type="button" data-action="coach-uebernehmen" data-art="dazu">ZU MEINEN PLÄNEN HINZUFÜGEN ${icon('plus', 18)}</button>
           <button class="btn ghost" type="button" data-action="coach-uebernehmen" data-art="ersetzen">ALTE PLÄNE ERSETZEN</button>`
        : `<button class="btn" type="button" data-action="coach-uebernehmen" data-art="dazu">PLÄNE ÜBERNEHMEN ${icon('haken', 18)}</button>`}
      <div class="knopf-reihe">
        <button class="btn ghost" type="button" data-action="coach-fragen">FRAGEN ÄNDERN</button>
        <button class="btn ghost" type="button" data-action="coach-erstellen">NEU BERECHNEN</button>
      </div>
    </section>`;
}

export function viewCoach(param = '') {
  if (param === 'vorschlag') return viewVorschlag();
  return viewFragen();
}

export function erstellen() {
  vorbelegen(false);
  const v = C.erstellePlan(zustand.antworten);
  zustand.vorschlag = { ...v, extras: v.extras || [] };
  sichern();
  return zustand.vorschlag;
}

export const aktionen = {
  async 'coach-neu'() {
    zuruecksetzenCoach();
    zustand.schritt = 1;
    sichern();
    location.hash = '#/coach';
    store.aktualisieren();
  },

  async 'coach-weiter'() {
    zustand.schritt = Math.min(SCHRITTE.length - 1, (Number(zustand.schritt) || 0) + 1);
    if (SCHRITTE[zustand.schritt] === 'stand') vorbelegen();
    sichern();
    store.aktualisieren();
  },

  async 'coach-zurueck'() {
    zustand.schritt = Math.max(0, (Number(zustand.schritt) || 0) - 1);
    sichern();
    store.aktualisieren();
  },

  async 'coach-fragen'() {
    zustand.schritt = 1;
    sichern();
    location.hash = '#/coach';
    store.aktualisieren();
  },

  async 'coach-setzen'(el) {
    const feld = el.dataset.feld;
    const wert = feld === 'tage' || feld === 'minuten' ? Number(el.dataset.wert) : el.dataset.wert;
    zustand.antworten[feld] = wert;
    sichern();
    store.aktualisieren();
  },

  async 'coach-wahl'(el) {
    zustand.antworten[el.dataset.feld] = el.value;
    sichern();
    // Wettkampfdatum gilt auch für den Countdown auf der Home-Seite
    if (el.dataset.feld === 'wettkampf') store.setEinstellungen({ ...store.getEinstellungen(), wettkampf: el.value });
  },

  async 'coach-feld'(el) {
    const n = leseZahl(el.value);
    zustand.antworten[el.dataset.feld] = n > 0 ? n : '';
    sichern();
    if (el.dataset.feld === 'zielTotal' && n > 0) store.setEinstellungen({ ...store.getEinstellungen(), zielTotal: n });
  },

  async 'coach-max'(el) {
    const a = zustand.antworten;
    a.maxe = a.maxe || {};
    const m = { ...(a.maxe[el.dataset.lift] || {}) };
    delete m.ausTraining;
    m[el.dataset.teil] = el.dataset.teil === 'wdh' ? Math.max(1, Math.round(leseZahl(el.value)) || 1) : leseZahl(el.value) || '';
    a.maxe[el.dataset.lift] = m;
    sichern();
  },

  async 'coach-fokus'(el) {
    const liste = new Set(zustand.antworten.fokus || []);
    if (liste.has(el.dataset.wert)) liste.delete(el.dataset.wert);
    else liste.add(el.dataset.wert);
    zustand.antworten.fokus = [...liste];
    sichern();
    store.aktualisieren();
  },

  async 'coach-erstellen'() {
    erstellen();
    offenerTag = -1;
    if (location.hash === '#/coach/vorschlag') store.aktualisieren();
    else location.hash = '#/coach/vorschlag';
  },

  async 'coach-tauschen'(el) {
    const u = zustand.vorschlag.tage[Number(el.dataset.tag)].uebungen[Number(el.dataset.i)];
    if (!u || !u.alternativen || !u.alternativen.length) return;
    const neu = u.alternativen.shift();
    u.alternativen.push(u.uebungId);
    u.uebungId = neu;
    // Startgewicht gilt nur für die ursprüngliche Hauptübung
    if (!Object.values(C.LIFTS).includes(neu)) {
      u.kg = 0;
      u.notiz = '';
    }
    sichern();
    store.aktualisieren();
  },

  async 'coach-weg'(el) {
    const t = zustand.vorschlag.tage[Number(el.dataset.tag)];
    const [weg] = t.uebungen.splice(Number(el.dataset.i), 1);
    sichern();
    store.aktualisieren();
    if (weg) toast(`${uebungVon(weg.uebungId).name} entfernt`);
  },

  async 'coach-pool'(el) {
    const i = Number(el.dataset.tag);
    offenerTag = offenerTag === i ? -1 : i;
    store.aktualisieren();
  },

  async 'coach-dazu'(el) {
    const t = zustand.vorschlag.tage[Number(el.dataset.tag)];
    const u = uebungVon(el.dataset.id);
    if (t.uebungen.some((x) => x.uebungId === u.id)) return;
    const grund = u.art === 'Grundübung';
    t.uebungen.push({ uebungId: u.id, saetze: 3, wdh: grund ? 8 : 12, kg: 0, notiz: '', rolle: 'hilfe', warum: 'Von dir dazugenommen.', alternativen: [] });
    sichern();
    store.aktualisieren();
    toast(`${u.name} dazugenommen`);
  },

  async 'coach-uebernehmen'(el) {
    const v = zustand.vorschlag;
    if (!v) return;
    const tage = v.tage.filter((t) => t.uebungen.length);
    if (!tage.length) throw new Error('Der Vorschlag hat keine Übungen mehr');
    if (el.dataset.art === 'ersetzen') {
      const alt = plan.plaene();
      if (!confirm(`${alt.length} ${alt.length === 1 ? 'bisherigen Plan' : 'bisherige Pläne'} löschen und durch den Vorschlag ersetzen? Deine gespeicherten Trainings bleiben.`)) return;
      for (const p of alt) await plan.planLoeschen(p.id);
    }
    for (const t of tage) {
      await plan.neuerPlan(
        t.name,
        t.uebungen.map((u) => ({ id: u.uebungId, saetze: u.saetze, wdh: u.wdh, kg: u.kg, notiz: u.notiz })),
        { bildText: t.bildText, motiv: t.motiv }
      );
    }
    toast(`${tage.length} ${tage.length === 1 ? 'Plan' : 'Pläne'} vom Coach übernommen`);
    location.hash = '#/training';
  },
};

export const formulare = {};
