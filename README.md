# Orbit

Orbit ist deine persönliche Web-App für **Training** und **Ernährung**. Sie läuft im Browser und auf dem iPhone (über Safari zum Home-Bildschirm hinzufügen). Die Daten liegen lokal im Browser und optional in einer Google Sheets-Tabelle. Alles ist gratis.

Unten gibt es vier Bereiche: **Home** (Übersicht mit Kurven und Bewertung deiner Kalorien), **Training** (deine Pläne), **Ernährung** und **Mehr** (Körper und Ziel, Design, Übungspool, Verlauf, Google Sheets).

## Aufbau

- `index.html`, `css/style.css`: Oberfläche (dunkel, futuristisch, fürs iPhone gebaut)
- `js/app.js`: Routing, Navigation unten (Home, Training, Ernährung, Mehr), Design, Ereignisse
- `js/logic.js`: Rechenlogik ohne Oberfläche (Gewichtsvorschlag, Kalorien pro Übung, Statistik)
- `js/energie.js`: Verbrauch pro Tag, Bewertung der Tagesbilanz, Gewichtstrend
- `js/farbe.js`: Farben und Schriften aus deiner Auswahl, Umfärben der Zeichnungen
- `js/titelbild.js`: Titelbilder der Pläne aus Text und Motiv
- `js/symbole.js`: Symbol für eine Mahlzeit aus ihrem Namen
- `js/coach.js`: Plan-Coach (Standortbestimmung, Pläne nach Ziel, Startgewichte)
- `js/store.js`: Datenschicht (lokal oder Google Sheets über Apps Script)
- `js/plan.js`: Trainingspläne anlegen, ändern, löschen; räumt beim Start Daten aus früheren Versionen auf
- `js/uebungsdb.js`: Übungen aus `data/uebungen.json` und deine eigenen
- `js/scanner.js`: Strichcode mit der Kamera lesen: eingebauter Leser des Browsers, sonst zxing-wasm (ZXing in WebAssembly, MIT, mit zxing-cpp unter Apache-2.0) in `assets/vendor/`
- `sw.js`: Service Worker, damit die App auch ohne Netz startet
- `js/views/`: `home.js` (Home), `coach.js` (Plan-Coach), `fitness.js` (Training: Pläne), `plan.js` (Plan bearbeiten), `training.js` (Training läuft), `pool.js` (Übungspool und Übung), `fortschritt.js` (Verlauf), `essen.js` (Ernährung), `einstellungen.js` (Mehr), gemeinsame Teile in `fit.js`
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

Die Tabellen-Tabs (`training`, `einheiten`, `plaene`, `plan`, `essen`, `gewicht`, `uebungen`) entstehen beim ersten Speichern automatisch.

### 2. App verbinden

1. Repo auf GitHub anlegen und die Dateien hochladen.
2. **Settings → Pages**: Branch `main`, Ordner `/ (root)`. Die App ist dann unter der Pages-Adresse erreichbar.
3. App öffnen, unten auf **Mehr** tippen: Web-App-URL und Token eintragen, dann **Verbindung testen**. Dort trägst du auch Grösse, Alter und dein Ziel ein.

Wichtig fürs iPhone: Die App auf dem Home-Bildschirm hat einen eigenen Speicher, getrennt von Safari. URL und Token gibst du dort einmal ein. Danach holt sie alle Daten aus dem Sheet.

Ohne Verbindung läuft die App komplett lokal im Browser. Daten bleiben dann auf dem Gerät.

### 3. Lokal ausprobieren

ES-Module funktionieren nur über http, nicht per Doppelklick auf `index.html`. Ein Doppelklick zeigt deshalb nur einen Hinweis.

Im Projektordner im Terminal:

```bash
npm start
```

Dann `http://localhost:8000` öffnen. Ohne npm geht auch `python3 -m http.server 8000`.

## Home

- **Ernährung heute:** gegessen, dein Ziel für heute und dein geschätzter Verbrauch, dazu Protein. Solange der Tag läuft, zeigt Orbit, wie viel noch Platz hat, und warnt, wenn du schon darüber bist.
- **Gestern:** die ganze Tagesbilanz (gegessen − Verbrauch) mit Bewertung: «Passt perfekt», «Etwas zu viel/wenig» oder «Eher nicht», und was das ungefähr in Gramm Fett bedeutet.
- **Letzte 7 Tage:** Balken pro Tag um die Null-Linie, das Feld dahinter ist dein Zielbereich. Darunter der Schnitt und was er pro Woche ausmacht, und was die Waage in der gleichen Zeit sagt.
- **Körpergewicht:** jeden Tag (am besten morgens) eintragen. Die Kurve zeigt den 7-Tage-Schnitt, damit Tagesschwankungen nicht stören.
- **Kraft:** das aktuellste Gewicht für Bankdrücken, Kniebeuge und Kreuzheben mit kleiner Kurve, und diese Woche (Trainings, Sätze, kcal).
- **Wettkampf:** mit einem Datum unter **Mehr → Wettkampf** (oder aus dem Plan-Coach) zeigt Home einen Countdown, dein geschätztes Maximum pro Lift aus den letzten 6 Wochen, das Total im Vergleich zum Ziel-Total, die DOTS-Punkte, die Phase (Aufbau ab 9 Wochen, Kraft 4 bis 8 Wochen, Peaking 1 bis 3 Wochen, Wettkampfwoche) und dein Gewicht im Vergleich zur Gewichtsklasse.
- **Rückblick:** am Montag und Dienstag steht oben die letzte Woche: Trainings, Sätze, bewegte Tonnen, neue Bestwerte, Kalorien-Schnitt, Protein und wie sich das Gewicht verändert hat.

