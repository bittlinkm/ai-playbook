'use strict';
// Run: node --test claude/hooks/secret-guard.windows.more.test.js
// Edge cases found while teaching the secret guard Windows paths.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function status(tool_name, command) {
  const input = JSON.stringify({ hook_event_name: 'PreToolUse', tool_name, tool_input: { command } });
  return spawnSync(process.execPath, [path.join(__dirname, 'secret-guard.js')], { input, encoding: 'utf8' }).status;
}
function check(title, expected, commands, tool = 'Bash') {
  for (const command of commands) test(`${title}: ${tool} ${command}`, () => assert.equal(status(tool, command), expected));
}

check('still blocks a search with capital options', 2, ['grep -E KEY .env', 'grep -F KEY app/.env', "awk -F '=' '{print $2}' .env", "awk -F= '{print $2}' .env", "sed -E -n '1p' .env", 'grep -f .env notes.md']);
check('blocks other marked paths', 2, [String.raw`grep KEY '\\server\share\.env'`, String.raw`grep KEY "$USERPROFILE\.env"`, String.raw`grep KEY < "app\.env"`]);
check('keeps blocking relative paths in PowerShell', 2, [String.raw`Select-String KEY app\.env`, String.raw`Select-String -Pattern KEY -Path app\.env`, String.raw`sls KEY .\app\.env`], 'PowerShell');
check('allows patterns with a slash behind the backslash', 0, [String.raw`sed -e "s/process\.env/x/" -e "s/a/b/" src/app.ts`, String.raw`rg "(process|meta)\.env" -g "*.ts"`]);

check('blocks a search whose pattern is written into an option', 2, ['grep -E -eKEY .env', 'grep -eKEY .env', 'grep -rneKEY .env', 'grep --regexp=KEY .env', 'rg -FeKEY .env', 'sed -E --expression=p .env', 'sed -ne p .env', 'sed -nep .env', 'awk -fprint.awk .env', 'gawk --file=print.awk .env', 'jq --from-file keys.jq .credentials.json', 'jq -rf keys.jq .credentials.json']);
check('allows a pattern after options that take none', 0, ['grep -rnE "server.key" notes.md', 'grep -lF "server.key" notes.md', 'grep --extended-regexp "server.key" notes.md', 'rg --files-with-matches "server.key" docs', 'grep --include="*.ts" -rn "server.key" src', 'grep -c "server.key" notes.md']);
check('allows a PowerShell pattern after a switch', 0, ['Select-String -SimpleMatch "server.key" notes.md', 'Select-String -CaseSensitive "server.key" notes.md'], 'PowerShell');

check('blocks a PowerShell search that names the file first', 2, ['Select-String -Path .env KEY', 'Select-String -Path .env -Pattern KEY', String.raw`sls -LiteralPath C:\x\.env KEY`], 'PowerShell');
check('allows a PowerShell search for a name that looks secret', 0, ['Select-String "server.key" -Path notes.md', 'Select-String -Path notes.md "server.key"'], 'PowerShell');

check('blocks a secret file in a PowerShell list', 2, ['Select-String -Path notes.md, .env KEY', 'Select-String -Path .env, notes.md KEY', 'Select-String -Path notes.md,.env KEY', 'Select-String -Path a.md , .env KEY', 'Select-String KEY a.md, .env', 'Get-Content .env, notes.md', 'gc notes.md,.env'], 'PowerShell');
check('allows a PowerShell list of other files', 0, ['Select-String -Path a.md, b.md "server.key"', 'Select-String -Path a.md,b.md "server.key"', 'Get-Content a.md, .env.example'], 'PowerShell');
