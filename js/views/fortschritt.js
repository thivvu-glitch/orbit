// Fitness · Fortschritt: Block in 12 Wochen, geschätzte Bestwerte, Hinweise des Coachs, letzte Einheiten.
import * as store from '../store.js';
import { serie, coachHinweise, parseIso, addTage, baueBlock, aktuellerBlock, PHASEN, BLOCK_WOCHEN } from '../logic.js';
import { VORLAGE } from '../seed.js';
import { kopf, esc, leer, toast } from '../ui.js';
import { FARBE, pool, blockInfo, aktiverGym, gymGeraete, fitnessNav } from './fit.js';

let gewaehlt = '';

function blockKarte(block, woche) {
  const zellen = Array.from({ length: BLOCK_WOCHEN }, (_, i) => {
    const w = i + 1;
    const phase = PHASEN.find((p) => w >= p.von && w <= p.bis);
    const cls = w === woche ? 'jetzt' : w < woche ? 'vorbei' : phase.name === PHASEN[0].name ? 'aufbau' : '';
    return `<span class="woche ${cls}" title="Woche ${w} · ${phase.name}"></span>`;
  }).join('');
  const labels = PHASEN.map((p) => {
    const breite = Math.min(p.bis, BLOCK_WOCHEN) - p.von + 1;
    const aktiv = woche >= p.von && woche <= p.bis;
    return `<span style="flex:${breite}" class="${aktiv ? 'akzent' : ''}">${esc(p.name)}</span>`;
  }).join('');
  return `<section class="card">
    <div class="kv"><span class="label">Block ${esc(block)} · 12 Wochen</span><span class="label akzent">Woche ${Math.min(woche, BLOCK_WOCHEN)}</span></div>
    <div class="wochen" style="--c:${FARBE}">${zellen}</div>
    <div class="phasen">${labels}</div>
  </section>`;
}