## Training

- **Training (Pläne):** jeder Plan als Karte mit Titelbild. Der Plan, den du am längsten nicht trainiert hast, steht als «Als Nächstes» oben. Ohne Plan gibt es einen Knopf für einen Plan mit den drei Grundübungen.
- **Plan-Coach:** «Plan-Coach» unter den Plänen (oder unter Mehr) macht mit dir eine Standortbestimmung in 6 Fragen: Ziel (Powerlifting, Kraft, Muskelaufbau, Fett verlieren, Ausdauer und Fitness), Erfahrung, Tage pro Woche und Minuten pro Training, Geräte (Studio, zuhause mit Kurzhanteln, nur Körpergewicht), Bestwerte in Kniebeuge, Bankdrücken und Kreuzheben (bei Powerlifting auch Ziel-Total und Wettkampf) und Schwachstellen. Daraus baut Orbit deine Pläne mit Haupt- und Hilfsübungen, Sätzen, Wiederholungen und Startgewichten. Im Vorschlag kannst du jede Übung tauschen oder löschen und passende Übungen dazunehmen. Dann übernimmst du die Pläne, zusätzlich zu deinen oder anstelle davon (deine gespeicherten Trainings bleiben).
- **So rechnet der Coach:** Maximum aus deinem besten Satz nach Epley (Gewicht × (1 + Wiederholungen / 30)). Startgewicht = Prozent vom Maximum, auf 2,5 kg gerundet. Der schwächste Lift ergibt sich aus dem Anteil am Total (Faustregel: Kniebeuge etwa 35 %, Bankdrücken 25 %, Kreuzheben 40 %). DOTS-Punkte mit den Koeffizienten der IPF. Pro Training plant Orbit nur so viele Sätze, wie in die Zeit passen (etwa 3 Minuten pro Satz). Alles regelbasiert, ohne KI-Dienst, gratis und ohne Netz.
- **Titelbild:** im Plan auf «Bild ändern» tippen. Du schreibst einen Text (zum Beispiel «Push Day») und wählst eines von sechs Motiven (Orbit, Gelände, Raster, Puls, Splitter, Hantel) oder «Zufall». Orbit zeichnet das Bild selbst, gratis und ohne Netz, in deiner Design-Farbe.
- **Plan bearbeiten:** auf einen Plan tippen. Name ändern, Übungen aufklappen und Sätze, Wiederholungen und Reihenfolge einstellen oder die Übung entfernen. «Übung aus dem Pool» öffnet den Pool im Hinzufügen-Modus. Alles wird sofort gespeichert.
- **Aufwärmen und Scheiben:** bei Langhantel-Übungen klappst du «Aufwärmen und Scheiben» auf. Für Grundübungen steht dort eine Aufwärm-Treppe (leere Stange, dann 40, 60, 75 und 85 % vom Arbeitsgewicht), für jedes Gewicht mit den Scheiben pro Seite (Stange 20 kg, Scheiben 25 bis 1,25 kg, in den Farben der Wettkampfscheiben).
- **Training läuft:** eine Übung nach der anderen mit Zeichnung (Start und Ende), Gewichtsvorschlag, Sätzen zum Abhaken und den Kalorien bisher. Nach jedem abgehakten Satz läuft die **Pause** rückwärts (Grundübungen 2:30, alle anderen 1:30), mit −30 und +30 Sekunden und einem Knopf zum Beenden. Ein angefangenes Training bleibt gespeichert, auch wenn du die App schliesst. Beim Beenden gehen alle abgehakten Sätze ins Sheet.
- **Verlauf:** über die Kraft-Kacheln auf der Home-Seite oder unter Mehr. Kurve des schwersten Gewichts pro Training, Bestwert und die letzten Trainings, für jede Übung, die du trainiert hast.

## Übungspool

Den Pool findest du unter **Mehr → Übungspool**, und im Plan über «Übung aus dem Pool».

