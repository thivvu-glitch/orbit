// Fitness · Heute: Gym wählen, Tagesplan mit Fotos und Gewichten, Coach-Vorschlag, Training starten.
import * as store from '../store.js';
import { naechsteTag, zielFuer, zielGewicht } from '../logic.js';
import { GERAETE } from '../seed.js';
import { kopf, esc, leer, toast } from '../ui.js';
import { FARBE, uebungVon, blockInfo, gyms, aktiverGym, gymGeraete, hatGeraet, fitnessNav, vorschau, zahlDe } from './fit.js';
import { ladeSitzung } from './training.js';

let aktivTag = null;
let gymForm = ''; // '' = zu, 'neu' oder die Gym-ID zum Bearbeiten

function gymKarte() {
  const aktiv = aktiverGym();
  const chips = gyms()
    .map((g) => `<button type="button" class="gym-btn ${g.id === aktiv.id ? 'on' : ''}" data-action="gym-waehlen" data-id="${esc(g.id)}" aria-pressed="${g.id === aktiv.id}">${esc(g.name)}</button>`)
    .join('');
  let form = '';
  if (gymForm) {
    const g = gymForm === 'neu' ? { id: '', name: '', geraete: GERAETE.join(',') } : gyms().find((x) => x.id === gymForm) || aktiv;
    const hat = new Set(gymGeraete(g));
    form = `<form data-form="gym-speichern" class="stack">
      <input type="hidden" name="id" value="${esc(g.id)}">
      <label class="field">Name<input name="name" required value="${esc(g.name)}" placeholder="z. B. Zweitgym"></label>
      <fieldset class="geraete"><legend class="label">Geräte in diesem Gym</legend>
        ${GERAETE.map((x) => `<label class="geraet-check"><input type="checkbox" name="geraet" value="${esc(x)}" ${hat.has(x) ? 'checked' : ''}> ${esc(x)}</label>`).join('')}
      </fieldset>
      <div class="zeile2">
        <button class="btn" type="submit">Gym speichern</button>
        <button class="btn ghost" type="button" data-action="gym-form" data-id="">Abbrechen</button>
      </div>
    </form>`;
  }
  return `<section class="card">
    <div class="kv"><span class="label">Gym · Geräte für den Plan</span><button class="mini" type="button" data-action="gym-form" data-id="${esc(aktiv.id)}">Geräte anpassen</button></div>
    <div class="segs">${chips}<button type="button" class="gym-btn plus" data-action="gym-form" data-id="neu" aria-label="Gym hinzufügen">+</button></div>
    ${form}
  </section>`;
}