function kurve(werte) {
  if (werte.length < 2) return leer('Noch zu wenig Einheiten für eine Kurve. Nach zwei Trainings siehst du hier deinen Verlauf.');
  const w = 326;
  const h = 120;
  const max = Math.max(...werte.map((v) => v.e1rm));
  const min = Math.min(...werte.map((v) => v.e1rm));
  const spanne = Math.max(4, max - min);
  const unten = min - spanne * 0.15;
  const oben = max + spanne * 0.25;
  const pts = werte.map((v, i) => [12 + (i * (w - 24)) / (werte.length - 1), h - 10 - ((v.e1rm - unten) / (oben - unten)) * (h - 20)]);
  const linie = pts.map((p) => p.map((x) => x.toFixed(1)).join(',')).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  const tag = (d) => `${Number(d.slice(8))}.${Number(d.slice(5, 7))}.`;
  return `<svg class="kurve" viewBox="0 0 ${w} ${h}" role="img" aria-label="Geschätzter Bestwert von ${werte[0].e1rm} auf ${werte[werte.length - 1].e1rm} kg">
      ${[10, h / 2, h - 10].map((y) => `<line x1="0" x2="${w}" y1="${y}" y2="${y}" class="gitter"/>`).join('')}
      <polyline points="${linie}" fill="none" stroke="${FARBE}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#05070D" stroke="${FARBE}" stroke-width="2"/>`).join('')}
      <text x="${(lx - 8).toFixed(1)}" y="${(ly - 8).toFixed(1)}" text-anchor="end" class="wert">${werte[werte.length - 1].e1rm} kg</text>
    </svg>
    <div class="achse"><span>${tag(werte[0].datum)}</span><span>${tag(werte[werte.length - 1].datum)}</span></div>`;
}

export function viewFortschritt() {
  const { block, woche, phase, start } = blockInfo();
  const training = store.alle('training');
  const haupt = pool().filter((u) => u.typ === 'Haupt');
  const auswahl = haupt.find((u) => u.id === gewaehlt) || haupt[0];
  const s = auswahl ? serie(auswahl.id, training) : [];

  const chips = haupt
    .map((u) => `<button type="button" class="chip ${auswahl && u.id === auswahl.id ? 'on' : ''}" data-action="fort-uebung" data-val="${esc(u.id)}">${esc(u.name)}</button>`)
    .join('');

  const kacheln = haupt
    .map((u) => {
      const r = serie(u.id, training);
      const jetzt = r.length ? r[r.length - 1].e1rm : null;
      const diff = r.length >= 2 ? jetzt - r[0].e1rm : null;
      const diffText = !r.length ? 'noch keine Daten' : diff == null ? 'erste Einheit' : diff > 0 ? `+${diff} kg seit ${r.length} Einheiten` : diff < 0 ? `${diff} kg` : '± 0 kg';
      return `<div class="kachel"><span class="label">${esc(u.name)}</span><b>${jetzt != null ? `${jetzt} kg` : '–'}</b><small class="${diff > 0 ? 'akzent' : ''}">${esc(diffText)}</small></div>`;
    })
    .join('');

  const hinweise = coachHinweise(haupt, training);
  const einheiten = [...store.alle('einheiten')].sort((a, b) => String(b.datum).localeCompare(String(a.datum))).slice(0, 5);
  const ende = start ? addTage(parseIso(start), BLOCK_WOCHEN * 7) : null;

  return `${kopf('Coach & Fortschritt', 'Fortschritt', 'Aus deinen Sätzen berechnet', FARBE)}
    ${fitnessNav('fortschritt')}
    ${blockKarte(block, woche)}
    <section class="card">
      <span class="label">Bestwert geschätzt (e1RM)</span>
      <div class="chips" style="--c:${FARBE}">${chips}</div>
      ${kurve(s)}
    </section>
    <div class="kacheln">${kacheln}</div>
    <section class="card coach" style="--c:${FARBE}">
      <span class="label">Coach · mit Begründung</span>
      <p>Jetzt: Phase ${esc(phase.name)}. Das Gewicht für jeden Satz rechnet der Coach aus deinem letzten Training und dem RPE.</p>
      ${hinweise.length ? hinweise.map((h) => `<p>${esc(h)}</p>`).join('') : '<p class="hint">Nach zwei bis drei Trainings stehen hier Hinweise, zum Beispiel wenn eine Übung nicht mehr steigt.</p>'}
    </section>
    <section class="card">
      <span class="label">Letzte Einheiten</span>
      ${einheiten.length
        ? einheiten.map((e) => `<div class="row"><span class="mono">${esc(e.datum)}</span><span class="grow">Tag ${esc(e.tag)} · ${esc(e.minuten)} min</span><span class="mono">~${esc(e.kcal)} kcal</span></div>`).join('')
        : leer('Noch keine Einheiten.')}
    </section>
    <section class="card">
      <span class="label">Nächster Block</span>
      <p class="hint">Block ${esc(block)} läuft bis ${ende ? ende.toLocaleDateString('de-CH') : '–'}. Der nächste Block tauscht die wechselnden Übungen gegen die am längsten nicht trainierten aus dem Pool, passend zu den Geräten im ${esc(aktiverGym().name)}.</p>
      <button class="btn ghost" type="button" data-action="neuer-block">Nächsten Block bauen</button>
    </section>`;
}

export const aktionen = {
  async 'fort-uebung'(el) {
    gewaehlt = el.dataset.val;
    store.aktualisieren();
  },

  async 'neuer-block'() {
    const plan = store.alle('plan');
    const block = aktuellerBlock(plan);
    const start = (plan.find((p) => Number(p.block) === block) || {}).start;
    if (!block || !start) throw new Error('Kein bestehender Block gefunden');
    if (!confirm(`Block ${block + 1} jetzt bauen? Er beginnt nach Block ${block}.`)) return;
    const neuStart = addTage(parseIso(start), BLOCK_WOCHEN * 7);
    const zeilen = baueBlock({
      vorlage: VORLAGE,
      pool: pool(),
      training: store.alle('training'),
      blockNr: block + 1,
      start: neuStart,
      geraete: gymGeraete(aktiverGym()),
    });
    await store.speichernViele('plan', zeilen);
    toast(`Block ${block + 1} gebaut, ab ${neuStart.toLocaleDateString('de-CH')}`);
  },
};

export const formulare = {};
