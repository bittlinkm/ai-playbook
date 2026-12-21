# Claude-Anschluss

Hooks, die Regeln aus dem Playbook in Claude Code durchsetzen. `~/.claude/settings.json` startet sie über `~/.claude/hooks/playbook-hook.js`. Fehlt das Playbook, laufen sie nicht.

| Hook | Wann | Wirkung |
|---|---|---|
| `command-guard.js` | vor Bash und PowerShell | fragt vor Force-Push, Push auf `main` oder `dev`, Löschen von Branches auf dem Server, PR-Merge, Deployment, Aufheben der Testsperre, vor `git add` von Dateien mit Secrets und vor dem Löschen (siehe unten) |
| `secret-guard.js` | vor Lesen, Schreiben, Suchen und Shell | blockiert das Lesen von `.env`, `.dev.vars`, Schlüsseln und Zertifikaten, fragt vor dem Schreiben. Beispieldateien bleiben frei. |
| `format-hook.js` | nach Edit und Write | formatiert die Datei mit dem installierten Prettier des Projekts, nur wenn dessen Script `format:check` Prettier nutzt |

`command-guard.js` fragt beim Löschen von Ordnern, beim Löschen mit Platzhalter, wenn Git Arbeit verwirft (`reset --hard`, `clean -f`, `checkout -- …`, `restore`, `branch -D`, `stash drop` und `clear`) und bei Docker-Daten (`system prune`, `volume rm` und `prune`, `compose down -v`). Ohne Rückfrage bleiben einzelne Dateien, alles innerhalb des Temp-Ordners und Ordner, die sich neu erzeugen lassen: `node_modules`, `dist`, `build`, `.astro`, `.angular`, `coverage`, im Projekt auch `bin` und `obj`. Steht der Ordner in einer Variable, fragt der Hook nach, außer bei `$TMPDIR`, `$TEMP`, `$TMP` und `$env:TEMP`, solange der Befehl sie nicht neu setzt. Nach einem `cd` nimmt er an, dass der Wechsel geklappt hat. `find -delete`, `xargs rm`, Schleifen mit `ForEach-Object` und Befehle über `ssh` erkennt er nicht.

Bei `git add` sieht `command-guard.js` nach, welche Dateien dazukämen, auch bei `git add .` und `-A`. Er fragt nach, wenn eine `.env`, ein Schlüssel oder ein Zertifikat dabei ist. Von Git ignorierte Dateien zählen nur mit `-f`. Eine Datei, die erst derselbe Befehl anlegt, erkennt er nur, wenn sie bei `git add` beim Namen genannt wird.

Die Hooks fangen Versehen ab und sind kein Schutz gegen Absicht: Befehle in Skriptdateien, Aliase und Variablen erkennen sie nicht. Eine Suche über einen ganzen Ordner ohne Dateifilter und MCP-Werkzeuge prüft `secret-guard.js` nicht. Einen relativen Pfad wie `app\.env` hält er in Bash bei `grep`, `rg`, `sed`, `awk` und `jq` für ein Suchmuster. `format-hook.js` lädt die Prettier-Konfiguration des Projekts, und die kann Code enthalten.

Zwei Hooks bleiben in `~/.claude/hooks`, weil sie auch ohne Playbook wirken müssen: `playbook-status.js` meldet ein fehlendes Playbook, `test-lock-hook.js` schützt gesperrte Tests.

```powershell
node --test (Get-ChildItem $HOME\.playbook\claude\hooks\*.test.js).FullName
```

## Skills

Claude Code sucht Skills nur in `~/.claude/skills`. Jeder Ordner aus `~/.playbook/skills` wird dort als `ext-<name>` verknüpft, einmal je Rechner und nach jedem neuen Skill. Vorhandene Verknüpfungen bleiben unberührt. Claude Code zeigt sie auch unter diesem Namen: `dor-dod-check` heißt dort `ext-dor-dod-check`.

Windows, als Junction:

```powershell
Get-ChildItem $HOME\.playbook\skills -Directory | ForEach-Object { $l = "$HOME\.claude\skills\ext-$($_.Name)"; if (-not (Test-Path $l)) { New-Item -ItemType Junction -Path $l -Target $_.FullName } }
```

Linux:

```bash
for d in "$HOME"/.playbook/skills/*/; do n=$(basename "$d"); [ -e "$HOME/.claude/skills/ext-$n" ] || ln -s "${d%/}" "$HOME/.claude/skills/ext-$n"; done
```

Einen Skill nie unter dem eigenen Namen verknüpfen: Alte Branches von `~/.claude` enthalten Ordner mit diesen Namen. Ein Branchwechsel schreibt und löscht dann durch die Verknüpfung im Playbook. `skills/ext-*` ist in `~/.claude` ignoriert.

## Agents

Agents, die Werkzeuge von Claude Code brauchen, liegen in `~/.playbook/claude/agents`. Der ganze Ordner wird einmal je Rechner als `~/.claude/agents/ext-playbook` verknüpft, neue Agents sind dann ohne weiteren Schritt da. Die Namen bleiben gleich. `agents/ext-*` ist in `~/.claude` ignoriert.

Windows, als Junction:

```powershell
New-Item -ItemType Directory -Force $HOME\.claude\agents | Out-Null; if (-not (Test-Path $HOME\.claude\agents\ext-playbook)) { New-Item -ItemType Junction -Path $HOME\.claude\agents\ext-playbook -Target $HOME\.playbook\claude\agents }
```

Linux:

```bash
mkdir -p "$HOME/.claude/agents"; [ -e "$HOME/.claude/agents/ext-playbook" ] || ln -s "$HOME/.playbook/claude/agents" "$HOME/.claude/agents/ext-playbook"
```
