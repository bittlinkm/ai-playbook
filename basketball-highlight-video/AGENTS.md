# Bereich basketball-highlight-video: Highlight-Video eines Spielers

Gilt zusätzlich zu `AGENTS.md` im Root, wenn das Projekt `Bereich: basketball-highlight-video` nennt.

Ziel: aus den Rohvideos eines Spieltags ein Highlight-Video eines Spielers machen. Der Mensch entscheidet, was hineinkommt. Der Agent sucht vor, baut die Arbeitsdateien und schneidet.

## Projektordner

- Rohvideos liegen im Projektordner. Sie werden nie verändert, verschoben oder gelöscht.
- Die `AGENTS.md` des Projekts nennt Spieler (Nummer, Trikotfarbe), Datum und Besonderheiten der Aufnahme.
- Ausgaben: `proxies/` (kleine Kopien), `work/` (Kandidaten, Markier-Seite, Kontaktbögen), `highlights/` (Ergebnis).
- Kein Git im Projektordner, die Videos sind zu groß.

## Werkzeuge

Liegen in `basketball-highlight-video/tools/`, nur Python-Stdlib und ffmpeg. Tests: `python -m unittest discover -s tests` im Ordner `tools`.

| Schritt | Befehl | Ergebnis |
|---|---|---|
| 1 Proxies | `python proxy.py <projekt>\proxies <videos>` | 720p, 30 fps, H.264, für Browser und Durchsicht |
| 2 Kandidaten | `python candidates.py <projekt>\work proxies <videos>` | `work/candidates.js` und `work/marker.html` |
| 3 Kontaktbögen | `python contact_sheets.py <projekt>\work\candidates.js <projekt> <projekt>\work\sheets` | ein Bild je Kandidat |
| 4 Markieren | `work/marker.html` im Browser öffnen | `highlights.json` (Download) |
| 5 Schnitt | `python cut.py highlights.json <projekt> <projekt>\highlights\<datum>_highlights_<nr>.mp4` | ein Video, 1080p |

Proxies brauchen pro Stunde Video grob 30 Minuten, deshalb im Hintergrund starten. Kandidaten und Schnitt dauern wenige Minuten.

## Ablauf

1. Videos ansehen: `ffprobe` für Länge, Auflösung, Codec. Ein paar Frames ziehen und prüfen, wie gut der Spieler zu erkennen ist.
2. Proxies und Kandidaten erzeugen.
3. Kandidaten: `candidates.py` sucht laute Stellen (Klatschen, Jubel, Pfiff) über dem gleitenden Median. Das trifft Körbe und gute Aktionen, verpasst aber stille Defense und ganze Spielzüge. Die Kandidaten sind Sprungmarken, keine Auswahl.
4. Kontaktbögen nur ansehen, wenn der Spieler darauf erkennbar ist. Spielt die Szene auf der weiten Hallenseite, ist eine Rückennummer meist nicht lesbar. Dann das Feld `spieler` auf `?` lassen, nicht raten. Sonst `ja`, `nein` oder `unklar` und eine kurze `note` („Korb“, „Steal“).
5. Markier-Seite an den Menschen geben. Er sieht durch, übernimmt Kandidaten, markiert eigene Szenen und wählt je Clip den Fokus.
6. Gate: geschnitten wird erst mit der `highlights.json` des Menschen.
7. Schnitt, dann mit `ffprobe` Dauer und Format prüfen und zwei Clips stichprobenartig ansehen.

## Markier-Seite

- Tasten: Leertaste Play, Pfeile ±2 s, `J`/`L` ±10 s, `I` Start, `O` Ende (legt den Clip an), `1`/`2`/`3` Tempo 1x/2x/4x, `N` nächster Kandidat, Enter übernimmt ihn, `F` wechselt den Fokus.
- Fokus `ganz` skaliert das ganze Bild. `links`, `mitte`, `rechts` schneiden 1920x1080 aus dem Original, unten bündig, ohne Hochskalieren.
- Je Clip: rotes X löscht ihn, „Ton an/aus“ schaltet seinen Ton im fertigen Video ab (z. B. wenn jemand schimpft). Ein stummer Clip bekommt eine stille Tonspur, damit concat alle Clips gleich kopieren kann.
- Der Stand liegt im `localStorage` des Browsers. Sicherung ist die exportierte `highlights.json`, sie lässt sich wieder laden.

## Stolperfallen

- HEVC in 2.7K spielt nicht jeder Browser ab, deshalb Proxies.
- Die Seite lädt `candidates.js` als Skript, weil `fetch` unter `file://` nicht geht.
- Ein lokaler Testserver ohne Range-Requests (`python -m http.server`) kann im Video nicht springen. Direkt per `file://` öffnen.
- `drawtext` in ffmpeg braucht fontconfig, das fehlt den Windows-Builds. Kontaktbögen haben deshalb keine Zeitangabe im Bild, die Frames sind gleichmäßig über das Fenster verteilt.
- Dateien aus PowerShell oder Notepad haben oft ein BOM. Die Werkzeuge lesen mit `utf-8-sig`.
- GPU: Decode über `d3d11va`, Encode über `h264_amf`, sonst `libx264`. `available_encoder()` prüft, ob AMF wirklich läuft.

## Datenschutz

- Auf den Videos sind Kinder. Nichts davon kommt in ein Repo, auch keine Frames, Namen oder Vereine.
- Hochladen, Teilen oder Veröffentlichen nur mit ausdrücklichem Go.
