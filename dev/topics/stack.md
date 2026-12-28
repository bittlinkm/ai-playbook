# Stack

- Frontend: Angular oder Astro.
- Backend: nur wenn nötig, dann C#.
- Skripte und Tooling: JavaScript mit Node, möglichst ohne Abhängigkeiten.
- Python: nur, wenn eine nötige Bibliothek in Node fehlt oder das Projekt es schon nutzt.
- Rust: vorerst nicht, auch nicht als Ersatz für Python oder C#. Ausnahmen nur nach Absprache.
- Bestehendes Projekt: dessen Stack und Konventionen gehen vor.
- Doku zu Bibliotheken und Werkzeugen aktuell nachschlagen, nicht aus dem Gedächtnis.
- Node-Version wechseln (`nvm use`) macht der Mensch: Unter Windows braucht es Adminrechte, und scheitert es, fehlt `node` ganz und alle Hooks fallen aus. Der Agent nennt nur den Befehl.

## Skills je Stack

Falls vorhanden, vor dem ersten Code laden:

| Projekt | Skill |
|---|---|
| Jedes JS/TS-Webprojekt | `web-tech-conventions` (`skills/web-tech-conventions/SKILL.md`), zusammen mit dem Skill darunter |
| Astro mit `src/features/` und `src/content/` | `astro-webapp-conventions` (`skills/astro-webapp-conventions/SKILL.md`) |
| Nur das Angular-Template-Projekt mit Supabase und Feature-Slices | `angular-webapp-conventions` (`skills/angular-webapp-conventions/SKILL.md`) |
| ASP.NET Core Web API | `dotnet-webapi` |

Ohne Skill: Muster aus den Nachbardateien übernehmen.

## Neue Skills

Jeder sichtbare Skill kostet in jeder Session Kontext.

- Neuer Skill, der nicht vom Playbook genannt wird: in `~/.claude/settings.json` unter `skillOverrides` auf `"user-invocable-only"` setzen. Er läuft dann nur per `/name`.
- Vom Playbook genannte Skills bleiben sichtbar, sonst findet der Agent sie nicht.
- Jeden neuen oder entfernten Skill in `~/.claude/SKILLS.md` nachtragen.
