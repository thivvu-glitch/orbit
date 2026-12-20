# Orbit

Orbit ist deine persönliche Web-App für Fitness, Haushalt, Einkauf und Organisation. Läuft im Browser und auf dem iPhone (zum Home-Bildschirm hinzufügen). Daten liegen lokal im Browser und optional in einer Google Sheets-Tabelle.

## Aufbau

- `index.html`, `css/style.css`: Oberfläche (dunkles Design, Neon-Akzente, 3D-Elemente)
- `js/app.js`: Routing, Navigation, Ereignisse
- `js/logic.js`: Rechenlogik ohne Oberfläche (Vorschläge, Blockbau, Kalender-Datei)
- `js/seed.js`: Startdaten (Trainingsvorlage, Hauptübungen, Gym, Haushalt-Aufgaben)
- `js/store.js`: Datenschicht (lokal oder Google Sheets über Apps Script)
- `js/views/`: eine Datei pro Bereich (heute, haushalt, einkauf, orga, einstellungen) und für Fitness: `fitness.js` (Heute), `training.js`, `pool.js`, `fortschritt.js`, `essen.js`, gemeinsame Teile in `fit.js`
- `js/uebungsdb.js`: Anbindung an die freie Übungsdatenbank (Fotos, Anleitungen)
- `apps-script/Code.gs`: Backend, wird in die Google Tabelle eingefügt
- `assets/uebungen/`: eigene Fotos der Übungen
- `tests/`: Tests für Logik, Datenschicht und Ansichten

## Einrichtung

### 1. Google Tabelle und Backend (optional, aber empfohlen)

1. Google Tabelle „Orbit“ öffnen (liegt schon in deinem Drive).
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

### 3. Übungen aus der Datenbank

