# Questbuch

Ein Uni-Planer für Windows und Linux. Er verbindet Fächer mit Wochenzielen und ECTS-Pensum, einen Tagesplan mit Zeitleiste, einen Wochenplan, Stundenplan, Klausuren und einen Stundenzettel für Tutor-Jobs. Der Rückblick zeigt, ob du genug Zeit in deine Fächer steckst. Alles läuft lokal. Optional synchronisiert Questbuch deine Daten über ein privates GitHub-Repo zwischen mehreren Geräten.

## Installation / Update
**Windows:** `Installieren.cmd` doppelklicken. Das Skript kopiert die App nach `%USERPROFILE%\Questbuch`, baut den Starter `Questbuch.exe` und legt die Verknüpfung „Questbuch“ auf dem Desktop und im Startmenü an. Das ist nur einmal nötig: Danach sucht Questbuch bei jedem Start auf GitHub nach einer neuen Version und spielt sie automatisch ein. Ohne Internet startet einfach die vorhandene Version. Nur wenn sich der Starter selbst ändert (`tools/Launcher.cs`), musst du `Installieren.cmd` erneut ausführen.

**Linux** (z. B. Omarchy/Arch, braucht Chromium, Chrome, Brave oder Edge):
```bash
git clone https://github.com/g-sebastian/Questbuch.git ~/Questbuch
cd ~/Questbuch && ./install-linux.sh
```
Danach findest du Questbuch im App-Menü (Omarchy: Super + Leertaste) oder startest es mit `questbuch`. Ein Update holst du mit `questbuch update`.

Deine Daten bleiben bei jedem Update erhalten.

## Sync zwischen Geräten
Questbuch kann deine Daten automatisch zwischen mehreren Laptops abgleichen, auch zwischen Windows und Linux. Dafür liegen sie als eine Datei in einem **privaten** GitHub-Repository.
1. Auf GitHub ein privates Repo anlegen, z. B. `questbuch-daten`.
2. Unter *Settings → Developer settings → Fine-grained tokens* einen Token anlegen:
   - Repository access: *Only select repositories* → nur `questbuch-daten`
   - Permissions: *Contents: Read and write*
3. In Questbuch unter ⚙ → „Sync zwischen Geräten“ → „Einrichten“ Repo und Token eintragen. Auf dem zweiten Gerät machst du dasselbe.

Ab dann läuft alles automatisch: beim Start, etwa 20 Sekunden nach jeder Änderung, alle 3 Minuten, beim Minimieren und wenn du das Fenster wieder öffnest. Das Wolken-Symbol oben zeigt den Status (✓ synchronisiert, • steht aus, ! offline oder Fehler), ein Klick darauf synchronisiert sofort.
- Änderungen auf beiden Geräten werden pro Eintrag zusammengeführt. Hast du denselben Eintrag auf beiden Geräten geändert, gewinnt das Gerät, das gerade synchronisiert.
- Offline arbeiten geht problemlos. Die Änderungen werden nachgeholt, sobald wieder Internet da ist.
- Der Token bleibt nur auf dem jeweiligen Gerät gespeichert und wird nie mit synchronisiert.

