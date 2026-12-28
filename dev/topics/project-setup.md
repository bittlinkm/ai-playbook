# Projekt-Setup

## AGENTS.md

- Jedes Projekt braucht eine `AGENTS.md` im Root für Projektwissen: Stack, Befehle, Konventionen, Stolperfallen, Entscheidungen.
- Fehlt sie: Vorschlag zeigen, nach Go committen.
- Neues Projektwissen dort festhalten, nicht im Playbook und nicht in globalen Dateien.
- Die `AGENTS.md` nennt direkt unter der Überschrift den Bereich des Playbooks, mehrere mit Komma: `Bereich: dev` oder `Bereich: dev, marketing`. Codex liest danach `~/.playbook/<bereich>/AGENTS.md`.
- Daneben eine `CLAUDE.md` nur mit Imports, eine Zeile je Bereich, kein eigener Inhalt:

  ```
  @AGENTS.md
  @~/.playbook/dev/AGENTS.md
  ```

  Damit lädt Claude Code die `AGENTS.md` und nur die Regeln der genannten Bereiche (`@AGENTS.md`, `@~/.playbook/<bereich>/AGENTS.md`). Ändert sich der Bereich, beide Dateien anpassen. Im Projekt keine `CLAUDE.local.md`.

## Projekt mit altem Aufbau

Beim ersten Arbeiten im Projekt ansprechen: `CLAUDE.md` mit eigenem Inhalt, keine `CLAUDE.md` oder keine Zeile `Bereich:`. Umbau auf eigenem Branch `chore/agents-md` mit PR: Inhalt nach `AGENTS.md`, `CLAUDE.md` wie oben.

## Neues Repo

- Immer `main` und `dev` anlegen, `dev` als Default-Branch.
- Test-Setup vor dem ersten Code, siehe `dev/process/04-tests.md`.
- Bei privaten Projekten das Board mit anlegen, siehe unten.

## Board

- Jedes private Programmierprojekt hat ein eigenes GitHub Project als Kanban-Board: auf User-Ebene, privat, benannt wie das Projekt, mit dem Repo verknüpft. Firmenprojekte nutzen weiter das Firmen-Board.
- Vorbild ist das Board von Service Hero:
  - Status: Backlog, Als Nächstes, In Arbeit, Review, Fertig
  - Felder: Priorität (Hoch, Mittel, Niedrig), Schätzung (Tage), Ist (Tage), Iteration
  - Views: Tabelle und eine Board-View „Kanban“, gruppiert nach Status
- Anlegen nach Go. Board, Status und Felder per `gh`, die Board-View legt der Mensch im Browser an. Automatik einschalten: siehe `dev/topics/documentation.md`.
- Stories und Bugs kommen als Issues auf das Board, siehe `dev/process/01-refinement.md`.
- Privates Projekt ohne Board: beim ersten Arbeiten im Projekt ansprechen.
