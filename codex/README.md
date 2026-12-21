# Codex-Anschluss

Codex liest `~/.codex/AGENTS.md` bei jedem Start. Die Vorlage liegt hier in `AGENTS.md`, einmal je Rechner und nach jeder Änderung kopieren:

```powershell
Copy-Item $HOME\.playbook\codex\AGENTS.md $HOME\.codex\AGENTS.md
```

Codex liest `guidelines/` nicht: Die Freigabe der Firma gilt für Claude, Codex würde die Texte an OpenAI senden.

## Skills

Codex sucht Skills in `~/.agents/skills`. Dort legt auch der Skill-Installer seine Ordner ab, deshalb heißen die Verknüpfungen `ext-<name>`, wie bei Claude Code.

Windows, als Junction:

```powershell
Get-ChildItem $HOME\.playbook\skills -Directory | ForEach-Object { $l = "$HOME\.agents\skills\ext-$($_.Name)"; if (-not (Test-Path $l)) { New-Item -ItemType Junction -Path $l -Target $_.FullName } }
```

Linux:

```bash
mkdir -p "$HOME/.agents/skills"; for d in "$HOME"/.playbook/skills/*/; do n=$(basename "$d"); [ -e "$HOME/.agents/skills/ext-$n" ] || ln -s "${d%/}" "$HOME/.agents/skills/ext-$n"; done
```

## Hooks

`hooks.json` startet zwei Wächter aus `claude/hooks` mit `--codex`. Ihre Einträge gehören in `~/.codex/hooks.json`, neben vorhandene Hooks anderer Werkzeuge, nicht an deren Stelle.

| Hook | Wirkung in Codex |
|---|---|
| `command-guard.js` | Force-Push, Push auf `main` oder `dev`, Branch löschen auf dem Server, PR-Merge, Deployment, Aufheben der Testsperre, `git add` von Dateien mit Secrets und das Löschen von Ordnern, Git-Arbeit und Docker-Daten werden abgelehnt (deny). Codex kennt keine Nachfrage, der Mensch führt diese Befehle selbst aus. |
| `secret-guard.js` | blockiert das Lesen von Secrets in Befehlen und jedes `apply_patch` auf solche Dateien |

`onFailure: block`: Fehlt Node oder scheitert ein Wächter, lässt Codex den Aufruf nicht durch. Unter Windows führt Codex Befehle in PowerShell aus, meldet sie aber als `Bash`. Mit `--codex` lesen die Wächter sie unter Windows deshalb als PowerShell.

## Grenzen

- Die Testsperre greift in Codex erst beim Commit, und nur mit dem `pre-commit` aus `tools/test-lock.js install`.
- Wie bei Claude Code: Schutz gegen Versehen, nicht gegen Absicht.
