'use strict';
// Run: node --test claude/hooks/command-guard.delete.test.js
// The guard asks before deleting folders and before throwing away work or data.
// Only hook events are sent, none of the commands is ever executed.

const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const HOOK = path.join(__dirname, 'command-guard.js');
// Outside the temp folder, where deleting is allowed. The folder does not have to exist.
const PROJECT = path.join(os.homedir(), 'guard-test-project');
const TEMP = os.tmpdir();

function run(command, { tool = 'Bash', cwd = PROJECT, args = [] } = {}) {
  const r = spawnSync(process.execPath, [HOOK, ...args], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: tool, cwd, tool_input: { command } }),
    encoding: 'utf8',
    timeout: 20000,
  });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, '');
  if (!r.stdout.trim()) return { decision: 'silent' };
  const out = JSON.parse(r.stdout).hookSpecificOutput;
  return { decision: out.permissionDecision, reason: out.permissionDecisionReason };
}

function check(title, decision, commands, options) {
  for (const command of commands) {
    test(`${title}: ${JSON.stringify(command)}`, () => assert.equal(run(command, options).decision, decision));
  }
}
const PS = { tool: 'PowerShell' };

// Folders

check('asks before deleting a folder', 'ask', [
  'rm -r src',
  'rm -rf src',
  'rm -fr ./src',
  'rm -R src',
  'rm -r -f src',
  'rm src -rf',
  'rm --recursive --force src',
  'sudo rm -rf /var/lib/x',
  'rm -rf ~',
  'rm -rf .',
  'rm -rf ..',
  'rm -rf /',
  'cd app && rm -rf src',
  'npm run build; rm -rf src',
  'bash -c "rm -rf src"',
  'rm -rf src 2>/dev/null',
  'cmd /c rd /s /q src',
  'cmd //c "rmdir /s /q src"',
]);

check('asks before deleting a folder in PowerShell', 'ask', [
  'Remove-Item -Recurse src',
  'Remove-Item -Recurse -Force .\\src',
  'Remove-Item .\\src -Recurse',
  'Remove-Item -Path src -Recurse -Force',
  'Remove-Item -LiteralPath "C:\\my project\\src" -Recurse',
  'remove-item src -rec -fo',
  'rm -r src',
  'ri src -r',
  'del src -Recurse',
  'rd src -Recurse',
  'rmdir src -Recurse',
  'if (Test-Path src) { Remove-Item src -Recurse }',
  'powershell -Command "Remove-Item src -Recurse"',
  'cmd /c "rd /s /q src"',
], PS);

check('asks when only a part of the folders can be rebuilt', 'ask', ['rm -rf node_modules src', 'rm -rf dist ../other']);
check('asks when only a part of the folders can be rebuilt', 'ask', ['Remove-Item dist, src -Recurse', 'Remove-Item dist,src -Recurse'], PS);

check('asks when the path leaves the allowed folder', 'ask', ['rm -rf dist/..', 'rm -rf node_modules/../src', 'rm -rf /tmp/../home/x']);

check('asks when the folder is not known', 'ask', ['rm -rf "$DIR"', 'rm -rf $DIR/dist', 'rm -rf "$(cat folder.txt)"']);

check('asks for system folders that are named like build folders', 'ask', ['rm -rf /bin', 'rm -rf /usr/bin']);

// Wildcards

check('asks before deleting with a wildcard', 'ask', ['rm *', 'rm -f *', 'rm *.log', 'rm src/*', 'rm -f src/**/*.ts', 'rm file?.txt']);
check('asks before deleting with a wildcard in PowerShell', 'ask', ['Remove-Item *', 'Remove-Item *.log', 'del src\\*', 'Remove-Item -Path src\\* -Force'], PS);
check('asks when the files come from a pipe', 'ask', ['Get-ChildItem src -Recurse | Remove-Item', 'Get-ChildItem *.log | Remove-Item -Force', 'gci src | ri'], PS);

// Git

check('asks before git throws away work', 'ask', [
  'git reset --hard',
  'git reset --hard HEAD~3',
  'git reset origin/dev --hard',
  'git -C app reset --hard',
  'git fetch && git reset --hard origin/dev',
  'git clean -f',
  'git clean -fd',
  'git clean -xdf',
  'git clean -d --force',
  'git checkout -- .',
  'git checkout -- src/a.ts',
  'git checkout HEAD -- src/a.ts',
  'git checkout .',
  'git checkout -f main',
  'git checkout --force main',
  'git switch -f main',
  'git switch --discard-changes main',
  'git restore src/a.ts',
  'git restore .',
  'git restore --worktree src/a.ts',
  'git restore --staged --worktree src/a.ts',
  'git restore -SW src/a.ts',
  'git branch -D feature/y',
  'git branch --delete --force feature/y',
  'git branch -d -f feature/y',
  'git stash drop',
  'git stash drop stash@{1}',
  'git stash clear',
]);
check('asks before git throws away work in PowerShell', 'ask', ['git reset --hard', 'git clean -fdx', 'git fetch; git checkout -- .'], PS);

