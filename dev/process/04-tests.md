# 4 Tests zuerst (Gate 3)

Ziel: die Story als rote Tests, vom Menschen geprüft.

## Quelle

`guidelines/agent-skills/playbook/04-tests-zuerst.md`

## Kurzregel

- Je betroffenem Layer relevante Fehler-, Sicherheits- und Lastfälle vorab festlegen. Für Betriebsprüfungen Prüfschritte und Sollwerte dokumentieren.
- Je Kriterium mindestens ein Test, dazu Grenzfälle. Ein Test prüft ein Verhalten.
- Verhalten prüfen, keine Regex auf Quelltext, wo eine testbare Funktion möglich ist.
- Tests ausführen und zeigen, dass sie aus dem richtigen Grund scheitern.
- Berührt die Story einen Punkt aus `dev/topics/release-check.md`, bekommt er einen Test.
- UI: Playwright vor der Umsetzung, Selektoren über Rolle, Label oder `data-testid`, keine festen Wartezeiten.
- Rote Tests committen, dann auf das Review warten.

## Eigene Abweichungen

- Der Mensch reviewt allein, kein Team.
- Playwright gilt für Angular und Astro. Hat ein Projekt noch keins, das Einrichten vorschlagen und auf Go warten.
- Signaturen ohne Logik sind erlaubt, damit typisierte Tests kompilieren.
- Hat ein Projekt kein Test-Setup, zuerst eins einrichten, nach dem Standard des Frameworks.
- Vorhandenes Test-Framework behalten. Neu: Vitest im Frontend, xUnit in C#.
- Ändert die Story bestehendes Verhalten, gehören die angepassten alten Tests in diesen Schritt. Jeden einzeln nennen, der Mensch gibt ihn frei.
- Umbau ohne neues Verhalten: bestehende Tests nicht ändern, vorher und nachher grün. Fehlen welche, zuerst Tests schreiben, die das heutige Verhalten festhalten.
- Die Sperre endet mit dem Merge oder wenn der Mensch einen Test freigibt.

## Hilfen

Falls vorhanden: `superpowers:test-driven-development`, `playwright-cli`.

## Weiter, wenn

- [ ] jedes Kriterium abgedeckt ist
- [ ] die Tests committed sind und scheitern
- [ ] der Mensch die Tests freigegeben hat

Ab hier sind diese Tests gesperrt. Der Agent setzt die Sperre nach der Freigabe mit `tools/test-lock.js`:

```
node $HOME/.playbook/tools/test-lock.js lock <story> <dateien>
```

Einmal je Projekt, nach Go: `test-lock.js install` richtet die Prüfung vor jedem Commit ein.
