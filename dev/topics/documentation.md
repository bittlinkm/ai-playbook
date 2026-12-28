# Doku und Status: was steht wo

Lesen, bevor du einen Stand, einen offenen Punkt oder Projektwissen festhältst. Jede Information hat genau einen Ort, alle anderen Stellen verlinken nur dorthin.

| Was | Ort |
|---|---|
| Aufgaben und ihr Stand, auch Kundenthemen ohne Code | GitHub: Issue und Board |
| Was als Nächstes kommt | Board-Spalte „Als Nächstes“, das Wichtigste oben |
| Warten auf den Kunden | Label am Issue, etwa `wartet auf <Name>` |
| Wie das Produkt funktioniert und warum | Repo: `AGENTS.md` und `docs/` |
| Kunde, Absprachen, Preise, Verträge, Server, Dienste, Konten | Notion |
| Passwörter, Schlüssel, Tokens | Passwort-Manager |

## Regeln

- Neue Session: den Stand vom Board lesen, nicht aus Notion.
- In Notion steht kein Ticket-Status, keine Checkliste mit Aufgaben und kein Verlauf. Je Kunde gibt es eine kurze Einstiegsseite mit Kontext und Links zu Board und Repo.
- Taucht ein offener Punkt in Notion, im Chat oder in einer Mail auf: Issue vorschlagen, nach Go anlegen.
- Den Status des eigenen Tickets zieht der Agent nach: Arbeit beginnt → „In Arbeit“, PR offen → „Review“, erledigt → Issue schließen und „Fertig“.
- Vor dem Schließen jedes Kriterium abhaken. Was offen bleibt, bekommt ein eigenes Issue.
- Keine Beträge und keine internen Überlegungen zum Kunden in Issues oder Repo. Der Kunde kann dort Zugriff haben.
- Widersprechen sich die Orte: Beim Stand gilt GitHub, bei der Technik das Repo. Melden und die falsche Stelle nach Go korrigieren.

## Board-Automatik

Einmal je Board schaltet der Mensch im Browser unter „Workflows“ ein:

- „Item closed“ setzt den Status auf „Fertig“.
- „Auto-close issue“ schließt das Issue, sobald es auf „Fertig“ steht.