- **269 Übungen**, alle als Strichzeichnung (keine Fotos von echten Menschen), mit deutschem Namen, Muskelgruppe, Gerät und Anleitung (auf Englisch).
- **Suchen** geht auf Deutsch und Englisch, auch nach Muskeln (z. B. «Bizeps»). Häufige Übungen stehen zuerst.
- **Auf eine Übung tippen** öffnet die Detailseite: Zeichnung, Kalorien pro Satz, Muskeln, Anleitung und «Zum Plan hinzufügen» mit Plan (oder neuem Plan), Sätzen und Wiederholungen.
- **Eigene Übung erfassen** ganz unten im Pool: Name, Muskelgruppe, Gerät und Art. Eigene Übungen haben keine Zeichnung.
- **Quelle:** Zeichnungen und Anleitungen von [Everkinetic](https://github.com/everkinetic/data), Lizenz [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Geändert: olivgrün eingefärbt, Hintergrund entfernt, deutsche Namen und Gruppen ergänzt. Die geänderten Zeichnungen und die Übungsliste stehen unter derselben Lizenz. Die Quelle steht auch in der App.

## Wie die Zahlen entstehen

- **Gewichtsvorschlag:** Hast du im letzten Training mit dieser Übung alle Wiederholungen geschafft, schlägt die App das Gewicht plus einen Schritt vor (Langhantel, Kabel und Multipresse 2,5 kg, Kurzhantel 2 kg, Maschine 5 kg). Sonst bleibt das Gewicht gleich. Bei Übungen mit Körpergewicht kommt der Tipp «eine Wiederholung mehr».
- **Kalorien pro Übung:** Schätzung nach der MET-Formel: MET × Körpergewicht × Zeit. Ein Satz zählt mit Pause 2,5 Minuten. MET: Grundübungen 5, Isolationsübungen 3,5, Halteübungen 2,8. Das Körpergewicht kommt aus deinem Gewichtsverlauf (Home). Das ist eine Faustregel, kein Messwert.
- **Verbrauch pro Tag:** Grundumsatz nach der Formel von Mifflin-St Jeor (aus Gewicht, Grösse, Alter, Geschlecht) mal einem Faktor für den Alltag ohne Training (sitzend 1,25, teils auf den Beinen 1,4, viel auf den Beinen 1,55), plus die Kalorien deiner Trainings an diesem Tag. Die Formel liegt bei den meisten Menschen bis etwa 10 % neben dem gemessenen Wert. Läuft dein Gewicht über Wochen anders als erwartet, trag unter **Mehr → Eigene Werte** deinen eigenen Bedarf ein.
- **Bewertung:** Ziel «Muskeln aufbauen, Fett verlieren» (Rekomposition): Eine Tagesbilanz von −150 bis −500 kcal passt perfekt. Abnehmen −300 bis −750, Halten −200 bis +200, Zunehmen +150 bis +450. Bis 250 kcal daneben heisst «etwas zu viel/wenig», mehr «eher nicht».
- **Fett:** 1 kg Körperfett entspricht rund 7700 kcal.
- **Protein-Ziel:** 2 g pro kg Körpergewicht (Studien zum Muskelaufbau nennen 1,6 bis 2,2 g/kg). Ein eigenes Ziel geht unter **Mehr → Eigene Werte**.
- **Diese Woche:** zählt ab Montag.

## Ernährung

- **Bilanz für heute:** Kalorien und Protein, das Ziel richtet sich nach deinem Verbrauch und wächst mit den Kalorien aus dem Training.
- **Strichcode scannen:** «Strichcode scannen» öffnet die Kamera und liest den Strichcode (EAN) auf der Packung. Die App holt Kalorien und Protein bei [Open Food Facts](https://world.openfoodfacts.org), dort sind auch viele Produkte aus der Migros und dem Coop erfasst. Danach siehst du das Produktbild, wählst die Menge und trägst ein. Bei Getränken (zum Beispiel Milch) rechnet Orbit in ml: 1 Glas = 200 ml, 300 ml, 500 ml oder die ganze Packung, und daraus Kalorien und Protein. Gescannte Produkte merkt sich Orbit mit deiner letzten Menge: Beim nächsten Mal sind sie sofort da, auch ohne Netz. Ohne Kamera kannst du die Nummer unter dem Strichcode eintippen. Auf dem iPhone fragt Safari beim ersten Mal nach der Kamera.
- **Von Hand:** für Selbstgekochtes, mit kcal und Protein. Mit **Foto** machst du ein Bild mit der Kamera oder nimmst eines aus der Galerie. Orbit verkleinert es auf ein kleines Quadrat, damit es ins Sheet passt. Ohne Foto zeigt Orbit ein passendes Symbol (🍛 bei Curry, 🥤 bei einem Shake …). Was du schon einmal gegessen hast, trägst du mit einem Tipp nochmal ein.
- **Vorlagen:** unter «Heute erfasst» auf «Als Vorlage speichern» tippen, die Einträge wählen und einen Namen geben (zum Beispiel «Frühstück wie immer»). Danach trägt ein Tipp auf die Vorlage alles auf einmal ein. Fotos kommen nicht in die Vorlage, damit das Sheet klein bleibt.

## Apple Health, Apple Watch und Garmin

Eine Web-App kann Health-Daten nicht selbst lesen. Darum schickt ein **Kurzbefehl** auf dem iPhone die Werte jeden Abend ins Sheet. Dann rechnet die Home-Seite für vergangene Tage mit deinem gemessenen Verbrauch (aktive Energie + Ruheenergie) statt mit der Schätzung, zeigt die Schritte und übernimmt dein Gewicht von der Waage.

1. **Garmin:** in Garmin Connect die Verbindung zur Health-App einschalten (aktive Energie, Ruheenergie, Schritte, Gewicht). Mit einer Apple Watch ist alles schon in Health.
2. **Skript:** neue Version von `apps-script/Code.gs` einfügen, speichern und unter **Bereitstellen → Bereitstellungen verwalten → Bearbeiten → Neue Version** bereitstellen. Die URL bleibt gleich.
3. **Kurzbefehl «Orbit Health»:** «Health-Messungen suchen» für aktive Energie, Ruheenergie und Schritte (Startdatum heute), je mit «Statistiken berechnen → Summe». Dazu «Health-Messungen suchen» für Gewicht (neueste zuerst, Begrenzen auf 1). Dann «Inhalte von URL abrufen»: Web-App-URL, Methode POST, Anfragetext JSON mit `token`, `action` = `health`, `aktiv`, `ruhe`, `schritte`, `kg`. Optional `datum` (JJJJ-MM-TT), sonst nimmt das Skript heute.
4. **Automation:** täglich um 23:30 «Sofort ausführen».

Das Skript speichert pro Tag eine Zeile im Blatt `aktivitaet` und ersetzt den Gewichtseintrag des Tages. Den Stand siehst du unter **Mehr → Apple Health**. Den Token nie weitergeben: wer ihn hat, kann ins Sheet schreiben.

## Design

Unter **Mehr → Design** stellst du alles selbst ein:

- **Farbschema:** fertige Vorschläge (Oliv, Oliv & Gold, Schwarz & Gold, Grasgrün, Eis) als Startpunkt.
- **Akzentfarbe:** für Knöpfe, Zahlen und Kurven. Neun Farben zur Auswahl oder mit dem Farbwähler jede beliebige Farbe. Zu dunkle Farben hellt Orbit etwas auf, damit sie auf dem dunklen Grund lesbar bleiben.
- **Linien und Zeichnungen:** wie die Akzentfarbe oder eine eigene Farbe. Auch die Übungszeichnungen werden in diese Farbe umgefärbt.
- **Hintergrund:** getönt (fast schwarz im Ton deiner Farbe) oder neutrales Schwarz.
- **Schrift:** Futuristisch (Chakra Petch), Sportlich (Barlow Condensed), Modern (Space Grotesk), Rund (Nunito) oder die Systemschrift des iPhones. Die Schriften kommen gratis von Google Fonts.

Das Design bleibt auf dem Gerät gespeichert.

## App-Icon

Das Icon (Orbit-Ringe mit Hantel, ohne Text) liegt in `assets/`: `apple-touch-icon.png` (iPhone), `icon-192.png` und `icon-512.png` (Manifest), `favicon.png` und die Vorlage `icon.svg`. Das iPhone merkt sich das Icon beim Hinzufügen zum Home-Bildschirm: für das neue Icon die App vom Home-Bildschirm entfernen und in Safari neu hinzufügen. Vorher sicherstellen, dass alles ins Sheet übertragen ist (keine wartenden Einträge). Die Daten kommen danach aus dem Sheet zurück, aber URL, Token, Körperdaten und Design sind nur auf dem Gerät gespeichert und müssen neu eingetragen werden.

## Ohne Netz

- Die App startet auch ohne Empfang (Service Worker): Sie nimmt zuerst das Netz, damit Updates sofort da sind, sonst die gespeicherte Kopie.
- Ist Google Sheets verbunden und das Netz weg, merkt sich die App jede Änderung und sendet sie später in der richtigen Reihenfolge, sobald wieder Empfang da ist. Auf der Home- und der Trainingsseite steht dann «… Änderungen warten aufs Netz». Unter **Mehr** gibt es «Jetzt senden».

## Tests

```bash
npm test        # Logik, Energie, Farben, Übungsdaten (alle Zeichnungen vorhanden) und ein Durchlauf durch alle Ansichten
npm run check   # Syntax aller Module
```
