// Fitness: Trainingstag loggen, Vorschläge, Fortschritt, Essen, Block bauen, Übungs-Pool.
import * as store from '../store.js';
import { iso, parseIso, addMonate, vorschlag, kcal, serie, naechsteTag, aktuellerBlock, blockEnde, baueBlock } from '../logic.js';
import { VORLAGE, MUSKELGRUPPEN, TYPEN } from '../seed.js';
import { kopf, esc, slot, leer, toast } from '../ui.js';

const FARBE = '#FF7A3D';
let aktivTag = null;

const pool = () => store.alle('uebungen');
const uebungVon = (id) =>
  pool().find((u) => u.id === id) || { id, name: id, gruppe: '', typ: 'Zusatz', geraet: '', met: 5, schritt: 0, bild: '' };
const kg = () => Number(store.getEinstellungen().kg) || 83;
const kcalZiel = () => Number(store.getEinstellungen().kcalZiel) || 2600;
const datumDe = (d) => (d ? d.toLocaleDateString('de-CH') : '–');

function sparkline(werte) {
  if (werte.length < 2) return leer('Noch zu wenig Einheiten für eine Kurve.');
  const w = 300;
  const h = 70;
  const pad = 6;
  const max = Math.max(...werte.map((v) => v.e1rm));
  const min = Math.min(...werte.map((v) => v.e1rm));
  const spanne = Math.max(1, max - min);
  const punkte = werte.map((v, i) => [
    (pad + (i * (w - 2 * pad)) / (werte.length - 1)).toFixed(1),
    (h - pad - ((v.e1rm - min) / spanne) * (h - 2 * pad)).toFixed(1),
  ]);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Verlauf der geschätzten Maximalkraft">
    <polyline points="${punkte.map((p) => p.join(',')).join(' ')}" fill="none" stroke="${FARBE}" stroke-width="2.5" stroke-linejoin="round"/>
    ${punkte.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${FARBE}"/>`).join('')}
  </svg>
  <div class="kv"><span>Start ${werte[0].e1rm} kg</span><span>Zuletzt ${werte[werte.length - 1].e1rm} kg</span></div>`;
}

function hero(titel) {
  return `<div class="hero" style="--c:${FARBE}">
    <span class="hero-label">${esc(titel)}</span>
    <div class="persp"><div class="spin">
      <div class="rod"></div>
      <div class="plate p1"></div><div class="plate p2"></div>
      <div class="plate p3"></div><div class="plate p4"></div>
    </div></div>
  </div>`;
}

export function viewFitness() {
  const plan = store.alle('plan');
  const training = store.alle('training');
  const einheiten = store.alle('einheiten');
  const block = aktuellerBlock(plan);
  const blockPlan = plan.filter((p) => p.block === block);
  const tage = [...new Set(blockPlan.map((p) => p.tag))].sort();
  const naechster = naechsteTag(blockPlan, einheiten);
  const tag = aktivTag && tage.includes(aktivTag) ? aktivTag : naechster;
  const zeilen = blockPlan.filter((p) => p.tag === tag).sort((a, b) => a.reihenfolge - b.reihenfolge);
  const tagName = zeilen[0] ? zeilen[0].tagName : '';
  const ende = blockEnde(plan, block);
  const heuteIso = iso();
  const kcalHeute = einheiten.filter((e) => e.datum === heuteIso).reduce((s, e) => s + (Number(e.kcal) || 0), 0);
  const essenHeute = store.alle('essen').filter((e) => e.datum === heuteIso);
  const kcalEssen = essenHeute.reduce((s, e) => s + (Number(e.kcal) || 0), 0);

  const chips = tage
    .map((t) => `<button type="button" class="chip ${t === tag ? 'on' : ''}" data-action="tag" data-val="${esc(t)}">Tag ${esc(t)}</button>`)
    .join('');

  const uebungen = zeilen
    .map((z) => {
      const u = uebungVon(z.uebungId);
      if (u.typ === 'Ausdauer') {
        return `<div class="ex">
          <div class="ex-head">${slot(u.bild, FARBE, u.name[0])}<div class="grow"><b>${esc(u.name)}</b><span class="hint">${esc(z.dauer)} min locker</span></div></div>
        </div>`;
      }
      const v = vorschlag(u, training.filter((t) => t.uebungId === u.id));
      const gewicht = v.gewicht ?? z.startgewicht;
      const rpe = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]
        .map((r) => `<option value="${r}" ${r === 8 ? 'selected' : ''}>${r}</option>`)
        .join('');
      return `<div class="ex">
        <div class="ex-head">${slot(u.bild, FARBE, u.name[0])}<div class="grow"><b>${esc(u.name)}</b><span class="tag-mini">${esc(z.saetze)} × ${esc(z.wdh)}</span></div></div>
        <p class="hint">${esc(v.text)}</p>
        <div class="ex-inputs">
          <label>kg<input name="g-${esc(z.id)}" type="number" step="0.5" inputmode="decimal" value="${esc(gewicht)}"></label>
          <label>Wdh<input name="w-${esc(z.id)}" type="number" inputmode="numeric" value="${esc(z.wdh)}"></label>
          <label>RPE<select name="r-${esc(z.id)}">${rpe}</select></label>
        </div>
      </div>`;
    })
    .join('');

  const logForm = zeilen.length
    ? `<form class="card" data-form="log-tag">
        <span class="label">Einheit · Tag ${esc(tag)} · ${esc(tagName)}</span>
        ${uebungen}
        <label class="field">Dauer in Minuten<input name="minuten" type="number" inputmode="numeric" value="60"></label>
        <button class="btn" type="submit">Einheit loggen</button>
        <p class="hint">Die Kalorien sind eine grobe Faustregel, kein Messwert.</p>
      </form>`
    : `<section class="card">${leer('Dieser Block hat noch keine Trainingstage.')}</section>`;

  const fortschritt = pool()
    .filter((u) => u.typ === 'Haupt')
    .map((u) => {
      const s = serie(u.id, training);
      return `<div class="prog">
        <div class="kv"><b>${esc(u.name)}</b><span class="mono">${s.length ? s[s.length - 1].e1rm + ' kg' : '–'}</span></div>
        ${sparkline(s)}
      </div>`;
    })
    .join('');

  const einheitenListe =
    [...einheiten]
      .sort((a, b) => b.datum.localeCompare(a.datum))
      .slice(0, 5)
      .map(
        (e) => `<div class="row">
          <span class="mono">${esc(e.datum)}</span>
          <span class="grow">Tag ${esc(e.tag)} · ${esc(e.minuten)} min</span>
          <span class="mono">${esc(e.kcal)} kcal</span>
        </div>`
      )
      .join('') || leer('Noch keine Einheiten.');

  const essenListe = essenHeute
    .map(
      (e) => `<div class="row">
        <span class="grow">${esc(e.mahlzeit)}</span>
        <span class="mono">${esc(e.kcal)} kcal</span>
        <button class="icon" type="button" data-action="essen-del" data-id="${esc(e.id)}" aria-label="${esc(e.mahlzeit)} löschen">×</button>
      </div>`
    )
    .join('') || leer('Heute noch nichts eingetragen.');

  return `${kopf('FITNESS', 'Training', `Block ${block} · bis ${datumDe(ende)}`, FARBE)}
    ${hero(zeilen[0] ? `${zeilen[0].tagName.toUpperCase()} · TAG ${tag}` : 'KEIN PLAN')}
    <div class="chips">${chips}</div>
    ${logForm}
    <section class="card">
      <span class="label">Heute</span>
      <div class="kv"><span>Training verbrannt</span><b class="mono">~${kcalHeute} kcal</b></div>
      <div class="kv"><span>Gegessen</span><b class="mono">${kcalEssen} / ${kcalZiel()} kcal</b></div>
      ${essenListe}
      <form data-form="essen" class="grid-form">
        <label class="field">Mahlzeit<input name="mahlzeit" required placeholder="z. B. Mittagessen"></label>
        <label class="field">kcal<input name="kcal" type="number" inputmode="numeric"></label>
        <label class="field">Eiweiß g<input name="eiweiss" type="number" inputmode="numeric"></label>
        <button class="btn ghost" type="submit">Essen eintragen</button>
      </form>
    </section>
    <section class="card"><span class="label">Fortschritt · geschätzte Maximalkraft</span>${fortschritt}</section>
    <section class="card"><span class="label">Letzte Einheiten</span>${einheitenListe}</section>
    <section class="card">
      <span class="label">Block ${block}</span>
      <p class="hint">Läuft bis ${datumDe(ende)}. Beim neuen Block tauscht der Plan die Zusatzübungen gegen die am längsten nicht trainierten aus dem Pool.</p>
      <button class="btn ghost" type="button" data-action="neuer-block">Nächsten Block bauen</button>
    </section>
    <a class="link" href="#/uebungen">Übungs-Pool öffnen →</a>`;
}

export function viewUebungen() {
  const liste = [...pool()].sort((a, b) => a.gruppe.localeCompare(b.gruppe) || a.name.localeCompare(b.name));
  const gruppen = [...new Set(liste.map((u) => u.gruppe))];
  const abschnitte = gruppen
    .map(
      (g) => `<section class="card">
        <span class="label">${esc(g)}</span>
        ${liste
          .filter((u) => u.gruppe === g)
          .map(
            (u) => `<div class="row">
              ${slot(u.bild, FARBE, u.name[0])}
              <div class="grow"><b>${esc(u.name)}</b><div class="hint">${esc(u.typ)} · ${esc(u.geraet)} · MET ${esc(u.met)}</div></div>
              <button class="icon" type="button" data-action="uebung-del" data-id="${esc(u.id)}" aria-label="${esc(u.name)} entfernen">×</button>
            </div>`
          )
          .join('')}
      </section>`
    )
    .join('');
  return `${kopf('FITNESS · POOL', 'Übungs-Pool', `${liste.length} Übungen`, FARBE)}
    <a class="link" href="#/fitness">← zurück zum Training</a>
    <form class="card" data-form="uebung-neu">
      <span class="label">Neue Übung</span>
      <label class="field">Name<input name="name" required></label>
      <div class="grid2">
        <label class="field">Muskelgruppe<select name="gruppe">${MUSKELGRUPPEN.map((g) => `<option>${g}</option>`).join('')}</select></label>
        <label class="field">Typ<select name="typ">${TYPEN.map((t) => `<option>${t}</option>`).join('')}</select></label>
        <label class="field">Gerät<input name="geraet" value="Langhantel"></label>
        <label class="field">MET<input name="met" type="number" step="0.5" value="5"></label>
        <label class="field">Schritt kg<input name="schritt" type="number" step="0.25" value="1.25"></label>
        <label class="field">Bild<input name="bild" placeholder="assets/uebungen/kniebeuge.jpg"></label>
      </div>
      <button class="btn" type="submit">Übung speichern</button>
    </form>
    ${abschnitte}`;
}

function slug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const aktionen = {
  async tag(el) {
    aktivTag = el.dataset.val;
    store.aktualisieren();
  },

  async 'neuer-block'() {
    const plan = store.alle('plan');
    const nr = aktuellerBlock(plan);
    if (!nr) throw new Error('Kein bestehender Block gefunden');
    const start = addMonate(parseIso(plan.find((p) => p.block === nr).start), 3);
    const zeilen = baueBlock({
      vorlage: VORLAGE,
      pool: pool(),
      training: store.alle('training'),
      blockNr: nr + 1,
      start,
    });
    await store.speichernViele('plan', zeilen);
    aktivTag = null;
    toast(`Block ${nr + 1} gebaut, ab ${start.toLocaleDateString('de-CH')}`);
  },

  async 'uebung-del'(el) {
    await store.entfernen('uebungen', el.dataset.id);
    toast('Übung entfernt');
  },

  async 'essen-del'(el) {
    await store.entfernen('essen', el.dataset.id);
  },
};

export const formulare = {
  async 'log-tag'(form) {
    const plan = store.alle('plan');
    const block = aktuellerBlock(plan);
    const tag = aktivTag || naechsteTag(plan.filter((p) => p.block === block), store.alle('einheiten'));
    const zeilen = plan.filter((p) => p.block === block && p.tag === tag);
    const f = new FormData(form);
    const minuten = Number(f.get('minuten')) || 0;
    const datum = iso();
    const saetze = [];
    let metSumme = 0;
    for (const z of zeilen) {
      const u = uebungVon(z.uebungId);
      metSumme += Number(u.met) || 0;
      if (u.typ === 'Ausdauer') continue;
      const gewicht = Number(f.get(`g-${z.id}`)) || 0;
      const wdh = Number(f.get(`w-${z.id}`)) || 0;
      const rpe = Number(f.get(`r-${z.id}`)) || 0;
      for (let s = 1; s <= Number(z.saetze); s++) {
        saetze.push({ datum, uebungId: z.uebungId, satz: s, zielWdh: Number(z.wdh), wdh, gewicht, rpe });
      }
    }
    const mittelMet = zeilen.length ? metSumme / zeilen.length : 5;
    const wert = kcal(mittelMet, kg(), minuten);
    if (saetze.length) await store.speichernViele('training', saetze);
    await store.speichern('einheiten', { datum, tag, minuten, kcal: wert, notiz: '' });
    aktivTag = null;
    toast(`Einheit gespeichert · ca. ${wert} kcal`);
  },

  async essen(form) {
    const f = new FormData(form);
    const mahlzeit = String(f.get('mahlzeit') || '').trim();
    if (!mahlzeit) throw new Error('Bitte eine Mahlzeit eintragen');
    await store.speichern('essen', {
      datum: iso(),
      mahlzeit,
      kcal: Number(f.get('kcal')) || 0,
      eiweiss: Number(f.get('eiweiss')) || 0,
    });
    form.reset();
    toast('Essen eingetragen');
  },

  async 'uebung-neu'(form) {
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) throw new Error('Bitte einen Namen eintragen');
    await store.speichern('uebungen', {
      id: `${slug(name) || 'uebung'}-${Date.now().toString(36).slice(-4)}`,
      name,
      gruppe: String(f.get('gruppe')),
      typ: String(f.get('typ')),
      geraet: String(f.get('geraet') || ''),
      met: Number(f.get('met')) || 3,
      schritt: Number(f.get('schritt')) || 0,
      bild: String(f.get('bild') || '').trim(),
    });
    form.reset();
    toast('Übung im Pool gespeichert');
  },
};
