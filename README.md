# Playbook

Agentenneutrale Arbeitsweise, aufgeteilt in Bereiche. Jeder Agent lädt die Regeln im Root, ein Projekt nennt in seiner `AGENTS.md` mit `Bereich:` die Bereiche, deren Regeln dazukommen. Aufbau eines Projekts: [`dev/topics/project-setup.md`](dev/topics/project-setup.md).

| Pfad | Inhalt |
|---|---|
| [`AGENTS.md`](AGENTS.md) | Regeln, die immer gelten, und der Wegweiser zu den Bereichen |
| [`dev/`](dev/AGENTS.md) | Entwicklung: `process/` mit den 6 Schritten und Gates, `topics/` mit Regeln je Thema |
| [`marketing/`](marketing/AGENTS.md) | Marketing, im Aufbau |
| [`social-media/`](social-media/AGENTS.md) | Social Media, im Aufbau |
| [`basketball-highlight-video/`](basketball-highlight-video/AGENTS.md) | Highlight-Video eines Spielers: Proxies, Kandidaten, Markier-Seite, Schnitt (`tools/`) |
| `skills/` | Eigene Skills für die Entwicklung, für Claude Code [verknüpft](claude/README.md#skills) |
| `tests/` | Prüft Verweise, Vollständigkeit und dass nichts aus den Guidelines kopiert ist |
| [`claude/`](claude/README.md) | Hooks und Agents für Claude Code |
| [`codex/`](codex/README.md) | Anweisung und Skills für Codex |
| `tools/test-lock.js` | Sperrt freigegebene Tests bis zum Ende der Story: `lock <story> <dateien>`, `status`, `unlock` |
| [`guidelines/`](guidelines/README.md) | Geladene Guidelines und das Skript zum Aktualisieren |

Guidelines aktualisieren:

```powershell
node $HOME\.playbook\guidelines\sync.js
```

## Testsperre

```powershell
node $HOME\.playbook\tools\test-lock.js status
```

| Befehl | Wirkung |
|---|---|
| `lock <story> <dateien>` | sperrt committete, unveränderte Tests auf dem aktuellen Branch |
| `status` | zeigt die Sperre, Exit 1 bei Abweichung |
| `unlock` | hebt sie auf, entscheidet der Mensch |
| `verify` | prüft, was committet würde |
| `test-lock.js install` | richtet `verify` als `pre-commit` im Projekt ein, ersetzt nie einen vorhandenen Hook |

Die Sperre fängt Versehen ab, sie ist kein Schutz gegen Absicht: Wer Shell-Zugriff hat, kann die Sperrdatei löschen, den Sperrcode ändern oder mit `--no-verify` committen. Claude Code blockiert Edits sofort. Änderungen über die Shell meldet es danach, aber nur für das Repo im aktuellen Ordner der Session. Andere Agents werden erst beim Commit gestoppt, und nur mit installiertem Hook.

Agents lesen, was hier ausgecheckt ist, auch einen Feature-Branch.

Neuer Rechner: klonen, danach weiter mit [`guidelines/README.md`](guidelines/README.md).

```powershell
git clone https://github.com/bittlinkm/playbook.git $HOME\.playbook
```

Nach Änderungen prüfen:

```powershell
node --test $HOME\.playbook\tests\content.test.js
```
