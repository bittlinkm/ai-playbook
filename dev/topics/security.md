# Security

Lesen bei: Benutzereingaben, Anmeldung und Rechten, Datenbank, Dateien, Secrets, Kryptografie, Logging, Abhängigkeiten.

## Nachschlagen

Nur die passende Seite lesen, im Zweifel zuerst danach suchen. Im PR die verwendeten Seiten nennen.

| Thema | Seite unter `guidelines/shared-wiki/Secure-Code-Guideline` |
|---|---|
| Anmeldung, Rechte, Token, Sitzungen, Passwörter, Secrets | `guidelines/shared-wiki/Secure-Code-Guideline/Authentifizierung-und-Autorisierung.md` |
| Eingaben, Validierung, Uploads | `guidelines/shared-wiki/Secure-Code-Guideline/Datenvalidierung-und-%2Dverarbeitung.md` |
| Fehler, Logging | `guidelines/shared-wiki/Secure-Code-Guideline/Fehlerbehandlung-und-Logging.md` |
| Datenbank, Speicherung | `guidelines/shared-wiki/Secure-Code-Guideline/Speicherung-der-Daten.md` |
| Angriffe wie XSS, SQL-Injection, CSRF | `guidelines/shared-wiki/Secure-Code-Guideline/Sicherheitslücken-und-Angriffe.md` |
| Verschlüsselung, Schutzmaßnahmen | `guidelines/shared-wiki/Secure-Code-Guideline/Sicherheitsmechanismen.md` |
| Abhängigkeiten, Updates | `guidelines/shared-wiki/Secure-Code-Guideline/Sicherheitsupdates-und-Wartung.md` |
| Git-Vorgaben | `guidelines/shared-wiki/Secure-Code-Guideline/Versionsverwaltung.md` |
| Review, Testdaten | `guidelines/shared-wiki/Secure-Code-Guideline/Code-review,-Test-und-Testdaten.md` |

Vorgaben zum Ablauf eines Projekts: `guidelines/shared-wiki/SDLC-%2D-Software-Development-Life-Cycle`.

## Kurzregel ohne Quelle

- Eingaben serverseitig prüfen, Ausgaben passend maskieren, Abfragen parametrisieren.
- Rechte auf dem Server prüfen, so wenig Rechte wie möglich.
- Für Sessions und Tokens Ablauf, Erneuerung und Widerruf festlegen. Logout und Rollenwechsel auch mit alten Zugangsdaten prüfen. Entzogene Rechte dürfen nicht weiter gelten.
- Login, Registrierung, Passwort-Reset und öffentliche Endpunkte nach `dev/topics/performance.md` begrenzen. Für Fehlerberichte gilt `dev/topics/operations.md`.
- Secrets nie in Code, Repo oder Log. Keine eigene Kryptografie.

## Hilfen

Zehn typische Angriffe zum Nachstellen: `dev/topics/release-check.md`.

Falls vorhanden: `security-review` für Änderungen, `security-audit-cloudflare` für ganze Projekte.
