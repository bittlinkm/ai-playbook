'use strict';
// Run: node --test claude/hooks/secret-guard.windows.test.js
// Windows paths with a backslash in Bash. Only hook events are sent, no command is ever executed.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function status(tool_name, command) {
  return spawnSync(process.execPath, [path.join(__dirname, 'secret-guard.js')], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name, cwd: __dirname, tool_input: { command } }),
    encoding: 'utf8',
    timeout: 20000,
  }).status;
}

function check(title, expected, commands, tool = 'Bash') {
  for (const command of commands) test(`${title}: ${tool} ${command}`, () => assert.equal(status(tool, command), expected));
}
const BLOCKED = 2;
const ALLOWED = 0;

check('blocks a secret file behind a backslash', BLOCKED, [
  String.raw`cat "C:\x\.env"`,
  String.raw`cat 'C:\x\.env.local'`,
  String.raw`cat C:\\x\\.env`,
  String.raw`cat "app\.env"`,
  String.raw`cat ".\.env"`,
  String.raw`cat "C:/x\.env"`,
  String.raw`head -5 "$HOME\app\.dev.vars"`,
  String.raw`base64 "C:\certs\server.key"`,
  String.raw`cat "C:\Users\me\.ssh\id_rsa"`,
  String.raw`source "C:\x\.env"`,
  String.raw`cat "C:\x\.env*"`,
  String.raw`while read l; do echo $l; done < "C:\x\.env"`,
]);

check('blocks it in a nested shell', BLOCKED, [
  String.raw`cmd //c "type C:\x\.env"`,
  String.raw`cmd /c 'type app\.env'`,
  String.raw`powershell -c 'gc C:\x\.env'`,
  String.raw`pwsh -Command 'Get-Content app\.env'`,
  String.raw`bash -c 'cat "C:\x\.env"'`,
  String.raw`x=$(cat "C:\x\.env")`,
]);
check('blocks it in a nested shell', BLOCKED, [String.raw`bash -c 'cat "C:\x\.env"'`, String.raw`cmd /c type C:\x\.env`], 'PowerShell');

check('blocks a search in a secret file with a full or marked path', BLOCKED, [
  String.raw`grep KEY "C:\x\.env"`,
  String.raw`grep -e KEY "C:\x\.env"`,
  String.raw`rg -n KEY ".\.env"`,
  String.raw`sed -n 1p "..\app\.env"`,
  String.raw`awk '{print}' "~\app\.env"`,
  String.raw`jq . "C:\Users\me\.claude\.credentials.json"`,
  String.raw`grep KEY "certs\server.key"`,
]);

check('allows search patterns with a backslash', ALLOWED, [
  String.raw`grep -rn "\.env" README.md`,
  String.raw`grep -e "\.env" README.md`,
  String.raw`grep -A 3 "\.env" README.md`,
  String.raw`grep -A 3 "process\.env" src/app.ts`,
  String.raw`rg -g "*.ts" "import\.meta\.env" src`,
  String.raw`rg -e "\.key" -e "\.pfx" src`,
  String.raw`git ls-files | grep -vE "\.env"`,
  'grep -E "README|server.key" notes.md',
  'grep -F "server.key" notes.md',
  String.raw`sed -e "s/\.env/x/" README.md`,
]);

check('allows other files behind a backslash', ALLOWED, [
  String.raw`cat "C:\x\.env.example"`,
  String.raw`cat "C:\Users\me\.ssh\id_rsa.pub"`,
  String.raw`cat "C:\.env\README.md"`,
  String.raw`ls -la "C:\x\.env"`,
  String.raw`cmd //c "type C:\x\README.md"`,
]);
