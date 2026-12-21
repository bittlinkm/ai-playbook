# Datenbank und Storage

Lesen bei Änderungen an Datenmodell, Dateien, Migrationen oder Sicherung.

## Speicherung

- Je Datenart festhalten, wo sie liegt, wer lesen und schreiben darf und wie lange sie benötigt wird. Zugriffe auch direkt auf Tabellen und Dateien prüfen.
- Bei Uploads Inhalt und Größe prüfen. Private Dateien nur nach Rechteprüfung freigeben. Änderungen an Datei und Datensatz müssen auch bei Abbruch konsistent bleiben.

## Migrationen

- Schemaänderungen versionieren. Auf einem repräsentativen Testbestand vor und nach der Migration Anzahl, Beziehungen und fachliche Werte vergleichen.
- Reihenfolge von App und Migration festlegen. Rückweg mit der vorigen App-Version testen. Bei irreversiblen Änderungen Sicherung und Wiederherstellung vorab prüfen. Löschen nur mit ausdrücklichem Go.

## Backup und Restore

- Mit dem Verantwortlichen maximalen Datenverlust in Zeit (RPO) und maximale Wiederherstellungszeit (RTO) festlegen.
- Für Datenbank und Dateien Umfang, Sicherungsintervall, Aufbewahrung, Zugriffsschutz und Zuständigkeit festhalten. Prüfen, welche Daten der Anbieter tatsächlich sichert.
- Vor dem ersten Livegang, nach Änderungen am Sicherungsverfahren und danach im vereinbarten Turnus isoliert wiederherstellen. Keine produktiven Daten überschreiben.
- Letzten wiederhergestellten Datenstand und Zeit bis zur nutzbaren Anwendung messen. Datensätze, Dateien und Rechte stichprobenartig prüfen. Datum, Ergebnis und Abweichungen von RPO und RTO protokollieren.
