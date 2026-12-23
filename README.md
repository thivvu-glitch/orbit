# Orbit

Orbit ist deine persönliche Web-App für **Training** und **Ernährung**. Sie läuft im Browser und auf dem iPhone (über Safari zum Home-Bildschirm hinzufügen). Die Daten liegen lokal im Browser und optional in einer Google Sheets-Tabelle. Alles ist gratis.

Haushalt, Einkauf und Orga sind zurzeit ausgeblendet. Ihre Dateien liegen noch in `js/views/` (haushalt.js, einkauf.js, orga.js) und können später zurückkommen. Ihre Daten im Sheet bleiben unverändert.

## Aufbau

- `index.html`, `css/style.css`: Oberfläche (dunkles Olivgrün, futuristisch, fürs iPhone gebaut)
- `js/app.js`: Routing, Navigation unten (Training, Übungen, Ernährung, Mehr), Ereignisse
- `js/logic.js`: Rechenlogik ohne Oberfläche (Gewichtsvorschlag, Kalorien, Statistik)
- `js/store.js`: Datenschicht (lokal oder Google Sheets über Apps Script)
- `js/plan.js`: Trainingspläne anlegen, ändern, löschen; räumt beim Start Daten aus früheren Versionen auf
- `js/uebungsdb.js`: Übungen aus `data/uebungen.json` und deine eigenen
- `js/scanner.js`: Strichcode mit der Kamera lesen (Bibliothek html5-qrcode in `assets/vendor/`, Apache-2.0)
- `sw.js`: Service Worker, damit die App auch ohne Netz startet
- `js/views/`: `fitness.js` (Training: Pläne und Statistik), `plan.js` (Plan bearbeiten), `training.js` (Training läuft), `pool.js` (Übungspool und Übung), `fortschritt.js` (Verlauf), `essen.js` (Ernährung), `einstellungen.js` (Mehr), gemeinsame Teile in `fit.js`
- `data/uebungen.json`, `assets/uebungen/`: 269 gezeichnete Übungen (siehe unten)
- `tools/uebungen_bauen.py`: baut die Übungsliste und die Zeichnungen aus den Everkinetic-Daten neu
- `apps-script/Code.gs`: Backend, wird in die Google Tabelle eingefügt
- `tests/`: Tests für Logik, Übungsdaten und alle Ansichten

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

Die Tabellen-Tabs (`plaene`, `plan`, `training`, `einheiten`, `essen`, `uebungen`) entstehen beim ersten Speichern automatisch.

### 2. App verbinden

1. Repo auf GitHub anlegen und die Dateien hochladen.
2. **Settings → Pages**: Branch `main`, Ordner `/ (root)`. Die App ist dann unter der Pages-Adresse erreichbar.
3. App öffnen, unten auf **Mehr** tippen: Web-App-URL und Token eintragen, dann **Verbindung testen**. Dort setzt du auch Körpergewicht, Kalorien- und Protein-Ziel.

Ohne Verbindung läuft die App komplett lokal im Browser. Daten bleiben dann auf dem Gerät.

### 3. Lokal ausprobieren

ES-Module funktionieren nur über http, nicht per Doppelklick auf `index.html`. Ein Doppelklick zeigt deshalb nur einen Hinweis.

Im Projektordner im Terminal:

```bash
npm start
```

Dann `http://localhost:8000` öffnen. Ohne npm geht auch `python3 -m http.server 8000`.

## Training

- **Training (Startseite):** oben die Statistik mit dem aktuellsten Gewicht für Bankdrücken, Kniebeuge und Kreuzheben (schwerster Satz im letzten Training, mit Unterschied zum Training davor und kleiner Kurve), darunter diese Woche (Trainings, Sätze, kcal). Dann deine Pläne: Der Plan, den du am längsten nicht trainiert hast, steht als «Als Nächstes» oben. Ohne Plan gibt es einen Knopf für einen Plan mit den drei Grundübungen.
- **Plan bearbeiten:** auf einen Plan tippen. Name ändern, Übungen aufklappen und Sätze, Wiederholungen und Reihenfolge einstellen oder die Übung entfernen. «Übung aus dem Pool» öffnet den Pool im Hinzufügen-Modus. Alles wird sofort gespeichert.
- **Training läuft:** eine Übung nach der anderen mit Zeichnung (Start und Ende), Gewichtsvorschlag, Sätzen zum Abhaken und den Kalorien bisher. Nach jedem abgehakten Satz läuft die **Pause** rückwärts (Grundübungen 2:30, alle anderen 1:30), mit −30 und +30 Sekunden und einem Knopf zum Beenden. Ein angefangenes Training bleibt gespeichert, auch wenn du die App schliesst. Beim Beenden gehen alle abgehakten Sätze ins Sheet.
- **Verlauf:** über die Statistik-Kacheln oder «Alle». Kurve des schwersten Gewichts pro Training, Bestwert und die letzten Trainings, für jede Übung, die du trainiert hast.

