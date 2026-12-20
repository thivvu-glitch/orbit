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

// Haushalt: Wochenaufgaben gelten als erledigt, wenn sie seit Montag gemacht wurden,
// Monatsaufgaben, wenn sie im laufenden Kalendermonat gemacht wurden.
export function istErledigt(item, bereich, now = new Date()) {
  if (!item.letzte) return false;
  const d = parseIso(item.letzte);
  if (bereich === 'woche') return d >= montag(now);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}

// Regelbasierter Vorschlag. Keine KI nötig.
export function vorschlag(uebung, training) {
  const saetze = training.filter((t) => t.uebungId === uebung.id);
  if (!saetze.length) {
    return { gewicht: null, text: 'Noch keine Daten. Startwert aus dem Plan nehmen.', delta: 0 };
  }
  const letztesDatum = saetze.reduce((a, t) => (t.datum > a ? t.datum : a), '');
  const letzte = saetze.filter((t) => t.datum === letztesDatum);
  const basis = Math.max(...letzte.map((t) => Number(t.gewicht) || 0));
  const alleGeschafft = letzte.every((t) => Number(t.wdh) >= Number(t.zielWdh));
  const rpeWerte = letzte.map((t) => Number(t.rpe)).filter((r) => r > 0);
  const rpe = rpeWerte.length ? rpeWerte.reduce((s, r) => s + r, 0) / rpeWerte.length : 0;
  const schritt = Number(uebung.schritt) || 0;

  if (alleGeschafft && schritt > 0 && (!rpe || rpe <= 8)) {
    return {
      gewicht: basis + schritt,
      delta: schritt,
      text: `Alle Sätze sauber${rpe ? `, RPE ${rpe.toFixed(1)}` : ''}: +${schritt} kg`,
    };
  }
  if (rpe >= 9.5) return { gewicht: basis, delta: 0, text: 'Sehr schwer. Gewicht halten und Erholung beachten.' };
  if (!alleGeschafft) return { gewicht: basis, delta: 0, text: 'Nicht alle Wiederholungen geschafft. Gewicht halten.' };
  return { gewicht: basis, delta: 0, text: 'Gewicht halten, nächste Einheit wieder versuchen.' };
}

// Grobe Schätzung nach MET-Formel: Faustregel, kein Messwert.
export function kcal(met, kg, minuten) {
  return Math.round((Number(met) || 0) * (Number(kg) || 0) * ((Number(minuten) || 0) / 60));
}

// Geschätztes Maximum (Epley), ergänzt um die Wiederholungen im Tank (RIR = 10 − RPE), wenn ein RPE da ist.
export function e1rm(gewicht, wdh, rpe) {
  const g = Number(gewicht) || 0;
  const w = Number(wdh) || 0;
  const r = Number(rpe) > 0 ? Math.max(0, 10 - Number(rpe)) : 0;
  return g * (1 + (w + r) / 30);
}

// Geschätzte 1RM pro Trainingstag, letzte 8 Einträge.
export function serie(uebungId, training) {
  const pro = new Map();
  for (const t of training) {
    if (t.uebungId !== uebungId) continue;
    const e = e1rm(t.gewicht, t.wdh, t.rpe);
    if (!pro.has(t.datum) || pro.get(t.datum) < e) pro.set(t.datum, e);
  }
  return [...pro.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-8)
    .map(([datum, e1rm]) => ({ datum, e1rm: Math.round(e1rm) }));
}

// Welcher Tag (A, B, C, D) kommt als Nächstes?
export function naechsteTag(plan, einheiten) {
  const tage = [...new Set(plan.map((p) => p.tag))].sort();
  if (!tage.length) return null;
  const sortiert = [...einheiten].sort((a, b) =>
    `${a.datum}${a.aktualisiert || ''}`.localeCompare(`${b.datum}${b.aktualisiert || ''}`)
  );
  const letzte = sortiert[sortiert.length - 1];
  if (!letzte) return tage[0];
  const i = tage.indexOf(letzte.tag);
  return tage[(i + 1) % tage.length];
}

