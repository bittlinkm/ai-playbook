'use strict';
// Run: node --test claude/hooks/command-guard.redirect.test.js
// "2>&1" and "2>/dev/null" must not hide what a command does. Uses throwaway repos, no command is ever executed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { parse } = require('./lib/shell.js');
const { checkAdd } = require('./lib/staging.js');

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'guard redirect-'));
test.after(() => fs.rmSync(base, { recursive: true, force: true }));
const repo = path.join(base, 'repo');
execFileSync('git', ['init', '-q', '-b', 'main', repo]);
fs.writeFileSync(path.join(repo, '.env'), 'A=1');
fs.writeFileSync(path.join(repo, 'a.txt'), '');

// Outside the temp folder, where deleting is allowed. The folder does not have to exist.
const PROJECT = path.join(os.homedir(), 'guard-test-project');

function decide(command, tool = 'Bash', cwd = repo) {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'command-guard.js')], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, cwd, tool_input: { command } }),
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() ? JSON.parse(r.stdout).hookSpecificOutput.permissionDecision : 'silent';
}
function check(title, expected, commands, tool, cwd) {
  for (const command of commands) test(`${title}: ${tool || 'Bash'} ${command}`, () => assert.equal(decide(command, tool, cwd), expected));
}

check('asks before adding .env', 'ask', ['git add -A 2>&1', 'git add . 2>/dev/null', 'git add -A 2>&1 | tail -3', 'git add . > log.txt 2>&1', 'git add 2>&1 .', 'git add -u . 2>&1 && git add .']);
check('asks before adding .env', 'ask', ['git add -A 2>&1', 'git add . 2>$null', 'git add . *> $null'], 'PowerShell');
check('asks before a push on main', 'ask', ['git push origin 2>&1', 'git push -u origin 2>/dev/null', 'git push origin 2>&1 | tail -2', 'git push 2>&1 origin main']);
check('stays silent for harmless commands', 'silent', ['git add a.txt 2>&1', 'git push origin feature/x 2>&1']);
check('stays silent for harmless deletions', 'silent', ['rm -rf node_modules 2>/dev/null', 'rm a.txt 2>&1'], 'Bash', PROJECT);
check('still asks before deleting a folder', 'ask', ['rm -rf src 2>/dev/null', 'rm -rf 2>/dev/null src', 'rm 2>&1 -rf src'], 'Bash', PROJECT);

const words = (text, powershell) => parse(text, powershell).map(({ name, args }) => [name, ...args]);

test('a number is only part of a redirection when it touches it', () => {
  assert.deepEqual(words('echo 2 >log'), [['echo', '2', '>', 'log']]);
  assert.deepEqual(words('echo a2>log'), [['echo', 'a2', '>', 'log']]);
  assert.deepEqual(words('echo "2">log'), [['echo', '2', '>', 'log']]);
  assert.deepEqual(words('cat 0<.env'), [['cat', '<', '.env']]);
});

test('joining two outputs names no file', () => {
  assert.deepEqual(words('ls 2>&1 src'), [['ls', 'src']]);
  assert.deepEqual(words('ls >&2'), [['ls']]);
  assert.deepEqual(words('ls >&log'), [['ls', '>', 'log']]);
});

test('asks when the check takes too long', () => assert.match(checkAdd(['.'], repo, 1) || '', /nicht prüfen/));
test('stays silent outside a repo and in a folder that does not exist yet', () => {
  assert.equal(checkAdd(['.'], base), null);
  assert.equal(checkAdd(['.'], path.join(base, 'new')), null);
});
