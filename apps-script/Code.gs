/**
 * Orbit-Backend für Google Sheets.
 * Jede Tabelle (Sheet-Tab) entspricht einer Sammlung der App, z. B. "training".
 * Spalten entstehen automatisch aus den Feldern der Daten.
 * Einrichtung: siehe README.md
 */

const TOKEN_PROPERTY = 'ALLTAG_TOKEN';

function doGet() {
  return antwort_({ ok: true, hinweis: 'Orbit-Backend läuft. Zugriff nur mit Token über die App.' });
}

function doPost(e) {
  let anfrage = {};
  try {
    anfrage = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return antwort_({ ok: false, error: 'Ungültige Anfrage' });
  }
  const sperre = LockService.getScriptLock();
  sperre.waitLock(15000);
  try {
    return antwort_(verarbeiten_(anfrage));
  } finally {
    sperre.releaseLock();
  }
}

function verarbeiten_(anfrage) {
  try {
    const erwartet = PropertiesService.getScriptProperties().getProperty(TOKEN_PROPERTY);
    if (!erwartet || anfrage.token !== erwartet) {
      return { ok: false, error: 'Token stimmt nicht' };
    }
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    switch (anfrage.action) {
      case 'ping':
        return { ok: true, name: ss.getName() };
      case 'list':
        return { ok: true, rows: lesen_(ss, anfrage.collection) };
      case 'upsert':
        schreiben_(ss, anfrage.collection, anfrage.items || []);
        return { ok: true };
      case 'delete':
        loeschen_(ss, anfrage.collection, anfrage.id);
        return { ok: true };
      case 'health':
        return { ok: true, gespeichert: gesundheit_(ss, anfrage) };
      default:
        return { ok: false, error: 'Unbekannte Aktion' };
    }
  } catch (err) {
    return { ok: false, error: String((err && err.message) || err) };
  }
}

function antwort_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function blatt_(ss, name) {
  return ss.getSheetByName(name) || ss.insertSheet(name);
}

function lesen_(ss, name) {
  const blatt = blatt_(ss, name);
  const werte = blatt.getDataRange().getValues();
  if (werte.length < 2) return [];
  const kopf = werte[0].map(String);
  const zeitzone = ss.getSpreadsheetTimeZone();
  return werte
    .slice(1)
    .filter((zeile) => zeile.some((zelle) => zelle !== ''))
    .map((zeile) => {
      const obj = {};
      kopf.forEach((schluessel, i) => {
        if (!schluessel) return;
        let wert = zeile[i];
        if (wert instanceof Date) {
          // Sheets macht aus "18:00" eine Zeit (Jahr 1899) und aus "2027-01-01" ein Datum
          wert =
            wert.getFullYear() === 1899
              ? Utilities.formatDate(wert, zeitzone, 'HH:mm')
              : Utilities.formatDate(wert, zeitzone, 'yyyy-MM-dd');
        }
        obj[schluessel] = wert;
      });
      return obj;
    });
}

function schreiben_(ss, name, items) {
  if (!items.length) return;
  const blatt = blatt_(ss, name);
  const daten = blatt.getDataRange().getValues();
  let kopf = daten.length && daten[0].some((z) => z !== '') ? daten[0].map(String) : [];

  // Neue Felder werden als neue Spalten angelegt
  const fehlend = [];
  items.forEach((item) =>
    Object.keys(item).forEach((k) => {
      if (kopf.indexOf(k) < 0 && fehlend.indexOf(k) < 0) fehlend.push(k);
    })
  );
  if (fehlend.length) {
    blatt.getRange(1, kopf.length + 1, 1, fehlend.length).setValues([fehlend]);
    kopf = kopf.concat(fehlend);
  }

  const idSpalte = kopf.indexOf('id') + 1;
  if (idSpalte < 1) throw new Error('Spalte "id" fehlt');

  const letzteZeile = blatt.getLastRow();
  const ids = letzteZeile > 1
    ? blatt.getRange(2, idSpalte, letzteZeile - 1, 1).getValues().map((r) => String(r[0]))
    : [];

  items.forEach((item) => {
    const zeile = kopf.map((k) => {
      const v = item[k];
      if (v === undefined || v === null) return '';
      return typeof v === 'object' ? JSON.stringify(v) : v;
    });
    const pos = ids.indexOf(String(item.id));
    if (pos >= 0) {
      blatt.getRange(pos + 2, 1, 1, kopf.length).setValues([zeile]);
    } else {
      blatt.appendRow(zeile);
      ids.push(String(item.id));
    }
  });
}

function loeschen_(ss, name, id) {
  const blatt = blatt_(ss, name);
  const daten = blatt.getDataRange().getValues();
  if (daten.length < 2) return;
  const idSpalte = daten[0].map(String).indexOf('id');
  if (idSpalte < 0) return;
  for (let i = daten.length - 1; i >= 1; i--) {
    if (String(daten[i][idSpalte]) === String(id)) blatt.deleteRow(i + 1);
  }
}

// Zahl aus einem Kurzbefehl: akzeptiert Zahlen und Text wie "2'345,6 kcal"
function zahl_(wert) {
  if (typeof wert === 'number') return isFinite(wert) ? wert : 0;
  const text = String(wert == null ? '' : wert).replace(/[’'\s]/g, '').replace(',', '.').replace(/[^0-9.\-]/g, '');
  const n = Number(text);
  return isFinite(n) ? n : 0;
}

// Daten aus Apple Health (Kurzbefehl auf dem iPhone): Verbrauch und Schritte pro Tag, Gewicht
// Erwartet: { token, action: 'health', aktiv, ruhe, schritte, kg, datum? (yyyy-MM-dd, sonst heute) }
function gesundheit_(ss, a) {
  const zeitzone = ss.getSpreadsheetTimeZone();
  const datum = /^\d{4}-\d{2}-\d{2}$/.test(String(a.datum || '')) ? String(a.datum) : Utilities.formatDate(new Date(), zeitzone, 'yyyy-MM-dd');
  const jetzt = new Date().toISOString();
  const aktiv = Math.round(zahl_(a.aktiv));
  const ruhe = Math.round(zahl_(a.ruhe));
  const schritte = Math.round(zahl_(a.schritte));
  const kg = Math.round(zahl_(a.kg) * 10) / 10;
  const gespeichert = [];
  if (aktiv > 0 || ruhe > 0 || schritte > 0) {
    schreiben_(ss, 'aktivitaet', [{ id: 'a-' + datum, datum: datum, aktiv: aktiv, ruhe: ruhe, schritte: schritte, quelle: 'health', aktualisiert: jetzt }]);
    gespeichert.push('aktivitaet');
  }
  if (kg >= 30 && kg <= 300) {
    const vorhanden = lesen_(ss, 'gewicht').filter(function (r) { return String(r.datum) === datum; })[0];
    schreiben_(ss, 'gewicht', [{ id: vorhanden ? vorhanden.id : 'g-' + datum, datum: datum, kg: kg, quelle: 'health', aktualisiert: jetzt }]);
    gespeichert.push('gewicht');
  }
  return gespeichert;
}
