// Home: Ernährung heute und gestern mit Bewertung, die letzten 7 Tage, Körpergewicht, Kraft.
import * as store from '../store.js';
import { iso, parseIso, zahl, leseZahl, WOCHENTAG, aktuellesGewicht, gewichtSerie, wochenStatistik } from '../logic.js';
import { esc, toast } from '../ui.js';
import { BIG3 } from '../uebungsdb.js';
import * as E from '../energie.js';
import { profil, zielId, proteinZiel, icon, linie } from './fit.js';
import { ladeSitzung } from './training.js';

const tagKurz = (datum) => {
  const d = parseIso(datum);
  return `${WOCHENTAG[d.getDay()]} ${d.toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit' })}`;
};
const vorzeichen = (n, stellen = 0) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${zahl(Math.abs(n), stellen)}`;
const prozent = (teil, ganz) => (ganz > 0 ? Math.max(0, Math.min(100, Math.round((teil / ganz) * 100))) : 0);

export function kraftKachel({ id, kurz }) {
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

function datenFuerEnergie() {
  return { essen: store.alle('essen'), einheiten: store.alle('einheiten'), profil: profil() };
}

function energieHeute(heute) {
  const daten = datenFuerEnergie();
  const t = E.tag(iso(heute), daten);
  const stand = E.heuteStand(t, zielId());
  const pz = proteinZiel();
  if (t.verbrauch == null) {
    return `<section class="card ecken akzent">
      <div class="kv"><span class="label">ERNÄHRUNG · HEUTE</span><a class="link" href="#/essen">EINTRAGEN ${icon('rechts', 14)}</a></div>
      <div class="energie-zahlen zwei"><div><b>${esc(zahl(t.gegessen, 0))}</b><span class="label">KCAL GEGESSEN</span></div><div><b>${esc(zahl(t.protein, 0))}<span class="einheit"> g</span></b><span class="label">PROTEIN</span></div></div>
      <p class="hint">Damit Orbit deinen Verbrauch schätzen und sagen kann, ob deine Kalorien passen, braucht es deine Grösse und dein Alter.</p>
      <a class="btn ghost" href="#/einstellungen/koerper">ANGABEN EINTRAGEN ${icon('pfeil', 18)}</a>
    </section>`;
  }
  const skala = Math.max(stand.ziel, t.gegessen) * 1.08;
  return `<section class="card ecken akzent">
    <div class="kv"><span class="label">ERNÄHRUNG · HEUTE</span><a class="link" href="#/essen">EINTRAGEN ${icon('rechts', 14)}</a></div>
    <div class="energie-zahlen">
      <div><b>${esc(zahl(t.gegessen, 0))}</b><span class="label">GEGESSEN</span></div>
      <div><b class="akzent">${esc(zahl(stand.ziel, 0))}</b><span class="label">DEIN ZIEL</span></div>
      <div><b>${esc(zahl(t.verbrauch, 0))}</b><span class="label">VERBRAUCH</span></div>
    </div>
    <div class="ziel-balken ${stand.stufe === 'nein' ? 'drueber' : ''}" role="img" aria-label="${esc(zahl(t.gegessen, 0))} von ${esc(zahl(stand.ziel, 0))} kcal">
      <i style="width:${prozent(t.gegessen, skala)}%"></i><span class="ziel-marke" style="left:${prozent(stand.ziel, skala)}%"></span>
    </div>
    <p class="status status-${esc(stand.stufe)}">${esc(stand.text)}</p>
    <div class="kv"><span>Protein <b class="akzent">${esc(zahl(t.protein, 0))} g</b> / ${esc(zahl(pz, 0))} g</span><span class="hint">${t.training ? `Training +${esc(zahl(t.training, 0))} kcal` : 'Heute kein Training'}</span></div>
    <div class="balken"><i style="width:${prozent(t.protein, pz)}%"></i></div>
  </section>`;
}

function urteilKarte(t, titel) {
  const u = E.bewerteTag(t.bilanz, zielId());
  if (t.verbrauch == null) return '';
  if (u.stufe === 'leer') {
    return `<section class="card urteil urteil-leer">
      <div class="kv"><span class="label">${esc(titel)}</span><span class="urteil-marke">KEINE DATEN</span></div>
      <p class="hint">Gestern hast du nichts eingetragen. Ohne Mahlzeiten kann Orbit den Tag nicht bewerten.</p>
    </section>`;
  }
  return `<section class="card urteil urteil-${esc(u.stufe)}">
    <div class="kv"><span class="label">${esc(titel)}</span><span class="urteil-marke">${esc(u.titel.toUpperCase())}</span></div>
    <div class="urteil-zahl"><b>${esc(vorzeichen(t.bilanz))}</b><span>kcal Bilanz</span><span class="urteil-fett">≈ ${esc(vorzeichen(E.fettGramm(t.bilanz)))} g Fett</span></div>
    <p class="hint">${esc(u.text)}</p>
    <span class="label">GEGESSEN ${esc(zahl(t.gegessen, 0))} · VERBRAUCH ${esc(zahl(t.verbrauch, 0))} · PROTEIN ${esc(zahl(t.protein, 0))} G</span>
  </section>`;
}

// Balken der Tagesbilanz der letzten 7 Tage um die Null-Linie, mit dem Zielbereich hinterlegt
function wochenDiagramm(tage) {
  const z = E.zielVon(zielId());
  const werte = tage.map((t) => t.bilanz).filter((b) => b != null);
  const grenze = Math.max(800, ...werte.map((b) => Math.abs(b)), Math.abs(z.min), Math.abs(z.max)) * 1.1;
  const br = 320;
  const ho = 130;
  const oben = 8;
  const unten = 22;
  const y = (v) => oben + ((grenze - v) / (2 * grenze)) * (ho - oben - unten);
  const spalte = br / tage.length;
  let s = `<rect x="0" y="${y(z.max).toFixed(1)}" width="${br}" height="${(y(z.min) - y(z.max)).toFixed(1)}" class="zielband"/>`;
  s += `<line x1="0" y1="${y(0).toFixed(1)}" x2="${br}" y2="${y(0).toFixed(1)}" class="nulllinie"/>`;
  tage.forEach((t, i) => {
    const x = i * spalte + spalte * 0.22;
    const w = spalte * 0.56;
    const d = parseIso(t.datum);
    s += `<text x="${(i * spalte + spalte / 2).toFixed(1)}" y="${ho - 6}" class="achse mitte">${WOCHENTAG[d.getDay()]}</text>`;
    if (t.bilanz == null) {
      s += `<text x="${(i * spalte + spalte / 2).toFixed(1)}" y="${(y(0) - 4).toFixed(1)}" class="achse mitte">–</text>`;
      return;
    }
    const stufe = E.bewerteTag(t.bilanz, zielId()).stufe;
    const y1 = Math.min(y(0), y(t.bilanz));
    const h = Math.max(2, Math.abs(y(t.bilanz) - y(0)));
    s += `<rect x="${x.toFixed(1)}" y="${y1.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" class="bilanz-balken ${stufe}"/>`;
  });
  return `<svg class="wochen-diagramm" viewBox="0 0 ${br} ${ho}" role="img" aria-label="Tagesbilanz der letzten 7 Tage">${s}</svg>`;
}

function wochenKarte(tage, verlauf, heute) {
  if (profil() && E.alltagsVerbrauch(profil()) == null) return '';
  const schnitt = E.wochenSchnitt(tage);
  const z = E.zielVon(zielId());
  const waage = E.gewichtsAenderung(verlauf, 14, heute);
  return `<section class="card">
    <div class="kv"><span class="label">LETZTE 7 TAGE · BILANZ</span><span class="hint">Feld = dein Ziel</span></div>
    ${wochenDiagramm(tage)}
    ${schnitt
      ? `<p>Im Schnitt <b class="akzent">${esc(vorzeichen(schnitt.schnitt))} kcal</b> pro Tag. Das sind rund <b>${esc(vorzeichen(schnitt.grammProWoche / 1000, 2))} kg</b> Fett pro Woche.</p>
         <p class="hint">Dein Ziel «${esc(z.kurz)}»: ${esc(vorzeichen(z.min))} bis ${esc(vorzeichen(z.max))} kcal pro Tag. Gezählt sind ${esc(schnitt.tage)} ${schnitt.tage === 1 ? 'Tag' : 'Tage'} mit Einträgen.${waage != null ? ` Die Waage zeigt ${esc(vorzeichen(waage, 1))} kg in 14 Tagen.` : ''}</p>`
      : '<p class="hint">Noch keine ganzen Tage mit Mahlzeiten. Trag ein, was du isst, dann erscheinen hier die Balken.</p>'}
  </section>`;
}

function gewichtKarte(verlauf, heute) {
  const heuteIso = iso(heute);
  const eintragHeute = store.alle('gewicht').find((e) => e.datum === heuteIso);
  const letzter = verlauf[verlauf.length - 1];
  const a30 = E.gewichtsAenderung(verlauf, 30, heute);
  const serie = verlauf.slice(-60).map((e) => e.schnitt);
  return `<section class="card">
    <div class="kv"><span class="label">KÖRPERGEWICHT</span><span class="hint">${verlauf.length > 1 ? 'Linie: 7-Tage-Schnitt' : ''}</span></div>
    ${letzter
      ? `<div class="gewicht-kopf"><b>${esc(zahl(letzter.kg))}<span class="einheit"> kg</span></b><small>${a30 != null ? `${esc(vorzeichen(a30, 1))} kg seit 30 Tagen` : `zuletzt ${esc(tagKurz(letzter.datum))}`}</small></div>
         ${serie.length > 1 ? linie(serie, { label: 'Körpergewicht, 7-Tage-Schnitt' }) : '<p class="hint">Ab dem zweiten Eintrag siehst du hier die Kurve.</p>'}`
      : '<p class="hint">Wieg dich am besten morgens nach dem Aufstehen. Ein Wert pro Tag reicht, die Kurve glättet die Schwankungen.</p>'}
    <form class="zeile2" data-form="gewicht">
      <label class="field">Heute kg<input id="gewicht-heute" name="kg" inputmode="decimal" value="${eintragHeute ? esc(zahl(eintragHeute.kg)) : ''}" placeholder="z. B. 82,5" required></label>
      <button class="btn" type="submit">${eintragHeute ? 'ÄNDERN' : 'EINTRAGEN'}</button>
    </form>
  </section>`;
}

export function viewHome() {
  const heute = new Date();
  const daten = datenFuerEnergie();
  const tage = E.letzteTage(7, daten, heute);
  const gestern = tage[tage.length - 1];
  const verlauf = E.gewichtsVerlauf(store.alle('gewicht'));
  const woche = wochenStatistik(store.alle('einheiten'), store.alle('training'), heute);
  const s = ladeSitzung();
  const z = E.zielVon(zielId());

  const laeuft = s
    ? `<a class="card laeuft ecken akzent" href="#/einheit">
        <span class="label akzent">TRAINING LÄUFT · <span data-uhr="seit" data-start="${esc(s.start)}">0:00</span></span>
        <span class="plan-zeile"><b class="plan-name">${esc(s.planName)}</b><span class="weiter">WEITER ${icon('pfeil', 18)}</span></span>
      </a>`
    : '';

  return `<header class="head">
      <span class="kicker">// HOME · ${esc(tagKurz(iso(heute)))}</span>
      <h1>Übersicht</h1>
      <span class="sub">ZIEL: ${esc(z.name.toUpperCase())}</span>
      ${store.wartend() ? `<a class="offline-hinweis" href="#/einstellungen">${store.wartend()} ${store.wartend() === 1 ? 'ÄNDERUNG WARTET' : 'ÄNDERUNGEN WARTEN'} AUFS NETZ</a>` : ''}
    </header>
    ${laeuft}
    ${energieHeute(heute)}
    ${urteilKarte(gestern, `GESTERN · ${tagKurz(gestern.datum)}`)}
    ${wochenKarte(tage, verlauf, heute)}
    ${gewichtKarte(verlauf, heute)}
    <section class="abschnitt">
      <div class="kv"><span class="label">KRAFT · AKTUELLES GEWICHT</span><a class="link" href="#/verlauf">ALLE ${icon('rechts', 14)}</a></div>
      <div class="kacheln">${BIG3.map(kraftKachel).join('')}</div>
      <div class="woche card">
        <div><b>${esc(woche.trainings)}</b><span class="label">TRAININGS</span></div>
        <div><b>${esc(woche.saetze)}</b><span class="label">SÄTZE</span></div>
        <div><b>${esc(zahl(woche.kcal, 0))}</b><span class="label">KCAL</span></div>
        <span class="woche-titel label">DIESE WOCHE</span>
      </div>
    </section>`;
}

export const aktionen = {};

export const formulare = {
  async gewicht(form) {
    const wert = Math.round(leseZahl(new FormData(form).get('kg')) * 10) / 10;
    if (!(wert >= 30 && wert <= 300)) throw new Error('Bitte ein Gewicht zwischen 30 und 300 kg eintragen');
    const datum = iso();
    const alt = store.alle('gewicht').find((e) => e.datum === datum);
    await store.speichern('gewicht', { ...(alt || {}), datum, kg: wert });
    toast(`${zahl(wert)} kg eingetragen`);
  },
};
