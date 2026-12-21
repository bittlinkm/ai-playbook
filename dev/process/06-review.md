# 6 Review und PR (Gate 4)

Ziel: geprüfte Änderung, die ein Mensch freigibt.

## Quelle

- `guidelines/agent-skills/playbook/06-review-pr.md`
- `guidelines/agent-skills/playbook/definition-of-done.md`
- Sicherheit, nur die passende Seite: `guidelines/shared-wiki/Secure-Code-Guideline`

## Kurzregel

- Im PR betroffene Layer mit Beleg oder offenem Punkt ausweisen. Vor dem Livegang alle 13 Layer nach `dev/topics/release-check.md` einordnen.
- Gegen Kriterien, Plan und Sicherheitsvorgaben prüfen. Befunde mit Datei und Zeile, nach Schwere.
- Befunde beheben, ohne gesperrte Tests zu ändern.
- Eine Story je PR. In die Beschreibung: Story, Ansatz, Zuordnung von Kriterium zu Test, Offenes.

## Eigene Abweichungen

- PR auf GitHub nach `dev`, hat das Projekt keinen `dev`-Branch, nach `main`. Titel nach Conventional Commits.
- Fehlt ein Pipeline-Gate im Projekt, gilt es als nicht prüfbar, nie als bestanden.
- Das Go des Menschen ersetzt das Team-Approval. Der Agent zählt nie als Reviewer.

## Hilfen

Falls vorhanden: `code-review`, `dor-dod-check` (DoD-Teil, `skills/dor-dod-check/SKILL.md`), Plannotator bei größeren Diffs.

## Weiter, wenn

- [ ] alle vorhandenen Prüfungen grün sind
- [ ] Befunde behoben oder begründet sind
- [ ] der Mensch den Merge freigegeben hat
