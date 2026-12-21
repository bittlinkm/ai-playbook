# 1 Story klären (Gate 1)

Ziel: eine kleine, eindeutige Story, gegen die man testen kann.

## Quelle

`guidelines/agent-skills/playbook/01-backlog-refinement.md`

## Kurzregel

- Anhand der 13 Layer in `dev/topics/release-check.md` die betroffenen Layer benennen. Nur relevante Anforderungen in die Akzeptanzkriterien aufnehmen.
- Große Wünsche in Stories teilen, die in ein bis zwei Tagen machbar sind.
- Jedes Akzeptanzkriterium als Given/When/Then, dazu Fehler- und Grenzfälle.
- Festhalten: was nicht dazugehört, ob UI betroffen ist, ob es um Sicherheit geht.
- Offene fachliche Fragen sammeln und stellen, nie selbst beantworten.

## Eigene Abweichungen

- Story als GitHub Issue statt im Firmen-Board, nach der Vorlage „Story“, falls das Projekt eine hat, und auf dem Board des Projekts.
- Klassische User Story, für Endkunden verständlich: „Als … möchte ich …, damit …“. Akzeptanzkriterien als Checkliste, je Kriterium ein klarer, prüfbarer Satz. Given/When/Then nur, wo es hilft.
- Priorität und Schätzung kommen vom Menschen.
- Annahmen statt Antworten sind erlaubt, wenn der Mensch sie ausdrücklich bestätigt. Sie stehen in der Story.
- Kleine Änderung: ein Satz Ziel und mindestens ein Kriterium reichen.

## Hilfen

Falls vorhanden: `grilling` für fehlende Kriterien, `dor-dod-check` (DoR-Teil, `skills/dor-dod-check/SKILL.md`) zur Prüfung.

## Weiter, wenn

- [ ] jedes Kriterium testbar ist
- [ ] Grenz- und Fehlerfälle genannt sind
- [ ] keine Frage offen ist
- [ ] der Mensch die Story freigegeben hat