## Übungspool

- **269 Übungen**, alle als Strichzeichnung (keine Fotos von echten Menschen), mit deutschem Namen, Muskelgruppe, Gerät und Anleitung (auf Englisch).
- **Suchen** geht auf Deutsch und Englisch, auch nach Muskeln (z. B. «Bizeps»). Häufige Übungen stehen zuerst.
- **Auf eine Übung tippen** öffnet die Detailseite: Zeichnung, Kalorien pro Satz, Muskeln, Anleitung und «Zum Plan hinzufügen» mit Plan (oder neuem Plan), Sätzen und Wiederholungen.
- **Eigene Übung erfassen** ganz unten im Pool: Name, Muskelgruppe, Gerät und Art. Eigene Übungen haben keine Zeichnung.
- **Quelle:** Zeichnungen und Anleitungen von [Everkinetic](https://github.com/everkinetic/data), Lizenz [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Geändert: olivgrün eingefärbt, Hintergrund entfernt, deutsche Namen und Gruppen ergänzt. Die geänderten Zeichnungen und die Übungsliste stehen unter derselben Lizenz. Die Quelle steht auch in der App.

## Wie die Zahlen entstehen

- **Gewichtsvorschlag:** Hast du im letzten Training mit dieser Übung alle Wiederholungen geschafft, schlägt die App das Gewicht plus einen Schritt vor (Langhantel, Kabel und Multipresse 2,5 kg, Kurzhantel 2 kg, Maschine 5 kg). Sonst bleibt das Gewicht gleich. Bei Übungen mit Körpergewicht kommt der Tipp «eine Wiederholung mehr».
- **Kalorien pro Übung:** Schätzung nach der MET-Formel: MET × Körpergewicht × Zeit. Ein Satz zählt mit Pause 2,5 Minuten. MET: Grundübungen 5, Isolationsübungen 3,5, Halteübungen 2,8. Das Körpergewicht stellst du unter **Mehr** ein. Das ist eine Faustregel, kein Messwert.
- **Diese Woche:** zählt ab Montag.

## Ernährung

- **Bilanz für heute:** Kalorien und Protein, das Ziel wächst mit den Kalorien aus dem Training.
- **Strichcode scannen:** «Strichcode scannen» öffnet die Kamera und liest den Strichcode (EAN) auf der Packung. Die App holt Kalorien und Protein bei [Open Food Facts](https://world.openfoodfacts.org), dort sind auch viele Produkte aus der Migros und dem Coop erfasst. Danach wählst du die Menge (1 Portion, 50 g, 100 g …) und trägst ein. Ohne Kamera kannst du die Nummer unter dem Strichcode eintippen. Auf dem iPhone fragt Safari beim ersten Mal nach der Kamera.
- **Von Hand:** für Selbstgekochtes, mit kcal und Protein. Was du schon einmal gegessen hast, trägst du mit einem Tipp nochmal ein.

## Farbstil

Unter **Mehr → Design** gibt es drei Stile: **Oliv** (Standard), **Oliv & Gold** (olivgrüne Linien und Zeichnungen, goldene Knöpfe und Zahlen) und **Schwarz & Gold** (warmes Schwarz, alles in Gold, auch die Zeichnungen). Der Stil gilt für die ganze App und bleibt auf dem Gerät gespeichert.

## Ohne Netz

- Die App startet auch ohne Empfang (Service Worker): Sie nimmt zuerst das Netz, damit Updates sofort da sind, sonst die gespeicherte Kopie.
- Ist Google Sheets verbunden und das Netz weg, merkt sich die App jede Änderung und sendet sie später in der richtigen Reihenfolge, sobald wieder Empfang da ist. Auf der Trainingsseite steht dann «… Änderungen warten aufs Netz». Unter **Mehr** gibt es «Jetzt senden».

## Tests

```bash
npm test        # Logik, Übungsdaten (alle Zeichnungen vorhanden) und ein Durchlauf durch alle Ansichten
npm run check   # Syntax aller Module
```