export function viewFitness() {
  const { blockPlan, block, phase, wocheAnzeige } = blockInfo();
  const einheiten = store.alle('einheiten');
  const training = store.alle('training');
  const tage = [...new Set(blockPlan.map((p) => p.tag))].sort();
  const naechster = naechsteTag(blockPlan, einheiten);
  const tag = aktivTag && tage.includes(aktivTag) ? aktivTag : naechster;
  const zeilen = blockPlan.filter((p) => p.tag === tag).sort((a, b) => a.reihenfolge - b.reihenfolge);
  const tagName = zeilen[0] ? zeilen[0].tagName : '';
  const gym = aktiverGym();
  const sitzung = ladeSitzung();
  const jetzt = new Date();
  const datum = jetzt.toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'numeric' });

  let minuten = 0;
  let coach = '';
  const rows = zeilen
    .map((z, i) => {
      const u = uebungVon(z.uebungId);
      let ziel = '';
      let gewicht = '';
      if (u.typ === 'Ausdauer') {
        minuten += Number(z.dauer) || 30;
        ziel = `${z.dauer || 30} min locker`;
      } else {
        const zz = zielFuer(u, z, phase);
        const zg = zielGewicht({ uebung: u, planZeile: z, training, ziel: zz });
        minuten += zz.saetze * 3;
        ziel = `${zz.saetze}×${zz.wdh} · RPE ${zahlDe(zz.rpe)}`;
        gewicht = zg.gewicht != null ? `${zahlDe(zg.gewicht)} kg` : '';
        if (!coach && u.typ === 'Haupt') coach = `${u.name}: ${zg.text}`;
      }
      const fehlt = hatGeraet(u, gym) ? '' : '<span class="pill grau">Gerät fehlt</span>';
      return `<a class="plan-zeile" href="#/uebung/${esc(u.id)}">
        ${vorschau(u)}
        <span class="grow"><b>${esc(u.name)}</b><span class="mono klein">${esc(ziel)}</span></span>
        ${fehlt}<span class="mono ${i === 0 ? 'akzent' : ''}">${esc(gewicht)}</span>
      </a>`;
    })
    .join('');

  const tagChips = tage
    .map((t) => `<button type="button" class="chip ${t === tag ? 'on' : ''}" data-action="tag" data-val="${esc(t)}">Tag ${esc(t)}</button>`)
    .join('');

  const laeuft = sitzung && sitzung.tag === tag;
  const startKnopf = zeilen.length
    ? `<button class="btn big" type="button" data-action="training-start" data-tag="${esc(tag)}">${laeuft ? 'Training fortsetzen →' : 'Training starten →'}</button>`
    : '';

  const phaseText = `Phase ${phase.name} (Woche ${wocheAnzeige} von 12): ${phase.name === 'Aufbau' ? 'mehr Wiederholungen, mittleres Gewicht' : phase.name === 'Kraft' ? 'weniger Wiederholungen, schwerer' : phase.name === 'Peak' ? 'wenige schwere Wiederholungen' : 'leichter, danach neue Bestwerte schätzen'}.`;

  return `${kopf(`Fitness · ${datum}`, 'Heute', `Block ${block} · ${phase.name} · Woche ${wocheAnzeige}/12`, FARBE)}
    ${fitnessNav('fitness')}
    ${gymKarte()}
    <div class="chips" style="--c:${FARBE}">${tagChips}</div>
    <section class="card">
      <div class="kv"><span class="label">Tag ${esc(tag || '–')} · ${esc(tagName)}</span><span class="label akzent">${zeilen.length} Übungen · ~${minuten} min</span></div>
      ${rows || leer(blockPlan.length ? 'Für diesen Tag gibt es noch keine Übungen.' : 'Noch kein Plan. Öffne Orbit einmal mit Netz, dann wird er aus der Übungsdatenbank gebaut.')}
    </section>
    <section class="card coach" style="--c:${FARBE}">
      <span class="label">Coach · Vorschlag</span>
      <p>${esc(phaseText)}</p>
      ${coach ? `<p>${esc(coach)}</p>` : ''}
    </section>
    ${startKnopf}`;
}

export const aktionen = {
  async tag(el) {
    aktivTag = el.dataset.val;
    store.aktualisieren();
  },

  async 'gym-waehlen'(el) {
    gymForm = '';
    store.setEinstellungen({ gymId: el.dataset.id });
  },

  async 'gym-form'(el) {
    const id = el.dataset.id || '';
    gymForm = gymForm === id ? '' : id;
    store.aktualisieren();
  },
};

export const formulare = {
  async 'gym-speichern'(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte einen Namen eintragen');
    const geraete = f.getAll('geraet').map(String);
    if (!geraete.length) throw new Error('Bitte mindestens ein Gerät wählen');
    const id = String(f.get('id') || '') || `gym-${Date.now().toString(36)}`;
    // Beim ersten eigenen Gym das Standard-Gym mitspeichern, damit es im Sheet steht
    if (!store.alle('gyms').length && id !== 'gym-haupt') await store.speichern('gyms', { ...aktiverGym() });
    await store.speichern('gyms', { id, name, geraete: geraete.join(',') });
    gymForm = '';
    store.setEinstellungen({ gymId: id });
    toast(`${name} gespeichert`);
  },
};
