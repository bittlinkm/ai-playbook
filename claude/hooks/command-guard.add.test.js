'use strict';
// Run: node --test claude/hooks/command-guard.add.test.js
// Asks before "git add" takes a file with secrets into the repo. Uses throwaway repos, nothing is ever staged.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const HOOK = path.join(__dirname, 'command-guard.js');
const base = fs.mkdtempSync(path.join(os.tmpdir(), 'guard add-'));
test.after(() => fs.rmSync(base, { recursive: true, force: true }));

function repo(name, files) {
  const root = path.join(base, name);
  execFileSync('git', ['init', '-q', root]);
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    fs.writeFileSync(path.join(root, file), text);
  }
  return root;
}
const open = repo('open', { '.env': 'A=1', 'src/app.ts': '', 'certs/server.key': '', 'docs/a.md': '' });
const ignored = repo('ignored', { '.gitignore': '.env\n', '.env': 'A=1', '.env.example': 'A=', 'src/app.ts': '' });

function decide(command, cwd, { tool = 'Bash', args = [] } = {}) {
  const r = spawnSync(process.execPath, [HOOK, ...args], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, cwd, tool_input: { command } }),
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout.trim() ? JSON.parse(r.stdout).hookSpecificOutput : null;
}
function check(title, expected, cwd, commands, options) {
  for (const command of commands) test(`${title}: ${command}`, () => assert.equal(decide(command, cwd, options)?.permissionDecision ?? 'silent', expected));
}

check('asks when .env is not ignored', 'ask', open, ['git add .env', 'git add .', 'git add -A', 'git add --all', 'git add src .env', 'git add certs', 'git add "*.key"', 'git stage .', 'cd src && git add -A', `cd / && git -C "${open}" add .`, 'npm test && git add . && git commit -m x']);
check('asks in PowerShell', 'ask', open, ['git add .', 'git add .\\.env'], { tool: 'PowerShell' });
check('asks when an ignored file is forced in', 'ask', ignored, ['git add -f .env', 'git add --force .env', 'git add -f .', 'echo A=1 > .env.local && git add -f .env.local']);
check('stays silent for other files', 'silent', open, ['git add src', 'git add docs/a.md', 'cd src && git add .', "git add . ':!.env' ':!certs'", 'git add -n .', 'git add --dry-run .env', 'git status']);
check('stays silent when .env is ignored', 'silent', ignored, ['git add .', 'git add -A', 'git add .env.example', 'git add -f src']);
check('stays silent outside a repo', 'silent', base, ['git add .']);

test('names the file and says why', () => assert.match(decide('git add .', open).permissionDecisionReason, /Secrets.*\.env/));

test('Codex denies it', () => assert.equal(decide('git add .env', open, { args: ['--codex'] }).permissionDecision, 'deny'));

test('stays silent when a tracked .env is removed', () => {
  const root = repo('removed', { '.env': 'A=1' });
  const git = (...args) => execFileSync('git', ['-C', root, '-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { stdio: 'ignore' });
  git('add', '-f', '.env');
  git('commit', '-q', '-m', 'x');
  fs.rmSync(path.join(root, '.env'));
  assert.equal(decide('git add -A', root), null);
  fs.writeFileSync(path.join(root, '.env'), 'A=2');
  assert.equal(decide('git add -u', root)?.permissionDecision, 'ask');
});

test('does not stage anything itself', () => {
  decide('git add .', open);
  assert.equal(execFileSync('git', ['-C', open, 'ls-files'], { encoding: 'utf8' }), '');
});
