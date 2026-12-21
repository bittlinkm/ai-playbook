# Betrieb und Verfügbarkeit

Lesen bei Änderungen an Fehlerbehandlung, Logs, Monitoring oder Verfügbarkeit.

- Für kritische Abläufe Verfügbarkeitsziel, Messzeitraum und Zuständige festlegen. Erreichbarkeit und Erfolg des Ablaufs überwachen. Ein Health Check darf keine internen Details preisgeben.
- Fehler strukturiert mit Zeitpunkt, Umgebung, Version, Fehlerart und Correlation ID erfassen. Dieselbe ID über beteiligte Dienste weitergeben. Keine Secrets, Tokens oder ungefilterten Nutzdaten protokollieren.
- Fehlerberichte nach Ursache gruppieren. Zugriff und Aufbewahrung auf das Nötige begrenzen.
- Für Ausfälle, erhöhte Fehlerraten und fehlgeschlagene Sicherungen Schwelle, Zeitfenster, Alarmempfänger und erste Maßnahmen festlegen. Mit einem Testfehler prüfen, ob der Alarm ankommt und der Logeintrag auffindbar ist.
- Bei Ausfall betroffene Funktionen, Rückweg und Prüfung nach Wiederanlauf dokumentieren. Für Datenverlust gilt `dev/topics/database.md`.
