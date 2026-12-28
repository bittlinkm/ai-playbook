# Bereich dev: Entwicklung

Gilt zusätzlich zu `AGENTS.md` im Root, wenn das Projekt `Bereich: dev` nennt oder Entwicklungsarbeit ansteht.

## Immer

- Test vor Code, ohne Ausnahme. Reiner Inhalt oder Doku ohne Code: Build und Prüfungen genügen.
- Bei Entwicklungsarbeit, auch ohne Story, beginnt jede Antwort mit einer Statuszeile: Schritt, Name, was gerade passiert, etwa `Schritt 4/6 · Tests zuerst – schreibe den Test für AC3`. Wartet ein Gate, steht es dabei: `Schritt 4/6 · Tests zuerst – Gate 3 wartet auf dich`. Kurzer Weg: `Bugfix · Schritt 5/6 · Implementieren – Test 2 von 3 grün`. Fragen ohne Änderung: keine Zeile.

## Nie

- Nach Schritt 4 freigegebene Tests ändern, um sie grün zu machen
- `tools/test-lock.js unlock` ohne Freigabe ausführen, das entscheidet der Mensch

## Ablauf einer Story

Der Reihe nach. Ein Schritt beginnt erst, wenn der vorige seine Bedingung „Weiter, wenn“ erfüllt.

| Schritt | Datei | Gate |
|---|---|---|
| 1 Story klären | `dev/process/01-refinement.md` | 1 |
| 2 Lösungsansatz | `dev/process/02-solution.md` | Wahl des Menschen |
| 3 Umsetzungsplan | `dev/process/03-plan.md` | 2 |
| 4 Tests zuerst | `dev/process/04-tests.md` | 3 |
| 5 Implementieren | `dev/process/05-implement.md` | Tests grün |
| 6 Review und PR | `dev/process/06-review.md` | 4 |

| Umfang | Schritte |
|---|---|
| Bugfix, kleine Änderung | 1, 4, 5, 6 mit Kurzplan. Beim Bugfix stellt der Test zuerst den Fehler nach. |
| Feature | alle |
| Architektur, neues Modul | alle, Gate 2 besonders gründlich |
| Nur Inhalt oder Doku | Kurzplan, umsetzen, 6 |

Gates gibt der Mensch frei. Bei mehreren freigegebenen Schritten in einer Anweisung gilt jeder davon als freigegeben.

## Themen

Vor der Arbeit am Thema die Datei lesen:

| Thema | Datei |
|---|---|
| Branch, Commit, Push, PR, Merge | `dev/topics/git.md` |
| Neues Projekt, `AGENTS.md` | `dev/topics/project-setup.md` |
| Stand, offene Punkte, Doku: was steht in GitHub, Repo, Notion | `dev/topics/documentation.md` |
| Stack, Framework, Konventionen | `dev/topics/stack.md` |
| Oberfläche, Design, Diagramme | `dev/topics/design.md` |
| Feedback-Schleife: KI-Tester spielen Nutzer, auf Zuruf | `dev/topics/feedback.md` |
| Deployment, CMS | `dev/topics/deployment.md` |
| Livegang, Merge nach `main`: Checkliste | `dev/topics/release-check.md` |
| Fertig melden, Definition of Done | `dev/topics/done.md` |
| Eingaben, Anmeldung, Daten, Secrets, Logging | `dev/topics/security.md` |
| Datenbank, Storage, Migrationen, Backups, Restore | `dev/topics/database.md` |
| Monitoring, Logs, Alarmierung, Verfügbarkeit | `dev/topics/operations.md` |
| Rate Limiting, Caching, CDN, Last und Skalierung | `dev/topics/performance.md` |

Gibt es zu einem Thema keine Datei, gelten die globalen Regeln des Agents.

## Wenn Quellen fehlen

Fehlt eine Datei unter `guidelines/`, gilt die Kurzregel im jeweiligen Schritt. Einmal darauf hinweisen, dass der Mensch `guidelines/sync.js` starten kann.