export function aktuellerBlock(plan) {
  return plan.reduce((m, p) => Math.max(m, Number(p.block) || 0), 0);
}

export function blockEnde(plan, nr) {
  const p = plan.find((x) => Number(x.block) === nr);
  return p ? addMonate(parseIso(p.start), 3) : null;
}

const LEVEL_RANG = { beginner: 0, intermediate: 1, expert: 2 };
// Bevorzugte Geräte bei der Auswahl: gängige Freihantel- und Kabelübungen zuerst, «Sonstiges» zuletzt
const GERAET_RANG = ['Langhantel', 'Kurzhantel', 'Kabelzug', 'Maschine', 'Kettlebell', 'Körpergewicht', 'SZ-Stange', 'Band'];
const geraetRang = (g) => (GERAET_RANG.indexOf(g) + 1 || GERAET_RANG.length + 1);

// Baut einen 3-Monats-Block. Feste Übungen bleiben, Slots mit "rotiert" nehmen
// unter den passenden Zusatz-Übungen aus dem Pool die am längsten nicht trainierte.
export function baueBlock({ vorlage, pool, training, blockNr, start, geraete = null }) {
  const zuletzt = new Map();
  for (const t of training) {
    const alt = zuletzt.get(t.uebungId);
    if (!alt || alt < t.datum) zuletzt.set(t.uebungId, t.datum);
  }
  const verwendet = new Set();
  const zeilen = [];
  vorlage.forEach((tag, ti) => {
    tag.slots.forEach((slot, si) => {
      let uebungId = null;
      if (slot.db) {
        const fest = pool.find((u) => u.dbId === slot.db);
        uebungId = fest ? fest.id : null;
      } else if (slot.rotiert) {
        // Zuerst die, die am längsten nicht dran waren; dann gängige Geräte; dann die leichteren; dann alphabetisch
        const kandidaten = pool
          .filter((u) => u.typ === 'Zusatz' && u.gruppe === slot.gruppe && u.bild && !verwendet.has(u.id))
          .filter((u) => !geraete || !geraete.length || geraete.includes(u.geraet))
          .sort(
            (a, b) =>
              (zuletzt.get(a.id) || '').localeCompare(zuletzt.get(b.id) || '') ||
              geraetRang(a.geraet) - geraetRang(b.geraet) ||
              (LEVEL_RANG[a.level] ?? 3) - (LEVEL_RANG[b.level] ?? 3) ||
              a.name.localeCompare(b.name)
          );
        uebungId = kandidaten[0] ? kandidaten[0].id : null;
      }
      if (!uebungId) return;
      verwendet.add(uebungId);
      zeilen.push({
        id: `b${blockNr}-${tag.tag}-${si + 1}`,
        block: blockNr,
        start: iso(start),
        tag: tag.tag,
        tagName: tag.name,
        reihenfolge: si + 1,
        uebungId,
        saetze: slot.saetze ?? 3,
        wdh: slot.wdh ?? 5,
        startgewicht: slot.start ?? 0,
        dauer: slot.dauer ?? 0,
      });
    });
  });
  return zeilen;
}