check('stays silent for git commands that keep the work', 'silent', [
  'git reset',
  'git reset --soft HEAD~1',
  'git reset HEAD src/a.ts',
  'git clean -n',
  'git clean -nfd',
  'git clean -fd --dry-run',
  'git checkout main',
  'git checkout -b feature/z',
  'git checkout feature/x',
  'git switch main',
  'git switch -c feature/z',
  'git restore --staged src/a.ts',
  'git restore -S .',
  'git branch',
  'git branch -d feature/y',
  'git branch --show-current',
  'git stash',
  'git stash pop',
  'git stash list',
  'git rm -r --cached docs',
]);

// Docker

check('asks before deleting docker data', 'ask', [
  'docker system prune',
  'docker system prune -af --volumes',
  'docker --context home system prune -f',
  'docker volume rm data',
  'docker volume prune -f',
  'docker compose down -v',
  'docker compose down --volumes',
  'docker compose -f compose.prod.yml down -v',
  'docker-compose down -v',
  'ssh home; docker volume rm data',
]);

check('stays silent for docker commands that keep the data', 'silent', [
  'docker compose down',
  'docker compose up -d',
  'docker compose -f compose.prod.yml down',
  'docker volume ls',
  'docker system df',
  'docker run -v ./data:/data alpine ls',
]);

// Allowed deletions

check('stays silent for single files', 'silent', ['rm notes.txt', 'rm -f notes.txt', 'rm a.txt src/b.txt', 'rm "my notes.txt"', 'rmdir empty']);
check('stays silent for single files in PowerShell', 'silent', ['Remove-Item notes.txt', 'Remove-Item -Force notes.txt', 'del notes.txt', 'Remove-Item Env:FOO', 'Get-ChildItem -Recurse src'], PS);
check('stays silent for a trial run', 'silent', ['Remove-Item src -Recurse -WhatIf'], PS);

check('stays silent for folders that can be rebuilt', 'silent', [
  'rm -rf node_modules',
  'rm -rf ./node_modules',
  'rm -rf dist build .astro .angular coverage',
  'rm -rf bin obj',
  'rm -rf packages/a/dist/',
  'rm -rf node_modules/.cache',
  'rm -rf dist/*',
  'rm -rf dist 2>/dev/null',
  'rm -rf node_modules && npm ci',
]);
check('stays silent for folders that can be rebuilt in PowerShell', 'silent', [
  'Remove-Item -Recurse -Force node_modules',
  'Remove-Item .\\dist -Recurse',
  'Remove-Item dist, build -Recurse',
  'Remove-Item "C:\\my project\\node_modules" -Recurse',
  'rm -r -fo dist',
], PS);

check('stays silent inside the temp folder', 'silent', ['rm -rf /tmp/work', 'rm -rf /tmp/work/*', 'rm -rf "$TMPDIR/work"', 'cd /tmp/work && rm -rf src', `rm -rf "${path.join(TEMP, 'work')}"`]);
check('stays silent inside the temp folder in PowerShell', 'silent', ['Remove-Item "$env:TEMP\\work" -Recurse', `Remove-Item '${path.join(TEMP, 'work')}' -Recurse -Force`], PS);
check('stays silent for a relative path when the work happens in the temp folder', 'silent', ['rm -rf src'], { cwd: path.join(TEMP, 'work') });
check('asks before emptying the whole temp folder', 'ask', ['rm -rf /tmp', 'rm -rf /tmp/*', `rm -rf "${TEMP}"`]);
check('asks when a command leaves the temp folder', 'ask', [`cd "${PROJECT}" && rm -rf src`], { cwd: path.join(TEMP, 'work') });

// Text that only mentions a command

check('stays silent when a command is only mentioned', 'silent', [
  'echo "rm -rf src"',
  'git commit -m "fix: rm -rf src"',
  'grep -rn "git reset --hard" .',
  "cat > notes.md <<'E'\nrm -rf src\ngit clean -fdx\nE",
  '# rm -rf src',
]);

// What the human gets to see

test('says what would be lost', () => {
  assert.match(run('rm -rf src').reason, /Ordner/);
  assert.match(run('rm *.log').reason, /Platzhalter/);
  assert.match(run('git reset --hard').reason, /Änderungen/);
  assert.match(run('git branch -D x').reason, /Branch/);
  assert.match(run('git stash clear').reason, /Stash/);
  assert.match(run('docker compose down -v').reason, /Docker/);
});

test('Codex denies instead of asking', () => {
  for (const command of ['rm -rf src', 'git reset --hard', 'docker volume rm data']) {
    const { decision, reason } = run(command, { args: ['--codex'] });
    assert.equal(decision, 'deny', command);
    assert.match(reason, /selbst/);
  }
  assert.equal(run('rm -rf node_modules', { args: ['--codex'] }).decision, 'silent');
});
