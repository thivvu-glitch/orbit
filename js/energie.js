// Energie und Körpergewicht: Verbrauch schätzen, Tage bewerten, Gewichtstrend.
// Reine Rechenfunktionen ohne DOM, damit sie sich testen lassen.
//
// Grundlagen:
// - Grundumsatz nach Mifflin-St Jeor: 10 × kg + 6,25 × cm − 5 × Alter + 5 (Mann) bzw. − 161 (Frau).
// - Alltag ohne Training: Faktor 1,25 (sitzend), 1,4 (teils auf den Beinen), 1,55 (viel auf den Beinen).
//   Das Training zählt die App separat (Kalorien der gespeicherten Einheiten).
// - 1 kg Körperfett entspricht rund 7700 kcal.
// - Protein: 1,6 bis 2,2 g pro kg Körpergewicht für den Muskelaufbau, die App zielt auf 2,0 g/kg.
import { iso, parseIso, addTage } from './logic.js';

export const KCAL_PRO_KG_FETT = 7700;

export const ALLTAG = {
  sitzend: { faktor: 1.25, name: 'Sitzend', text: 'Büro, wenig Gehen' },
  teils: { faktor: 1.4, name: 'Teils auf den Beinen', text: 'Etwas Gehen, Velo, Treppen' },
  viel: { faktor: 1.55, name: 'Viel auf den Beinen', text: 'Stehen, Gehen, körperliche Arbeit' },
};

// Ziel → Spanne der Tagesbilanz (gegessen − verbraucht), die «passt perfekt»
export const ZIELE = {
  rekomp: { name: 'Muskeln aufbauen, Fett verlieren', kurz: 'Rekomposition', min: -500, max: -150, text: 'Leichtes Defizit mit viel Protein: Fett geht weg, die Muskeln wachsen mit dem Training weiter.' },
  abnehmen: { name: 'Abnehmen', kurz: 'Abnehmen', min: -750, max: -300, text: 'Deutliches Defizit, damit das Gewicht sinkt.' },
  halten: { name: 'Gewicht halten', kurz: 'Halten', min: -200, max: 200, text: 'Ungefähr so viel essen, wie du verbrauchst.' },
  zunehmen: { name: 'Zunehmen, Muskeln aufbauen', kurz: 'Aufbau', min: 150, max: 450, text: 'Kleiner Überschuss für mehr Muskeln.' },
};

export const zielVon = (id) => ZIELE[id] || ZIELE.rekomp;
export const zielMitte = (ziel) => Math.round((ziel.min + ziel.max) / 2);

export function grundumsatz({ kg, cm, alter, geschlecht = 'm' }) {
  const k = Number(kg);
  const c = Number(cm);
  const a = Number(alter);
  if (!(k > 0 && c > 0 && a > 0)) return null;
  return Math.round(10 * k + 6.25 * c - 5 * a + (geschlecht === 'w' ? -161 : 5));
}

// Verbrauch eines Tages ohne Training. eigenerBedarf überschreibt die Schätzung.
export function alltagsVerbrauch(profil) {
  if (Number(profil.eigenerBedarf) > 0) return Math.round(Number(profil.eigenerBedarf));
  const gu = grundumsatz(profil);
  if (!gu) return null;
  const faktor = (ALLTAG[profil.alltag] || ALLTAG.sitzend).faktor;
  return Math.round(gu * faktor);
}

export function proteinZiel(kg, eigenes = 0) {
  if (Number(eigenes) > 0) return Math.round(Number(eigenes));
  const k = Number(kg) || 0;
  return Math.round((k * 2) / 5) * 5;
}

export const fettGramm = (bilanz) => Math.round((Number(bilanz) || 0) / (KCAL_PRO_KG_FETT / 1000));

const summe = (liste, feld) => liste.reduce((s, x) => s + (Number(x[feld]) || 0), 0);

// Ein Tag: gegessen, Protein, Training, Verbrauch, Bilanz.
// Für vergangene Tage nimmt Orbit den gemessenen Verbrauch der Uhr (aktive + Ruheenergie aus Apple Health),
// falls vorhanden. Das Training steckt dort schon drin. Für heute bleibt es bei der Schätzung, weil der Tag noch läuft.
export function tag(datum, { essen, einheiten, profil, aktivitaet = [], heute = '' }) {
  const e = essen.filter((x) => x.datum === datum);
  const gegessen = Math.round(summe(e, 'kcal'));
  const protein = Math.round(summe(e, 'eiweiss'));
  const training = Math.round(summe(einheiten.filter((x) => x.datum === datum), 'kcal'));
  const alltag = alltagsVerbrauch(profil);
  const akt = aktivitaet.find((x) => x.datum === datum);
  let gemessen = null;
  if (akt && datum < (heute || iso())) {
    const aktiv = Number(akt.aktiv) || 0;
    const ruhe = Number(akt.ruhe) || 0;
    const gu = grundumsatz(profil);
    if (aktiv + ruhe > 0) gemessen = ruhe > 0 ? aktiv + ruhe : gu ? gu + aktiv : null;
  }
  const verbrauch = gemessen != null ? Math.round(gemessen) : alltag == null ? null : alltag + training;
  return {
    datum,
    eintraege: e.length,
    gegessen,
    protein,
    training,
    verbrauch,
    quelle: gemessen != null ? 'uhr' : 'schaetzung',
    schritte: akt ? Math.round(Number(akt.schritte) || 0) : 0,
    bilanz: verbrauch == null || !e.length ? null : gegessen - verbrauch,
  };
}

