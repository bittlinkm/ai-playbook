# Performance und Last

Lesen bei öffentlichen Endpunkten, teuren Anfragen, Caches oder Änderungen am Lastverhalten.

## Rate Limiting

- Für APIs, Formulare, Anmeldung und kostenpflichtige KI-Aufrufe je nach Risiko Grenzen pro Konto, Quelle und Zeitfenster festlegen. Bei kostenpflichtigen Aufrufen zusätzlich ein Gesamtbudget berücksichtigen.
- Serverseitig vor teurer Arbeit begrenzen, auch über mehrere Instanzen hinweg. Bei HTTP-Drosselung 429 und eine sinnvolle Wartezeit zurückgeben. Grenzwert, Überschreitung und Erholung testen.

## Caching und CDN

- Pro Inhalt festlegen, wer ihn wie lange zwischenspeichern darf. Cache-Control am Ursprung und am CDN prüfen. Private Antworten aus gemeinsamen Caches ausschließen.
- Bei Response- und Query-Caches Mandant, Berechtigung und relevante Parameter im Schlüssel berücksichtigen. Nach Änderungen Invalidierung oder vereinbarte maximale Verzögerung prüfen.
- Versionierte statische Dateien dürfen lange im CDN bleiben. Nach dem Release prüfen, dass die Seite die neue Version lädt.

## Lasttest und Skalierung

- Erwartete Spitzenlast, zulässige Antwortzeiten und Fehlerquote vorab festlegen. Nur in eigener isolierter Testumgebung mit Testdaten und vereinbarten Abbruchgrenzen messen.
- Engpässe bei CPU, Speicher, Datenbankverbindungen und externen Diensten prüfen. Anhand der Messung entscheiden, ob größere oder zusätzliche Instanzen nötig sind.
- Bei mehreren Instanzen Lastverteilung, Ausfall einer Instanz und konsistenten Session-Zustand prüfen.
