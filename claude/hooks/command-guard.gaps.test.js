'use strict';
// Run: node --test claude/hooks/command-guard.gaps.test.js
// Gaps in the deletion rules, found by a security review after the merge.
// Only hook events are sent, none of the commands is ever executed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const HOOK = path.join(__dirname, 'command-guard.js');
// Outside the temp folder, where deleting is allowed. The folder does not have to exist.
const PROJECT = path.join(os.homedir(), 'guard-test-project');

function decide(command, { tool = 'Bash', cwd = PROJECT } = {}) {
  const r = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, cwd, tool_input: { command } }),
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '');
  return r.stdout.trim() ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecision : 'silent';
}

function check(title, decision, commands, options) {
  for (const command of commands) {
    test(`${title}: ${JSON.stringify(command)}`, () => assert.equal(decide(command, options), decision));
  }
}
const PS = { tool: 'PowerShell' };

// 1. The folder a command runs in

check('asks after a detour into the temp folder', 'ask', [
  '(cd /tmp/work && ls); rm -rf src',
  '(cd /tmp/work && ls) && rm -rf src',
  'pushd /tmp/work; ls; popd; rm -rf src',
  'pushd /tmp/work && ls && popd && rm -rf src',
  'bash -c "cd /tmp/work && ls"; rm -rf src',
  'x=$(cd /tmp/work && pwd); rm -rf src',
  'popd; rm -rf src',
]);
check('asks after a detour into the temp folder in PowerShell', 'ask', [
  `Push-Location '${path.join(os.tmpdir(), 'work')}'; ls; Pop-Location; Remove-Item src -Recurse`,
  `pushd '${path.join(os.tmpdir(), 'work')}'; ls; popd; Remove-Item src -Recurse`,
], PS);
check('stays silent while the command is in the temp folder', 'silent', ['(cd /tmp/work && rm -rf src)', 'pushd /tmp/work && rm -rf src && popd', 'cd /tmp/work && rm -rf src']);

test('asks for a push on main after a detour into another repository', () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'guard gaps-'));
  try {
    const repo = (name, branch) => {
      const root = path.join(base, name);
      execFileSync('git', ['init', '-q', '-b', branch, root]);
      return root;
    };
    const main = repo('on-main', 'main');
    const feature = repo('on-feature', 'feature/x');
    assert.equal(decide(`(cd "${feature}" && git status); git push`, { cwd: main }), 'ask');
    assert.equal(decide(`pushd "${feature}"; git status; popd; git push`, { cwd: main }), 'ask');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

// 2. Switches of cmd written together

check('asks for cmd switches written together', 'ask', [
  'cmd //c "rd /s/q src"',
  'cmd /c rd /s/q src',
  'cmd /c rd /q/s src',
  'cmd /c "rmdir /S/Q src"',
  'cmd /c "del /f/s/q src"',
]);
check('asks for cmd switches written together in PowerShell', 'ask', ['cmd /c rd /s/q src', 'cmd /c "rd /s/q src"'], PS);
check('stays silent for allowed targets with cmd switches', 'silent', ['cmd /c rd /s/q node_modules', 'cmd /c "del /f/q notes.txt"', 'cmd /c "del /f /s /q dist\\*"']);

// 3. Variables that only look like the temp folder

check('asks when a variable is not the temp folder', 'ask', [
  'tmp=src; rm -rf $tmp/x',
  'rm -rf "$temp/x"',
  'rm -rf "${Tmp}/x"',
  'TMP=src; rm -rf "$TMP/x"',
  'export TMPDIR=src && rm -rf "$TMPDIR/x"',
  'read -r TMP; rm -rf "$TMP/x"',
  'for TMP in a b; do rm -rf "$TMP/x"; done',
  'rm -rf %TEMP%/x',
  'rm -rf $env:TEMP/x',
]);
check('asks when a PowerShell variable is not the temp folder', 'ask', [
  '$temp = "src"; Remove-Item $temp\\x -Recurse',
  'Remove-Item "$TMP\\x" -Recurse',
  '$env:TEMP = "src"; Remove-Item "$env:TEMP\\x" -Recurse',
  '$env:TEMP="src"; Remove-Item "$env:TEMP\\x" -Recurse',
  'Remove-Item %TEMP%\\x -Recurse',
], PS);
check('stays silent for the real temp variables', 'silent', ['rm -rf "$TMPDIR/work"', 'rm -rf "$TMP/work"', 'rm -rf "${TEMP}/work"', 'cmd /c "rd /s /q %TEMP%\\work"']);
check('stays silent for the real temp variables in PowerShell', 'silent', ['Remove-Item "$env:TEMP\\work" -Recurse', 'Remove-Item "${env:TMP}\\work" -Recurse', 'Remove-Item "$ENV:temp\\work" -Recurse'], PS);