// Die letzten n abgeschlossenen Tage vor heute (älteste zuerst)
export function letzteTage(n, daten, heute = new Date()) {
  const tage = [];
  const mitHeute = { ...daten, heute: iso(heute) };
  for (let i = n; i >= 1; i--) tage.push(tag(iso(addTage(heute, -i)), mitHeute));
  return tage;
}

// Bewertung eines ganzen Tages
export function bewerteTag(bilanz, zielId) {
  if (bilanz == null) return { stufe: 'leer', titel: 'Nichts eingetragen', text: 'Für diesen Tag gibt es keine Mahlzeiten.' };
  const z = zielVon(zielId);
  const b = Math.round(bilanz);
  if (b >= z.min && b <= z.max) return { stufe: 'perfekt', titel: 'Passt perfekt', text: z.text };
  if (b > z.max) {
    const zuviel = b - z.max;
    return zuviel <= 250
      ? { stufe: 'knapp', titel: 'Etwas zu viel', text: `${zuviel} kcal über deinem Ziel. Ein bisschen mehr Bewegung oder etwas weniger essen, dann passt es.` }
      : { stufe: 'nein', titel: 'Eher nicht', text: `Du hast ${zuviel} kcal mehr gegessen, als zu deinem Ziel passt. Das deckt sich nicht mit deinem Verbrauch.` };
  }
  const zuwenig = z.min - b;
  return zuwenig <= 250
    ? { stufe: 'knapp', titel: 'Etwas wenig', text: `${zuwenig} kcal unter deinem Ziel. Ein kleiner Snack mit Protein hätte noch Platz.` }
    : { stufe: 'nein', titel: 'Zu wenig gegessen', text: `${zuwenig} kcal unter deinem Ziel. Ein so grosses Defizit kostet Kraft und Muskeln.` };
}

// Heute ist noch nicht vorbei: wie viel geht noch?
export function heuteStand(t, zielId) {
  const z = zielVon(zielId);
  if (t.verbrauch == null) return { stufe: 'leer', ziel: null, rest: null, text: '' };
  const ziel = t.verbrauch + zielMitte(z);
  const obergrenze = t.verbrauch + z.max;
  const rest = ziel - t.gegessen;
  if (t.gegessen > obergrenze) {
    return { stufe: 'nein', ziel, rest, text: `Schon ${t.gegessen - obergrenze} kcal über deinem Ziel. Mehr Bewegung gleicht es aus.` };
  }
  if (rest <= 0) return { stufe: 'perfekt', ziel, rest, text: 'Ziel für heute erreicht.' };
  return { stufe: 'offen', ziel, rest, text: `Noch ${rest} kcal bis zu deinem Ziel.` };
}

// Durchschnitt der Bilanz über Tage mit Einträgen → Gramm Fett pro Woche
export function wochenSchnitt(tage) {
  const mit = tage.filter((t) => t.bilanz != null);
  if (!mit.length) return null;
  const schnitt = Math.round(mit.reduce((s, t) => s + t.bilanz, 0) / mit.length);
  return { tage: mit.length, schnitt, grammProWoche: fettGramm(schnitt * 7) };
}

// Gewicht: Einträge sortiert, gleitender 7-Tage-Schnitt, Veränderung
export function gewichtsVerlauf(eintraege) {
  // Pro Tag ein Wert: der zuletzt gespeicherte (z. B. von Hand und von der Waage am selben Tag)
  const proTag = new Map();
  for (const e of eintraege) {
    if (!(Number(e.kg) > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(String(e.datum))) continue;
    const alt = proTag.get(e.datum);
    if (!alt || String(e.aktualisiert || '') >= String(alt.aktualisiert || '')) proTag.set(e.datum, e);
  }
  const liste = [...proTag.values()]
    .map((e) => ({ datum: e.datum, kg: Number(e.kg) }))
    .sort((a, b) => a.datum.localeCompare(b.datum));
  const mitSchnitt = liste.map((e) => {
    const bis = parseIso(e.datum);
    const von = iso(addTage(bis, -6));
    const fenster = liste.filter((x) => x.datum >= von && x.datum <= e.datum);
    return { ...e, schnitt: Math.round((fenster.reduce((s, x) => s + x.kg, 0) / fenster.length) * 10) / 10 };
  });
  return mitSchnitt;
}

export function gewichtsAenderung(verlauf, tage, heute = new Date()) {
  if (verlauf.length < 2) return null;
  const letzter = verlauf[verlauf.length - 1];
  const grenze = iso(addTage(heute, -tage));
  const frueher = [...verlauf].reverse().find((e) => e.datum <= grenze) || verlauf[0];
  if (frueher === letzter) return null;
  return Math.round((letzter.schnitt - frueher.schnitt) * 10) / 10;
}