// Termine und Aufgaben als Kalenderdatei (iPhone: Datei öffnen → „Zu Kalender hinzufügen“).
function icsText(s) {
  return String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

function stempel() {
  return new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
}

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

export function zahl(n, stellen = 1) {
  return Number(n || 0).toLocaleString('de-CH', { maximumFractionDigits: stellen });
}

// ---------- Block in 12 Wochen mit Phasen ----------
export const PHASEN = [
  { name: 'Aufbau', von: 1, bis: 4 },
  { name: 'Kraft', von: 5, bis: 8 },
  { name: 'Peak', von: 9, bis: 11 },
  { name: 'Test', von: 12, bis: 99 },
];
export const BLOCK_WOCHEN = 12;

// Ziel pro Phase: Sätze, Wiederholungen und RPE. Hauptübungen werden schwerer, Zusatzübungen bleiben im mittleren Bereich.
const ZIELE = {
  Haupt: { Aufbau: [4, 8, 7], Kraft: [4, 5, 8], Peak: [3, 3, 8.5], Test: [2, 2, 7] },
  Zusatz: { Aufbau: [3, 10, 7], Kraft: [3, 8, 8], Peak: [3, 6, 8], Test: [2, 8, 6] },
};

export function blockWoche(start, jetzt = new Date()) {
  if (!start) return 1;
  const heute = new Date(jetzt);
  heute.setHours(0, 0, 0, 0);
  const tage = Math.floor((heute - parseIso(start)) / 864e5);
  return Math.max(1, Math.floor(tage / 7) + 1);
}

export function phaseVon(woche) {
  return PHASEN.find((p) => woche >= p.von && woche <= p.bis) || PHASEN[PHASEN.length - 1];
}

// Ziel für eine Planzeile in der aktuellen Phase. Übungen ohne Gewicht (Plank, Klimmzug) behalten die Werte aus dem Plan.
export function zielFuer(uebung, planZeile, phase) {
  const typ = uebung.typ === 'Haupt' ? 'Haupt' : 'Zusatz';
  const [saetze, wdh, rpe] = ZIELE[typ][phase.name];
  if (!(Number(uebung.schritt) > 0)) {
    return { saetze: Number(planZeile.saetze) || saetze, wdh: Number(planZeile.wdh) || wdh, rpe };
  }
  return { saetze, wdh, rpe };
}

function runde(wert, schritt) {
  const s = Math.max(1.25, Number(schritt) || 2.5);
  return Math.round(wert / s) * s;
}

const zahlDe = (n) => String(n).replace('.', ',');

// Gewicht für heute: aus dem geschätzten Maximum der letzten Einheit und dem Ziel (Wiederholungen und RPE).
// War der letzte Satz leichter als geplant (tiefes RPE), steigt das Gewicht, war er schwerer, bleibt es oder sinkt.
export function zielGewicht({ uebung, planZeile, training, ziel }) {
  const schritt = Number(uebung.schritt) || 0;
  if (!(schritt > 0)) return { gewicht: null, delta: 0, text: 'Ohne Zusatzgewicht.', letzte: null };
  const saetze = training.filter((t) => t.uebungId === uebung.id && Number(t.gewicht) > 0);
  const roh = (max) => max / (1 + (ziel.wdh + (10 - ziel.rpe)) / 30);

  if (!saetze.length) {
    const start = Number(planZeile.startgewicht) || 0;
    if (!start) return { gewicht: null, delta: 0, text: 'Startgewicht selbst wählen. Danach rechnet der Coach.', letzte: null };
    const g = runde(roh(e1rm(start, Number(planZeile.wdh) || 5, 0)), schritt);
    return { gewicht: g, delta: 0, text: `Startwert aus deinem Plan geschätzt: ${zahlDe(g)} kg.`, letzte: null };
  }

  const datum = saetze.reduce((a, t) => (t.datum > a ? t.datum : a), '');
  const letzte = saetze.filter((t) => t.datum === datum);
  const max = Math.max(...letzte.map((t) => e1rm(t.gewicht, t.wdh, t.rpe)));
  const lastG = Math.max(...letzte.map((t) => Number(t.gewicht) || 0));
  const rpes = letzte.map((t) => Number(t.rpe)).filter((r) => r > 0);
  const rpe = rpes.length ? Math.round((rpes.reduce((a, b) => a + b, 0) / rpes.length) * 2) / 2 : null;
  const wdh = Math.min(...letzte.map((t) => Number(t.wdh) || 0));
  const gleichesZiel = letzte.every((t) => Number(t.zielWdh) === ziel.wdh);

  let g = runde(roh(max), schritt);
  if (gleichesZiel) {
    // gleiche Phase: pro Einheit höchstens zwei Schritte rauf oder runter
    g = Math.min(lastG + 2 * schritt, Math.max(lastG - 2 * schritt, g));
  }
  const delta = Math.round((g - lastG) * 100) / 100;
  const was = `Letztes Mal ${letzte.length}×${wdh} mit ${zahlDe(lastG)} kg${rpe ? ` bei RPE ${zahlDe(rpe)}` : ''}.`;
  const heute = delta > 0 ? `Heute +${zahlDe(delta)} kg.` : delta < 0 ? `Heute ${zahlDe(delta)} kg.` : 'Heute gleiches Gewicht.';
  const phase = gleichesZiel ? '' : ` Neue Phase: ${ziel.wdh} statt ${wdh} Wiederholungen.`;
  return { gewicht: g, delta, text: `${was} ${heute}${phase}`, letzte: { gewicht: lastG, wdh, rpe, saetze: letzte.length, datum } };
}

// Hinweise des Coachs mit Begründung, aus den geschätzten Maxima der Hauptübungen.
export function coachHinweise(hauptUebungen, training) {
  const hinweise = [];
  for (const u of hauptUebungen) {
    const s = serie(u.id, training);
    if (s.length >= 4) {
      const letzte3 = s.slice(-3).map((x) => x.e1rm);
      const davor = Math.max(...s.slice(0, -3).map((x) => x.e1rm));
      if (Math.max(...letzte3) <= davor) {
        hinweise.push(`${u.name} steigt seit 3 Einheiten nicht mehr. Im nächsten Block kommt eine Variante dazu.`);
        continue;
      }
    }
    if (s.length >= 2 && s[s.length - 1].e1rm > Math.max(...s.slice(0, -1).map((x) => x.e1rm))) {
      hinweise.push(`Neuer geschätzter Bestwert in ${u.name}: ${s[s.length - 1].e1rm} kg. Die nächsten Gewichte passen sich an.`);
    }
  }
  return hinweise;
}

// Der Block, der heute läuft: der letzte, der schon begonnen hat. Hat noch keiner begonnen, der erste.
export function laufenderBlock(plan, jetzt = new Date()) {
  const starts = new Map();
  for (const p of plan) {
    const nr = Number(p.block) || 0;
    if (nr && !starts.has(nr)) starts.set(nr, p.start);
  }
  if (!starts.size) return 0;
  const heute = iso(jetzt);
  const begonnen = [...starts].filter(([, s]) => s && s <= heute).map(([nr]) => nr);
  return begonnen.length ? Math.max(...begonnen) : Math.min(...starts.keys());
}

// ---------- Coach-Fragen: Schwächen und Trainingszeit ----------

// Jede Schwäche bekommt eine Zusatzübung am Trainingstag, zu dem die Muskelgruppe passt.
// Ausdauer ist schon mit dem festen Laufen-Slot abgedeckt.
export const SCHWAECHE_TAG = { Beine: 'A', Brust: 'B', Rücken: 'B', Schulter: 'B', Arme: 'C', Core: 'C' };

// Bei kurzen Einheiten (bis 45 Min.) kommt nur die erste Schwäche dazu.
export function vorlageMitSchwaechen(vorlage, schwaechen = [], minuten = 60) {
  const gewollt = schwaechen.filter((g) => SCHWAECHE_TAG[g]);
  const erlaubt = Number(minuten) <= 45 ? gewollt.slice(0, 1) : gewollt;
  return vorlage.map((tag) => {
    const zusatz = erlaubt
      .filter((g) => SCHWAECHE_TAG[g] === tag.tag)
      .map((g) => ({ gruppe: g, rotiert: true, saetze: 3, wdh: 10, start: 0 }));
    return zusatz.length ? { ...tag, slots: [...tag.slots, ...zusatz] } : tag;
  });
}

// ---------- Körperwerte und Kalorien-Automatik ----------

export const KALORIEN_MIN = 1500;
export const KALORIEN_STANDARD = 2600;
export const KALORIEN_SCHRITT = 150;

function tageZwischen(a, b) {
  return Math.round((parseIso(b) - parseIso(a)) / 86400000);
}

const zahlText = (n, stellen = 2) => Number(n).toFixed(stellen).replace('.', ',');

// Veränderung von Gewicht und Bauchumfang in den letzten drei Wochen, pro Woche gerechnet.
export function koerperTrend(koerper, jetzt = new Date()) {
  const heute = iso(jetzt);
  const rahmen = koerper
    .filter((k) => Number(k.kg) > 0 && k.datum <= heute && tageZwischen(k.datum, heute) <= 21)
    .sort((a, b) => a.datum.localeCompare(b.datum));
  if (rahmen.length < 2) return null;
  const erste = rahmen[0];
  const letzte = rahmen[rahmen.length - 1];
  const wochen = tageZwischen(erste.datum, letzte.datum) / 7;
  if (wochen <= 0) return null;
  const mitBauch = rahmen.filter((k) => Number(k.bauch) > 0);
  let bauchProWoche = null;
  if (mitBauch.length >= 2) {
    const eb = mitBauch[0];
    const lb = mitBauch[mitBauch.length - 1];
    const w = tageZwischen(eb.datum, lb.datum) / 7;
    if (w > 0) bauchProWoche = (Number(lb.bauch) - Number(eb.bauch)) / w;
  }
  return {
    anzahl: rahmen.length,
    wochen,
    kg: Number(letzte.kg),
    kgDiff: Number(letzte.kg) - Number(erste.kg),
    prozentProWoche: ((Number(letzte.kg) - Number(erste.kg)) / Number(erste.kg)) * 100 / wochen,
    bauchProWoche,
    letzteBauch: mitBauch.length ? Number(mitBauch[mitBauch.length - 1].bauch) : null,
  };
}

// Schlägt ein neues Kalorienziel vor, wenn beim Abnehmen das Gewicht stillsteht
// (oder zu schnell fällt). Gibt null zurück, wenn nichts zu tun ist.
// Die Automatik ist in den Einstellungen abschaltbar.
export function kalorienCheck({ koerper, einst, jetzt = new Date() }) {
  if (einst.autoKalorien === 'aus') return null;
  if (einst.kalorienDatum && tageZwischen(einst.kalorienDatum, iso(jetzt)) < 14) return null;
  const trend = koerperTrend(koerper, jetzt);
  if (!trend || trend.anzahl < 3 || trend.wochen < 2) return null;
  const zielGewicht = Number(einst.zielGewicht) || 0;
  const zielBauch = Number(einst.zielBauch) || 0;
  const abnehmen = (zielGewicht && trend.kg > zielGewicht) || (zielBauch && trend.letzteBauch > zielBauch);
  const ziel = Number(einst.kcalZiel) || KALORIEN_STANDARD;
  if (!abnehmen || !ziel) return null;
  const bauchSinkt = trend.bauchProWoche !== null && trend.bauchProWoche <= -0.5;
  const wochenText = `${Math.round(trend.wochen)} ${Math.round(trend.wochen) === 1 ? 'Woche' : 'Wochen'}`;
  if (trend.prozentProWoche > -0.25 && !bauchSinkt) {
    const neu = Math.max(KALORIEN_MIN, ziel - KALORIEN_SCHRITT);
    return {
      neu,
      alt: ziel,
      untergrenze: neu === ziel,
      grund: `In ${wochenText} ist das Gewicht kaum gesunken (${zahlText(trend.prozentProWoche)} % pro Woche).`,
    };
  }
  if (trend.prozentProWoche < -1) {
    return {
      neu: ziel + KALORIEN_SCHRITT,
      alt: ziel,
      untergrenze: false,
      grund: `Das Gewicht fällt zu schnell (${zahlText(trend.prozentProWoche)} % pro Woche). Mehr Essen schützt Muskeln.`,
    };
  }
  return null;
}