## Ansichten
- **Heute**: Ganz oben steht dein Datum mit den Stunden von heute im Vergleich zum Tagesziel. Darunter zeigt eine Leiste jedes Fach mit seinen Stunden in dieser Woche, gemessen am Wochenziel. Ein Strich markiert den Soll-Stand bis heute, daneben steht „x h voraus“ oder „x h hinterher“.
  - Links stehen die Aufgaben als Karten in der Fachfarbe, mit Uhrzeit, geschätzter Dauer und Deadline. Darunter siehst du **alle** übrigen offenen Aufgaben, damit nichts untergeht:
    - **Ungeplant:** alles ohne Datum, Aufgaben mit Deadline zuerst. Mit T legst du eine ausgewählte Aufgabe auf heute, mit M auf morgen. Ziehst du eine Aufgabe hierher, verliert sie ihr Datum.
    - **Anstehend:** alles, was für spätere Tage geplant ist, nach Tag gruppiert.
    - Beide Abschnitte lassen sich mit ▾ einklappen.
  - Was gestern (oder früher) nicht erledigt wurde, schiebt Questbuch automatisch auf heute, beim Start und um Mitternacht. Diese Aufgaben stehen oben, die Uhrzeit entfällt, und **↻ 2** zeigt, wie oft eine Aufgabe schon verschoben wurde. Abschalten kannst du das unter ⚙ Einstellungen.
  - Rechts oben steht **„Heute gelernt“**: pro Fach, wie lange du heute gelernt hast, inklusive laufendem Timer, dazu die Summe. Der Tutor-Job steht getrennt darunter.
  - Darunter zeigt der **Tagesverlauf** deine getrackten Zeiten als volle Blöcke und geplante Aufgaben als schraffierte Blöcke.
  - Mit **‹** über dem Tagesverlauf blätterst du zu vergangenen Tagen. Ein Klick auf einen Block öffnet „Zeit bearbeiten“, dort änderst du Von/Bis oder löschst die Zeit. So korrigierst du z. B. einen vergessenen Timer.
  - Läuft ein Timer länger als 3 h oder über Mitternacht, fragt Questbuch beim Stoppen nach. Dann kannst du ihn mit einem Klick kürzen (0,5–3 h) oder genau korrigieren. Läuft beim Öffnen der App noch ein Timer von gestern, kommt dieselbe Frage.
  - Ziehst du eine Aufgabe in den Tagesverlauf, bekommt sie eine Uhrzeit. Ein Doppelklick auf eine freie Stelle trägt Zeit nach, z. B. eine Vorlesung.
- **Woche**: Spalte für Spalte die Tage mit Ungeplant-Spalte, verschieben per Drag & Drop. Oben steht pro Fach „getrackt / Ziel + noch geplant“, unter jedem Tag die geplanten und getrackten Stunden.
- **Stundenplan** (Taste P): Hier trägst du Vorlesungen, Tutorien, Übungen usw. für jede Woche ein, jeweils mit Fach, Wochentag, Zeit, Raum und Dozent:in bzw. Tutor:in.
  - Neuer Termin mit **N** oder per Doppelklick ins Raster, ein Klick auf einen Termin bearbeitet ihn.
  - Die Termine erscheinen automatisch im Tagesverlauf (Heute), im Wochenplan und oben bei Heute als „Als Nächstes“.
  - Ein Klick auf den Termin → **„Als besucht eintragen“**, dann zählt die Zeit für das Fach.
- **Klausuren** (Taste K): alle Klausuren, Midterms, Wiederholungen und mündlichen Prüfungen. Zu jeder gibt es Datum, Uhrzeit, Dauer, Raum, Notiz/Hilfsmittel und nach der Prüfung die Note.
  - Anstehende Klausuren stehen mit Countdown oben, vergangene darunter mit Notendurchschnitt.
  - Neue Klausur mit **N**, ein Klick auf eine Karte bearbeitet sie.
  - **Aus TUMonline einfügen:** In TUMonline unter „Meine Prüfungen“ alles kopieren (Strg+A, Strg+C) und in Questbuch einfügen. Datum, Uhrzeit, Dauer, Raum bzw. mögliche Hörsäle, Anmeldestatus und Abmeldefrist werden übernommen, das Fach wird automatisch zugeordnet. Die Zuordnung kannst du vor dem Übernehmen noch ändern. Bereits vorhandene Klausuren werden aktualisiert statt doppelt angelegt.
  - Klausuren erscheinen auch im **Wochenplan** in der Tagesspalte und auf den **Fach-Kacheln** (nächste Klausur mit Countdown). Auf der Fachseite stehen alle Klausuren des Fachs.
  - Die nächste anstehende Klausur eines Fachs (ohne Midterms) ist sein **Prüfungstermin für das Semester-Pensum**.
- **Semester-Pensum** (unter Fächer): Die Gesamtstunden pro Fach ergeben sich aus deinem Wochenziel × Semesterwochen, oder, wenn du beim Fach ECTS einträgst, aus ECTS × 30 h (TUM-Standard: 1 Credit = 30 Arbeitsstunden).
  - Besuchte Vorlesungen und Tutorien (Präsenz) und dein Selbststudium werden beide davon abgezogen. Angezeigt wird, was noch offen ist und wie viel du dafür pro Woche brauchst.
  - Das Pensum zählt anteilig ab dem Tag, an dem du mit Questbuch angefangen hast. Diesen Tag kannst du unter ⚙ ändern.
  - Semesterbeginn und -ende trägst du unter ⚙ Einstellungen ein.
  - Die 30 h pro ECTS gelten für das ganze Semester inklusive Klausurvorbereitung. Deshalb verteilt Questbuch das ECTS-Pensum bis zum Prüfungstermin des Fachs. Ohne Termin rechnet es bis „Prüfungen bis“ (⚙, voreingestellt 13.03.2027).
  - Die **Lernpause** (⚙, voreingestellt 24.12.–06.01.) zählt nicht als Lernwoche.
