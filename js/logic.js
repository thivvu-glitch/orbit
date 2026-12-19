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

// Geschätzte 1RM (Epley) pro Trainingstag, letzte 8 Einträge.
export function serie(uebungId, training) {
  const pro = new Map();
  for (const t of training) {
    if (t.uebungId !== uebungId) continue;
    const g = Number(t.gewicht) || 0;
    const w = Number(t.wdh) || 0;
    const e = g * (1 + w / 30);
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

// Baut einen 3-Monats-Block. Feste Übungen bleiben, Slots mit "rotiert" nehmen
// unter den passenden Zusatz-Übungen aus dem Pool die am längsten nicht trainierte.
export function baueBlock({ vorlage, pool, training, blockNr, start }) {
  const zuletzt = new Map();
  for (const t of training) {
    const alt = zuletzt.get(t.uebungId);
    if (!alt || alt < t.datum) zuletzt.set(t.uebungId, t.datum);
  }
  const verwendet = new Set();
  const zeilen = [];
  vorlage.forEach((tag, ti) => {
    tag.slots.forEach((slot, si) => {
      let uebungId = slot.uebung;
      if (slot.rotiert) {
        const kandidaten = pool
          .filter((u) => u.typ === 'Zusatz' && u.gruppe === slot.gruppe && !verwendet.has(u.id))
          .sort((a, b) => (zuletzt.get(a.id) || '').localeCompare(zuletzt.get(b.id) || ''));
        uebungId = kandidaten[0] && kandidaten[0].id;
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

// Ergänzt Übungen im Pool um Fotos, Muskeln und Anleitung aus den Startdaten,
// wenn diese Felder noch leer sind. Eigene Einträge (z. B. ein eigenes Foto) bleiben unberührt.
const ERGAENZ_FELDER = ['dbId', 'bild', 'bild2', 'muskeln', 'muskeln2', 'anleitung', 'sprache'];

export function ergaenzeUebungen(pool, startdaten) {
  const nachId = new Map(startdaten.map((u) => [u.id, u]));
  const geaendert = [];
  for (const u of pool) {
    const s = nachId.get(u.id);
    if (!s) continue;
    const patch = {};
    for (const f of ERGAENZ_FELDER) {
      const leer = u[f] === undefined || u[f] === null || u[f] === '';
      if (leer && s[f]) patch[f] = s[f];
    }
    if (Object.keys(patch).length) geaendert.push({ ...u, ...patch });
  }
  return geaendert;
}
