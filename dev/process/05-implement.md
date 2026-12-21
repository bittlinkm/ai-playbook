# 5 Implementieren

Ziel: alle Tests grün, ohne sie zu ändern.

## Quelle

`guidelines/agent-skills/playbook/05-implementierung.md`

## Kurzregel

- Für jeden betroffenen Layer die passende Themendatei aus `dev/AGENTS.md` beim jeweiligen Arbeitsschritt anwenden.
- Kleine Schritte, nach jedem die Tests laufen lassen.
- Wirkt ein Test falsch: anhalten und fragen.
- Muster des Projekts übernehmen. Keine neue Abhängigkeit ohne Rückfrage.
- Sinnvoll loggen, nie sensible Daten.

## Eigene Abweichungen

- Weitere Unit-Tests sind erlaubt, aber nur in neuen Dateien.
- Eigene Reste aufräumen, fremde nur melden.

## Hilfen

Falls vorhanden: `lean-build` für Features, `surgical-patch` für Fehler, `safe-refactor` für Umbauten.

## Weiter, wenn

- [ ] alle Tests grün sind, Ausgabe gezeigt
- [ ] die gesperrten Tests unverändert sind (`test-lock.js status` meldet keine Abweichung)
- [ ] der Build ohne Fehler und neue Warnungen läuft