Alle Übungen kommen aus der [Free Exercise DB](https://github.com/yuhonas/free-exercise-db) (gemeinfrei, rund 900 Einträge mit Namen, Fotos und Anleitung auf Englisch). Die App hat keine eigene Übungsliste. Beim Start lädt sie die Datenbank von GitHub und speichert sie im Browser. Danach funktioniert die App auch ohne Netz. Beim allerersten Start braucht es einmal eine Verbindung.

- **Übung ansehen:** Im Training oder im Pool auf den Namen tippen. Die Detailansicht zeigt Start- und Endposition, die Muskeln und die Anleitung.
- **Suchen:** Im Pool ein englisches Wort eingeben (z. B. `squat`, `row`, `curl`). Die Muskelgruppen-Filter funktionieren mit den deutschen Namen.
- **Feste Übungen:** Die drei Hauptübungen (Kniebeuge, Bankdrücken, Kreuzheben) stehen im Plan fest, weil ihr Bestwert verfolgt wird. Plank und Laufen bleiben ebenfalls fest. Alles andere wechselt.
- **Coach:** Beim nächsten Block nimmt der Plan für die wechselnden Plätze eine Übung aus der passenden Muskelgruppe, und zwar die am längsten nicht trainierte. Gängige Geräte (Langhantel, Kurzhantel, Kabelzug) kommen zuerst.
- **Eigenes Foto:** In einer Datenbank-Übung unter „Eigenes Foto (Link)“ einen Bild-Link eintragen, zum Beispiel `assets/uebungen/kniebeuge.jpg`. Leer lassen, dann kommt das Foto wieder aus der Datenbank.
- **Eigene Übung:** Im Pool unter „Eigene Übung erfassen“. Sie bleibt im Speicher der App und wird nicht aus der Datenbank geholt.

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

## Der Fitness-Bereich

Oben im Fitness-Bereich gibt es fünf Reiter:

- **Heute:** Gym wählen, Trainingstag wählen, die Übungen des Tages mit Zielgewicht sehen und das Training starten. Pro Gym legst du fest, welche Geräte es gibt. Fehlt ein Gerät, steht bei der Übung „Gerät fehlt“.
- **Training:** eine Übung nach der anderen, mit Foto und Anleitung. Pro Satz Gewicht, Wiederholungen und RPE eintragen und abhaken. Danach läuft die Pause (3 Minuten bei Hauptübungen, 90 Sekunden sonst). „Tauschen“ ersetzt eine Übung nur für dieses Training durch eine aus derselben Muskelgruppe, die es im Gym gibt. Ein angefangenes Training bleibt gespeichert, auch wenn du die App schliesst.
- **Pool:** alle Übungen mit Fotos, Suche und Filter nach Muskelgruppe. Neue Übungen holst du aus der Datenbank oder erfasst sie selbst.
- **Fortschritt:** die 12 Wochen des Blocks mit Phasen, die Kurve des geschätzten Bestwerts (e1RM) für Kniebeuge, Bankdrücken und Kreuzheben, Hinweise vom Coach und der Knopf für den nächsten Block.
- **Essen:** Bilanz für heute (Kalorien und Protein), Suche per Barcode-Nummer über Open Food Facts und Eintrag von Hand. Kamera-Scan und KI-Schätzung für Selbstgekochtes kommen später.

Das Protein-Ziel stellst du in den Einstellungen ein.

## Wie die Vorschläge entstehen

- **Phasen:** Ein Block dauert 12 Wochen: Aufbau (Woche 1 bis 4, mehr Wiederholungen), Kraft (5 bis 8), Peak (9 bis 11, wenig Wiederholungen, schwer) und Test (Woche 12).
- **Gewicht:** Aus dem letzten Training rechnet der Coach den geschätzten Bestwert (Gewicht × (1 + (Wiederholungen + Reserve) / 30), Reserve = 10 − RPE). Daraus folgt das Gewicht für die Ziel-Wiederholungen und das Ziel-RPE von heute, gerundet auf den Schritt der Übung. In derselben Phase ändert es sich höchstens um zwei Schritte pro Training. Keine KI, nur Regeln.
- **Hinweise:** Steigt eine Hauptübung über drei Trainings nicht, schlägt der Coach eine Änderung vor. Einen neuen Bestwert meldet er auch.
- **Kalorien:** grobe Schätzung nach MET-Formel (MET × Körpergewicht × Stunden). Das ist eine Faustregel, kein Messwert.
- **Plan:** Alle drei Monate entsteht ein neuer Block aus der Vorlage in `js/seed.js`. Die Slots mit „rotiert“ nehmen eine Zusatzübung aus der Datenbank, die am längsten nicht trainiert wurde und die im gewählten Gym möglich ist.

## Tests

```bash
npm test
```

Benötigt Node 20 oder neuer. Es gibt keine weiteren Abhängigkeiten.

## Ziele, Körperwerte und Coach-Fragen

- **Körper** (Fortschritt): Gewicht und Bauchumfang eintragen. Der Trend zeigt die letzten drei Wochen, pro Woche gerechnet. Das eingetragene Gewicht wird auch für die Kalorien-Schätzung genutzt.
- **Ziele** (Einstellungen): Zielgewicht und Ziel-Bauchumfang. Ohne Ziel passiert bei der Kalorien-Automatik nichts.
- **Kalorien-Automatik**: Sinkt das Gewicht beim Abnehmen weniger als 0,25 % pro Woche, sinkt das Kalorienziel um 150 kcal, höchstens alle 14 Tage und nicht unter 1500 kcal. Fällt das Gewicht schneller als 1 % pro Woche, steigt das Ziel um 150 kcal. Ausschalten unter Einstellungen → „Kalorien automatisch anpassen: Aus“.
- **Coach-Fragen** (Einstellungen): Schwächen (Muskelgruppen) und Zeit pro Einheit. Jede Schwäche bekommt eine Zusatzübung am passenden Trainingstag: Beine → A, Brust, Rücken, Schulter → B, Arme, Core → C. Bei bis 45 Min. kommt nur die erste Schwäche dazu. Solange noch nichts trainiert ist, wird der erste Block sofort neu gebaut, sonst gelten die Antworten ab dem nächsten Block.
- **Pool**: zeigt alle Übungen der Datenbank, auch Dehnen und Übungen ohne Foto. In den Plan kommen nur Kraft-Zusatzübungen mit Foto.