- **Tutor-Job:** Beim Bearbeiten eines Fachs gibt es unter „Art“ die Option „Tutor-Job / Arbeit“, Diese Stunden zählen nicht als Lernzeit und nicht ins Pensum. Der Rückblick zeigt sie getrennt (Lernen · Tutor-Job · Sonstiges), das Wochenziel entspricht den Vertragsstunden.
  - **Stundenzettel:** Klick auf den Tutor-Job (unter Heute oder Fächer). „Pro Tag“ zeigt pro Tag eine Zeile je Tätigkeit (Vorbereitung, Tutorium, Meeting) mit Von–Bis und Dauer, dazu die Tagessumme und die Monatssumme. Mit ‹ › wechselst du den Monat.
    - **Tutorium** sind die im Stundenplan als gehalten eingetragenen Termine. **Meeting** sind Termine der Art „Meeting“ oder Einträge mit „Meeting“ im Namen. **Vorbereitung** ist alles andere (Timer, Korrektur).
    - Jeder Block wird aufgerundet, standardmäßig auf 15 min, einstellbar unter der Tabelle. Er wird am Stück dargestellt: Beginn plus aufgerundete Dauer, und die Vorbereitung liegt nie im Tutorium.
    - „Einzelzeiten“ zeigt die exakten Einträge. Ein Klick auf einen Tag springt dorthin.
    - „Kopieren“ legt die Tabelle in die Zwischenablage, zum Einfügen in Excel oder Word.
    - „CSV speichern“ lädt eine Datei für Excel herunter.
    - Ein Klick auf eine Zeile korrigiert den Eintrag.
- **Semester:** voreingestellt ist die TUM-Vorlesungszeit WiSe 2026/27 (12.10.2026 – 05.02.2027), änderbar unter ⚙.
- **„Warst du da?“** (Heute): Für vergangene Termine aus dem Stundenplan fragt Questbuch nach. Mit „Ja“ zählt die Zeit fürs Fach.
- **Fokus**: eine Aufgabe mit großem Timer, Pause und Erledigt (Strg+Enter)
- **Fächer**: Farbe, Wochenziel, Detailseite mit Verlauf
- **Rückblick**: Lernstunden im Vergleich zum Ziel, Durchschnitt pro Lerntag, Uni-Anteil, Stunden pro Tag und pro Fach (mit Zielmarke), die letzten 8 Wochen und was du erledigt hast

Das **Tagesziel** ist die Summe der Wochenziele geteilt durch deine Lerntage pro Woche. Die Lerntage stellst du unter Einstellungen ein, Standard sind 5.

## Workflow beim Lernen
- **Einfach Stoff lernen (ohne Aufgabe):** Drück **L** und dann die Nummer des Fachs, oder klick auf ▶ Lernen bei einem Fach unter Heute, Woche oder Fächer. Optional schreibst du rein, was du lernst (z. B. „Kapitel 4“). Leertaste pausiert, **Strg+Enter** beendet. Die Zeit zählt direkt in die Wochenstunden des Fachs.
- **Konkrete Aufgabe bearbeiten:** Klick auf ▶ Start an der Karte oder wähl sie aus und drück **S**. Die Zeit wird auf die Aufgabe und ihr Fach gebucht.
- **Vorlesung / Übung ohne Timer:** Drück **Z** oder doppelklick in den Tagesverlauf und trag die Zeit nach.

## Schnelleingabe
`Übungsblatt 5 #analysis @do @14:00 ~90 !fr`
- `#fach` ordnet die Aufgabe einem Fach zu. Eigene Kürzel wie `#gdb` oder `#itsec` legst du unter Fächer → Fach → Bearbeiten → „Kürzel für #“ fest, mehrere trennst du mit Leerzeichen. Ein Kürzel gewinnt immer vor einem Namensanfang, und jedes Kürzel darf nur einmal vergeben sein.
- `@heute`, `@morgen`, `@fr`, `@14.11.` oder `@backlog` legt den Tag fest, `@14:00` die Uhrzeit
- `~45`, `~90min` oder `~1,5h` setzt die geschätzte Dauer
- `!14.11.` oder `!fr` setzt die Deadline

