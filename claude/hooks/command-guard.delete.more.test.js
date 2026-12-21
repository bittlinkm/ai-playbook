'use strict';
// Run: node --test claude/hooks/command-guard.delete.more.test.js
// Found while reviewing the deletion rules after their first tests were approved.
// Calls the checks directly, so no process is started per command.

const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const { checkDelete, checkDocker, checkGitLoss } = require('./lib/deletions.js');
const { parse } = require('./lib/shell.js');

const HOME = os.homedir();
const PROJECT = path.join(HOME, 'guard-test-project');

function reason(command, { powershell = false, cwd = PROJECT } = {}) {
  for (const { name, args } of parse(command, powershell)) {
    const found = name === 'git' ? checkGitLoss(args[0], args.slice(1)) : checkDelete(name, args, cwd, powershell) || checkDocker(name, args);
    if (found) return found;
  }
  return null;
}
const asks = (command, options) => assert.ok(reason(command, options), `should ask: ${command}`);
const silent = (command, options) => assert.equal(reason(command, options), null, `should stay silent: ${command}`);
const PS = { powershell: true };

test('reads "--" as the end of the options', () => {
  silent('rm -- notes.txt');
  silent('rm -rf -- dist');
  silent('rm -- -r');
  asks('rm -rf -- src');
});

test('does not take a folder of one letter for a cmd switch', () => {
  asks('rm -rf /s');
  asks('rm -rf /q');
});

test('skips the values of PowerShell options', () => {
  silent('Remove-Item dist -Recurse -Force -ErrorAction SilentlyContinue', PS);
  silent('Remove-Item dist -Recurse -Force -ErrorAction:SilentlyContinue', PS);
  silent('Remove-Item dist -r -fo -ea 0', PS);
  silent('Remove-Item notes.txt -Confirm:$false', PS);
  silent('Remove-Item src -Recurse:$false', PS);
  asks('Remove-Item -ErrorAction SilentlyContinue -Recurse src', PS);
  asks('Remove-Item src -Recurse -Exclude dist', PS);
});

test('understands redirections', () => {
  silent('rm -rf dist > log.txt 2>&1');
  silent('rm -rf dist >> log.txt');
  asks('rm -rf src >> log.txt');
});

test('a build folder above the project does not make everything expendable', () => {
  const cwd = path.join(HOME, 'build', 'app');
  asks('rm -rf src', { cwd });
  asks(`rm -rf "${path.join(cwd, 'src')}"`, { cwd });
  asks('rm -rf ~/build/app/src', { cwd: PROJECT });
  silent(`rm -rf "${path.join(cwd, 'dist')}"`, { cwd });
});

test('bin is only expendable inside a project', () => {
  asks('rm -rf ~/bin');
  asks('rm -rf bin', { cwd: HOME });
  asks('rm -rf bin', { cwd: '/usr' });
  asks('rm -rf bin', { cwd: '/' });
  silent(`rm -rf "${path.join(PROJECT, 'bin')}"`);
});

test('a relative path in an unknown folder', () => {
  silent('rm -rf node_modules', { cwd: null });
  asks('rm -rf src', { cwd: null });
  asks('rm -rf ../src', { cwd: null });
});

test('names that only look like allowed folders', () => {
  for (const command of ['rm -rf dist-old', 'rm -rf my_node_modules', 'rm -rf /tmpfoo/x', 'rm -rf "$TMPDIRX/x"', 'rm -rf {src,dist}', 'rm -rf /tmp/*/x', 'rm -rf .git', 'rm -rf "node_modules /../src"']) asks(command);
});

test('a question mark in a variable is no wildcard', () => {
  silent('rm -f ${DIR:?}/notes.txt');
  asks('rm -f ${DIR:?}/*.png');
});

test('loops and lists of commands', () => {
  asks('for d in a b; do rm -rf "$d"; done');
  asks('rm notes.txt && rm -rf src');
  asks('rm -rf dist && rm -rf src');
  asks('test -d src && sudo rm -r src');
});

test('git commands with similar options stay silent', () => {
  for (const command of ['git reset --keep HEAD~1', 'git clean', 'git checkout main --', 'git restore --help', 'git branch -m old new', 'git branch --force', 'git stash push -m "drop"', 'git commit -m "clean -f"', 'git log --hard']) silent(command);
  for (const command of ['git clean -f -d docs', 'git restore --source HEAD~1 a.ts', 'git branch -Dr origin/x']) asks(command);
});

test('docker commands with similar words stay silent', () => {
  for (const command of ['docker compose logs -f', 'docker compose -p data down', 'docker build -t prune .', 'docker rm web', 'docker volume create rm']) silent(command);
  for (const command of ['docker compose -p data down --remove-orphans -v', 'docker -H ssh://x volume prune']) asks(command);
});

test('cmd strings', () => {
  asks('cmd /c "del /s /q *.log"');
  asks('cmd.exe /C rd /s /q src', PS);
  silent('cmd /c rd /s /q node_modules');
  silent('cmd /c dir');
});
