// Reine Rechenlogik ohne DOM – gut testbar.

export function iso(d = new Date()) {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, '0');
  const t = String(x.getDate()).padStart(2, '0');
  return `${x.getFullYear()}-${m}-${t}`;
}

export function parseIso(s) {
  const [y, m, t] = String(s).split('-').map(Number);
  return new Date(y, m - 1, t);
}

export function montag(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

export function wocheTage(d = new Date()) {
  const start = montag(d);
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(start);
    x.setDate(start.getDate() + i);
    return x;
  });
}

export function addTage(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function addMonate(d, n) {
  const x = new Date(d);
  x.setMonth(x.getMonth() + n);
  return x;
}

export const WOCHENTAG = ['SO', 'MO', 'DI', 'MI', 'DO', 'FR', 'SA'];

// Haushalt (zurzeit ausgeblendet): Wochenaufgaben gelten als erledigt, wenn sie seit Montag gemacht wurden,
// Monatsaufgaben, wenn sie im laufenden Kalendermonat gemacht wurden.
export function istErledigt(item, bereich, now = new Date()) {
  if (!item.letzte) return false;
  const d = parseIso(item.letzte);
  if (bereich === 'woche') return d >= montag(now);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

// Zahl mit Schweizer Schreibweise, z. B. 82,5 oder 1’200 (Kommastelle mit Komma)
export function zahl(n, stellen = 1) {
  return Number(n || 0).toLocaleString('de-CH', { maximumFractionDigits: stellen });
}

// Zahl aus einem Eingabefeld: akzeptiert Komma und Punkt
export function leseZahl(wert) {
  const n = Number(String(wert ?? '').trim().replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

// ---------- Kalorien ----------

// Grobe Schätzung nach MET-Formel: Faustregel, kein Messwert.
export function kcal(met, kg, minuten) {
  return Math.round((Number(met) || 0) * (Number(kg) || 0) * ((Number(minuten) || 0) / 60));
}

// Ein Satz dauert mit Pause rund 2,5 Minuten (etwa 40 Sekunden Arbeit, knapp 2 Minuten Pause).
export const MIN_PRO_SATZ = 2.5;

export function kcalUebung(uebung, saetze, kg) {
  return kcal(uebung ? uebung.met : 0, kg, (Number(saetze) || 0) * MIN_PRO_SATZ);
}

export function minutenFuer(saetze) {
  return Math.round((Number(saetze) || 0) * MIN_PRO_SATZ);
}

// ---------- Verlauf und Gewichtsvorschlag ----------

// Alle Sätze einer Übung, nach Datum gruppiert (älteste zuerst)
export function einheitenVon(uebungId, training) {
  const pro = new Map();
  for (const t of training) {
    if (t.uebungId !== uebungId || !t.datum) continue;
    if (!pro.has(t.datum)) pro.set(t.datum, []);
    pro.get(t.datum).push(t);
  }
  return [...pro.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([datum, saetze]) => ({
      datum,
      saetze: saetze.sort((a, b) => (Number(a.satz) || 0) - (Number(b.satz) || 0)),
      top: Math.max(...saetze.map((s) => Number(s.gewicht) || 0)),
      wdh: Math.max(...saetze.map((s) => Number(s.wdh) || 0)),
    }));
}

// Schwerstes Gewicht pro Trainingstag, die letzten n Tage
export function gewichtSerie(uebungId, training, n = 12) {
  return einheitenVon(uebungId, training).slice(-n).map((e) => ({ datum: e.datum, kg: e.top }));
}

// Aktuellstes Gewicht: das schwerste Gewicht im letzten Training, dazu Bestwert und Unterschied zum Training davor
export function aktuellesGewicht(uebungId, training) {
  const tage = einheitenVon(uebungId, training);
  if (!tage.length) return null;
  const letzte = tage[tage.length - 1];
  const davor = tage.length > 1 ? tage[tage.length - 2] : null;
  return {
    kg: letzte.top,
    datum: letzte.datum,
    diff: davor ? letzte.top - davor.top : null,
    best: Math.max(...tage.map((t) => t.top)),
    anzahl: tage.length,
  };
}

// Vorschlag fürs nächste Training: Alle Wiederholungen geschafft → leichter Schritt nach oben, sonst gleich.
export function gewichtVorschlag(uebung, training, zielWdh) {
  const tage = einheitenVon(uebung.id, training);
  if (!tage.length) return { gewicht: null, text: 'Erstes Mal: Wähle ein Gewicht, mit dem du alle Wiederholungen sauber schaffst.', letzte: null };
  const letzte = tage[tage.length - 1];
  const ziel = Number(zielWdh) || Math.max(...letzte.saetze.map((s) => Number(s.zielWdh) || 0));
  const geschafft = letzte.saetze.length > 0 && letzte.saetze.every((s) => (Number(s.wdh) || 0) >= (Number(s.zielWdh) || ziel || 0));
  const schritt = Number(uebung.schritt) || 0;
  const info = { datum: letzte.datum, saetze: letzte.saetze.length, wdh: letzte.wdh, gewicht: letzte.top };
  const satzText = `${letzte.saetze.length} × ${zahl(letzte.wdh, 0)}`;
  if (!letzte.top || !schritt) {
    return {
      gewicht: letzte.top || null,
      text: geschafft ? `Letztes Mal ${satzText} geschafft. Versuch heute eine Wiederholung mehr.` : `Letztes Mal ${satzText}. Gleich weitermachen.`,
      letzte: info,
    };
  }
  if (geschafft) {
    return { gewicht: letzte.top + schritt, text: `Letztes Mal ${zahl(letzte.top)} kg, alle Wiederholungen geschafft. Darum heute +${zahl(schritt)} kg.`, letzte: info };
  }
  return { gewicht: letzte.top, text: `Letztes Mal ${zahl(letzte.top)} kg, nicht alle Wiederholungen geschafft. Gleiches Gewicht nochmal.`, letzte: info };
}

// ---------- Statistik und Pläne ----------

export function wochenStatistik(einheiten, training, jetzt = new Date()) {
  const von = iso(montag(jetzt));
  const bis = iso(addTage(montag(jetzt), 6));
  const inWoche = (d) => d >= von && d <= bis;
  const e = einheiten.filter((x) => inWoche(x.datum));
  return {
    trainings: e.length,
    minuten: e.reduce((s, x) => s + (Number(x.minuten) || 0), 0),
    kcal: e.reduce((s, x) => s + (Number(x.kcal) || 0), 0),
    saetze: training.filter((t) => inWoche(t.datum)).length,
  };
}

// Letztes Trainingsdatum pro Plan
export function zuletztProPlan(einheiten) {
  const m = new Map();
  for (const e of einheiten) {
    if (!e.planId) continue;
    if (!m.has(e.planId) || m.get(e.planId) < e.datum) m.set(e.planId, e.datum);
  }
  return m;
}

// Als Nächstes dran: der Plan, der am längsten nicht trainiert wurde (nie trainiert zuerst, dann nach Reihenfolge)
export function naechsterPlan(plaene, einheiten) {
  if (!plaene.length) return null;
  const zuletzt = zuletztProPlan(einheiten);
  return [...plaene].sort(
    (a, b) => (zuletzt.get(a.id) || '').localeCompare(zuletzt.get(b.id) || '') || (Number(a.pos) || 0) - (Number(b.pos) || 0)
  )[0].id;
}

export function zuletztText(datum, jetzt = new Date()) {
  if (!datum) return 'noch nie trainiert';
  const tage = Math.round((parseIso(iso(jetzt)) - parseIso(datum)) / 86400000);
  if (tage <= 0) return 'heute';
  if (tage === 1) return 'gestern';
  return `vor ${tage} Tagen`;
}

// ---------- Kalender (Orga, zurzeit ausgeblendet) ----------
export function ics(termine, aufgaben) {
  const ohne = (s) => String(s).replace(/-/g, '');
  const zeilen = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Orbit//DE', 'CALSCALE:GREGORIAN'];
  for (const t of termine) {
    const zeit = (t.zeit || '09:00').replace(':', '') + '00';
    zeilen.push(
      'BEGIN:VEVENT',
      `UID:${t.id}@alltag`,
      `DTSTAMP:${stempel()}`,
      `DTSTART:${ohne(t.datum)}T${zeit}`,
      `DURATION:PT${Number(t.dauer) || 60}M`,
      `SUMMARY:${icsText(t.titel)}`,
      'END:VEVENT'
    );
  }
  for (const a of aufgaben) {
    if (!a.faellig) continue;
    zeilen.push(
      'BEGIN:VEVENT',
      `UID:${a.id}@alltag`,
      `DTSTAMP:${stempel()}`,
      `DTSTART;VALUE=DATE:${ohne(a.faellig)}`,
      `DTEND;VALUE=DATE:${ohne(iso(addTage(parseIso(a.faellig), 1)))}`,
      `SUMMARY:${icsText(a.titel)}`,
      'END:VEVENT'
    );
  }
  zeilen.push('END:VCALENDAR');
  return zeilen.join('\r\n');
}