## Tastenkürzel
| Taste | Aktion |
|---|---|
| Strg+K | Suche und Befehlsmenü |
| H W P K Q R | Heute, Woche, Stundenplan (P), Klausuren, Fächer (Q), Rückblick. 1–6 funktionieren weiterhin |
| F | Fokus |
| N | Neu in der aktuellen Ansicht: Aufgabe, im Stundenplan ein Termin, in Klausuren eine Klausur, in Fächer ein Fach |
| Shift+Q | Neues Fach (von überall) |
| Z | Zeit nachtragen |
| ↑ ↓ | Aufgabe auswählen |
| S | Timer der Auswahl starten / stoppen (ohne die Ansicht zu wechseln) |
| Leertaste / X | Auswahl abhaken (im Fokus: Timer starten oder pausieren) |
| Enter | Auswahl fokussieren |
| E | Auswahl bearbeiten |
| T / M / B | Auswahl auf heute, morgen oder ungeplant legen |
| Entf | Auswahl löschen |
| Strg+Enter | Im Fokus erledigen |
| Strg+Z | Rückgängig |
| D | Meine Daten ansehen / exportieren |
| ? | Alle Tastenkürzel |

## Deine Daten
- **Code und Daten sind getrennt:** Der Code liegt in diesem Repository bzw. installiert unter `%USERPROFILE%\Questbuch\app` (Linux: `~/.local/share/questbuch/app`). Deine persönlichen Daten liegen im Browser-Speicher des eigenen App-Profils unter `%USERPROFILE%\Questbuch\Profil` (Linux: `~/.local/share/questbuch/profil`). Mit Sync liegt zusätzlich eine Kopie in deinem privaten Daten-Repo, nie im Code-Repo. Dieser Ordner ist Edges interne Datenbank und nicht zum direkten Lesen gedacht.
- **Einsehen:** Taste **D** oder ⚙ → „Meine Daten“ zeigt alles als Tabellen: Fächer, Aufgaben, Zeiten, Stundenplan und Klausuren. Jede Tabelle lässt sich als CSV für Excel exportieren.
- **Sichern:** „Alles sichern (JSON)“ lädt eine komplette Sicherung in den Ordner Downloads. Wiederherstellen kannst du sie unter ⚙ → Importieren. Die Seite zeigt auch, wann du zuletzt gesichert hast.

## Für Entwickler
- **Aufbau:**
  - `app/` ist die eigentliche App: `index.html`, `app.js` (gesamte Logik) und `style.css`. Es ist reines HTML, CSS und JavaScript, ohne Framework, Abhängigkeiten oder Build-Schritt.
  - `tools/Launcher.cs` ist der Starter `Questbuch.exe` (C#). `Installieren.ps1` kompiliert ihn beim Installieren und öffnet die App in einem eigenen Edge-Fenster (`--app`, eigenes Profil). Vorher vergleicht er den Commit in `version.txt` mit `main` auf GitHub und ersetzt bei Bedarf `app/`. Fehler stehen in `%USERPROFILE%\Questbuch\update-fehler.log`.
  - **Update veröffentlichen:** auf `main` pushen. Mehr ist nicht nötig, beide Geräte holen sich den Stand von dort.
  - `Installieren.ps1` / `Installieren.cmd` erledigen Installation und Update: App kopieren, Starter bauen, Desktop- und Startmenü-Verknüpfung anlegen.
  - `install-linux.sh` installiert unter Linux: App kopieren, Starter `~/.local/bin/questbuch` und Menüeintrag (`.desktop`) anlegen.
  - `tools/make-icon.ps1` erzeugt die Icons (PNG/ICO) aus `tools/icons/c-fahne.svg`.
- **Lokal ausprobieren:** `app/index.html` direkt im Browser öffnen oder einen beliebigen statischen Webserver auf `app/` zeigen lassen.
- **Datenmodell:** ein JSON-Objekt im `localStorage` unter dem Schlüssel `questbuch.v1` (`quests`, `tasks`, `sessions`, `timetable`, `exams`, `settings`). Änderungen am Format laufen über `migrate()` in `app.js`.
