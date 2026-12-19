# Orbit

Orbit ist deine persönliche Web-App für Fitness, Haushalt, Einkauf und Organisation. Läuft im Browser und auf dem iPhone (zum Home-Bildschirm hinzufügen). Daten liegen lokal im Browser und optional in einer Google Sheets-Tabelle.

## Aufbau

- `index.html`, `css/style.css`: Oberfläche (dunkles Design, Neon-Akzente, 3D-Elemente)
- `js/app.js`: Routing, Navigation, Ereignisse
- `js/logic.js`: Rechenlogik ohne Oberfläche (Vorschläge, Blockbau, Kalender-Datei)
- `js/seed.js`: Startdaten (Übungen, Trainingsvorlage, Haushalt-Aufgaben)
- `js/store.js`: Datenschicht (lokal oder Google Sheets über Apps Script)
- `js/views/`: eine Datei pro Bereich (heute, fitness, haushalt, einkauf, orga, einstellungen)
- `apps-script/Code.gs`: Backend, wird in die Google Tabelle eingefügt
- `assets/uebungen/`: eigene Fotos der Übungen
- `tests/`: Tests für Logik, Datenschicht und Ansichten

## Einrichtung

### 1. Google Tabelle und Backend (optional, aber empfohlen)

1. Google Tabelle „Alltag“ öffnen (liegt schon in deinem Drive).
2. Menü **Erweiterungen → Apps Script**. Den Inhalt von `apps-script/Code.gs` komplett einfügen und speichern.
3. Zahnrad **Projekteinstellungen → Skript-Eigenschaften → Eigenschaft hinzufügen**:
   - Name: `ALLTAG_TOKEN`
   - Wert: ein langer, zufälliger Text (zum Beispiel aus einem Passwort-Manager). Dieses Geheimnis gehört nicht ins Git-Repo.
4. **Bereitstellen → Neue Bereitstellung → Typ: Web-App**
   - Ausführen als: **Ich**
   - Zugriff: **Jeder**
   - Die Web-App-URL kopieren. Der Token schützt die Daten, nicht die URL.

Die Tabellen-Tabs (`uebungen`, `plan`, `training`, …) entstehen beim ersten Speichern automatisch.

### 2. App verbinden

1. Repo auf GitHub anlegen und die Dateien hochladen.
2. **Settings → Pages**: Branch `main`, Ordner `/ (root)`. Die App ist dann unter der Pages-Adresse erreichbar.
3. App öffnen, unten auf der Startseite den Link **Einstellungen und Verbindung** antippen: Web-App-URL und Token eintragen, dann **Verbindung testen**. Danach werden Startdaten in die Tabelle geschrieben. Dort lässt sich auch das Körpergewicht und das Kalorienziel setzen.

Ohne Verbindung läuft die App komplett lokal im Browser. Daten bleiben dann auf dem Gerät.

### 3. Eigene Fotos der Übungen

Bilder in `assets/uebungen/` ablegen, zum Beispiel `kniebeuge.jpg`. Dann in der Tabelle `uebungen` in der Spalte `bild` den Pfad eintragen: `assets/uebungen/kniebeuge.jpg`. Ohne Bild erscheint ein Platzhalter mit dem Anfangsbuchstaben.

### 4. Lokal ausprobieren

ES-Module funktionieren nur über http, nicht per Doppelklick auf `index.html`. Ein Doppelklick zeigt deshalb nur einen Hinweis.

Im Projektordner im Terminal:

```bash
npm start
```

Dann `http://localhost:8000` öffnen. Ohne npm geht auch `python3 -m http.server 8000`.

### 5. Kalender

Tab **Orga** → Button **Kalender-Datei herunterladen**. Auf dem iPhone die Datei öffnen und **Zu Kalender hinzufügen** wählen. Termine werden zur Uhrzeit eingetragen, Aufgaben als Ganztagstermin am Fälligkeitstag.

Eine automatische Synchronisierung mit Google Kalender ist noch nicht gebaut.

## Wie die Vorschläge entstehen

- **Training:** Alle Sätze einer Übung mit Zielwiederholungen geschafft und RPE 8 oder darunter: Gewicht um den Schritt der Übung erhöhen. Bei RPE 9.5 oder mehr: Gewicht halten. Keine KI, nur Regeln.
- **Kalorien:** grobe Schätzung nach MET-Formel (MET × Körpergewicht × Stunden). Das ist eine Faustregel, kein Messwert.
- **Plan:** Alle drei Monate entsteht ein neuer Block aus der Vorlage in `js/seed.js`. Die Slots mit „rotiert“ nehmen die Zusatzübung aus dem Pool, die am längsten nicht trainiert wurde.

## Tests

```bash
npm test
```

Benötigt Node 20 oder neuer. Es gibt keine weiteren Abhängigkeiten.
