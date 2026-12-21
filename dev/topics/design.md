# Design und Oberfläche

- Vor der Umsetzung die Vorstellungen des Menschen klären, nicht raten. Falls vorhanden: `superpowers:brainstorming`.
- Eigenständiges Design, keine austauschbare KI-Optik. Falls vorhanden: `impeccable`.
- UI-Components bei Bedarf über 21st.dev (https://21st.dev/) laden oder als Anregung nutzen, statt alles selbst zu bauen.
- Auf Performance achten, Core Web Vitals im Blick behalten.
- Sichtbare Änderungen brauchen Playwright-Tests, siehe `dev/process/04-tests.md`.

## Rollen der Design-Skills

Jeder Skill hat eine feste Rolle, sonst mischen sich ihre Regeln. Wer erstellt, prüft nicht selbst.

| Schritt | Wer | Ergebnis |
|---|---|---|
| 1 Richtung | `superpowers:brainstorming` mit dem Menschen | Stimmung, Beispiele, No-Gos |
| 2 Design-System | `ui-ux-pro-max` (`--design-system`) | Ohne Vorlage: Stil, Palette, Schriftpaar, Abstände als Tokens. Mit Vorlage: Review und 1–2 Alternativen |
| 3 Bauen | Agent im normalen Ablauf | Seite |
| 4 Prüfen, mechanisch | `impeccable detect` | keine Slop-Funde |
| 5 Prüfen, Blick | `impeccable-finish-reviewer` als eigener Agent mit Screenshots (hell, dunkel, mobil) | wenige konkrete Korrekturen |
| 6 Korrigieren | Agent, höchstens 2 Runden | |

- Gibt es eine Vorlage (Entwurf, Design aus Claude Design), prüft `ui-ux-pro-max` sie und schlägt 1–2 Alternativen vor: Palette, Schriftpaar, Abstände, Hero, als Screenshots. Die Alternativen bauen auf der Marke der Vorlage auf, nicht auf einem fremden Stil. Der Mensch wählt. Wählt er nichts, gilt die Vorlage. Die gewählte Variante durchläuft danach die Schritte 4 und 5.
- Schriften selbst hosten, keine Google Fonts, auch wenn ein Skill sie vorschlägt.
- Die Abnahme macht der Mensch.

## Diagramme und Recherche

- Diagramme immer mit `excalidraw-diagram`, falls vorhanden.
- NotebookLM für Recherche und Fragen zu Doku mit Quellenangaben, nicht für Code.
