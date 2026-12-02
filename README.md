# TuX-Wetter für Cinnamon

TuX-Wetter ist ein deutschsprachiges Wetter-Desklet für Cinnamon. Es zeigt
aktuelle Wetterdaten, Stunden- und Tagesprognosen, mehrere gespeicherte Orte,
Wetterwarnungen sowie optionale Luftqualitäts-, Pollen- und Monddaten.

**TuX-Wetter 0.x ist ein Fork von Tux-Wetter-KDE von Mastertac.**

## Neu in Version 0.6

- Die Wetteransicht wurde mit gezeichneten Symbolen und Temperaturbalken
  modernisiert.
- In den Optionen lassen sich fünf bis zehn Vorschautage ab morgen wählen.
  Open-Meteo liefert bis zu zehn Tage; andere Wetterdienste können weniger
  bereitstellen. Fehlende Angaben werden als nicht verfügbar angezeigt.
- Die automatische Updateprüfung beim Start läuft asynchron und verwendet
  weiterhin dieselbe GitHub-Revision für alle Update-Dateien.

## Neu in Version 0.5

- Die Update-Funktion wurde überarbeitet und lädt die aktuelle Version aus
  dem Ordner `latest-release`.
- Der Versionshinweis ist einheitlich dargestellt; ein Link führt zu den
  Releases des Originalprojekts von Mastertac.

## Neu in Version 0.3

- Das animierte Schloss oben rechts sperrt oder erlaubt das Verschieben.
  Es arbeitet unabhängig vom Einstellungsfenster.
- Lange Ortsnamen werden vollständig angezeigt und bei Bedarf umgebrochen.
- Die Update-Prüfung lädt zusammengehörige Dateien derselben GitHub-Revision.

## Voraussetzungen

- Linux mit **Cinnamon 6.4 oder neuer**
- funktionierendes Internet
- `curl`
- ein Wetterdienst ohne Registrierung:
  - Open-Meteo (Standard)
  - wttr.in
  - MET Norway / yr.no

Es wird kein API-Schlüssel und kein Benutzerkonto benötigt. `GJS`, `GLib`,
`Gio`, `Clutter` und `St` werden von Cinnamon bereitgestellt und müssen nicht
separat installiert werden.

`curl` prüfen:

```bash
command -v curl
```

Falls der Befehl fehlt:

```bash
sudo apt update
sudo apt install curl
```

## Installation über die Cinnamon-Oberfläche

1. Lade `Tux-Wetter-Cinnamon-0.6.zip` aus `latest-release` herunter.
2. Öffne **Systemeinstellungen → Desklets**.
3. Öffne das Menü **Hinzufügen** beziehungsweise **Aus Datei installieren**.
4. Wähle die ZIP-Datei aus.
5. Suche in der Liste nach **TuX-Wetter** und füge es mit **+** zum Desktop hinzu.
6. Öffne das Zahnrad am Desklet, um Standort und Anzeige einzurichten.

Das ZIP enthält bereits den erforderlichen Ordner
`tux-wetter@cinnamon-desklet`. Die ZIP-Datei darf nicht vorher entpackt
werden, wenn sie über den Desklet-Manager importiert wird.

## Manuelle Installation

Wenn deine Cinnamon-Version keinen Dateiimport anbietet:

```bash
mkdir -p ~/.local/share/cinnamon/desklets
unzip Tux-Wetter-Cinnamon-0.6.zip -d ~/.local/share/cinnamon/desklets
```

Danach **Systemeinstellungen → Desklets** öffnen, TuX-Wetter aktivieren und
auf dem Desktop platzieren.

## Erste Einrichtung

1. Öffne das Zahnrad am Desklet.
2. Suche unter **Standort suchen** nach einem Ort oder trage
   `Breitengrad,Längengrad` ein.
3. Speichere mehrere Orte in der Ortsliste.
4. Wähle den Wetterdienst und das Farbthema.
5. Klicke unten auf **Speichern und übernehmen**.
6. Mit **Abbrechen** werden die zuletzt übernommenen Einstellungen
   wiederhergestellt.

Die Pfeile unter dem Ortsnamen wechseln zwischen gespeicherten Orten.
Zusätzlich funktionieren Mausrad und rechte Maustaste am Desklet.

Das Schloss oben rechts schaltet die Verschiebesperre um: Geschlossen ist das
Desklet gesperrt, geöffnet lässt es sich ziehen. Beim Start ist es gesperrt;
das Öffnen oder Schließen der Einstellungen ändert die Sperre nicht.
Ist in Cinnamon die globale Desklet-Sperre aktiv, muss sie zuerst aufgehoben
werden.

## Funktionen

- aktuelle Temperatur, Gefühlte Temperatur und Wetterbeschreibung
- sechs Stundenwerte und fünf bis zehn einstellbare Vorschautage
- Windrichtung, Windgeschwindigkeit, Feuchtigkeit, Druck und UV-Index
- Regenwahrscheinlichkeit und Sonnenaufgang/-untergang
- mehrere Orte mit schneller Umschaltung
- Open-Meteo, wttr.in und MET Norway / yr.no
- DWD- und GeoSphere-Austria-Warnungen
- Luftqualität, Pollen und Mondphase/-zeiten
- native Cinnamon-Oberfläche mit Cairo-Verläufen und Wettersymbolen
- skalierbare Kartengröße und einstellbare Hintergrunddeckkraft

## Aktualisierung

Über das Kontextmenü des Desklets kann nach GitHub-Updates gesucht werden.
In den Optionen gibt es zusätzlich **Auf Updates prüfen**. Wenn GitHub eine
höhere Version meldet, erscheint zuerst ein Hinweis und danach ein Dialog mit
**Updaten** und **Abbrechen**. Beim Updaten werden die drei Desklet-Dateien
aus dem Ordner `latest-release` des GitHub-Zweigs
`GuideOS-1.1-Cinnamon-6.4.13` geladen. Die Prüfung und alle Downloads verwenden
dieselbe GitHub-Revision; Cinnamon muss anschließend neu geladen werden.
Für jede Veröffentlichung werden die drei Dateien und das ZIP mit
Versionsnummer in `latest-release` aktualisiert.

Beim Start prüft das Desklet automatisch, ob auf GitHub eine neuere Version
vorliegt. Die aktuell installierte Version wird unten im Desklet angezeigt.

## Fehlerbehebung

### Das Desklet erscheint nicht

Prüfe, ob der UUID-Ordner exakt so heißt:

```text
tux-wetter@cinnamon-desklet
```

Desklets neu laden:

```bash
cinnamon --replace &
```

### Es werden keine Daten angezeigt

Prüfe Internet und `curl`:

```bash
curl -I https://api.open-meteo.com
```

Cinnamon-Fehler ansehen:

```bash
journalctl --user -b --no-pager | grep -i cinnamon
```

### Einstellungen oder Darstellung sind veraltet

Entferne das Desklet vom Desktop, lade es im Desklet-Manager neu und füge es
wieder hinzu. Die persönlichen Einstellungen liegen getrennt vom Paket unter
`~/.config/cinnamon/spices/tux-wetter@cinnamon-desklet/`.

## Entwicklung

Die drei Paketdateien sind:

- `desklet.js`
- `metadata.json`
- `settings-schema.json`

Das Projekt ist auf GitHub verfügbar:

<https://github.com/19nkn80/Tux-Wetter-Cinnamon>
