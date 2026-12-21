'use strict';
// Run: node --test claude/hooks/command-guard.gaps.more.test.js
// Edge cases of following folders and variables, found while closing the gaps.
// Calls the functions directly, so no process is started per command.

const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const path = require('node:path');
const { checkDelete, tempVariables } = require('./lib/deletions.js');
const { withFolders } = require('./lib/folders.js');
const { parse } = require('./lib/shell.js');

const PROJECT = path.join(os.homedir(), 'guard-test-project');
const PS = true;

function reason(text, powershell = false) {
  for (const { name, args, shell, cwd } of withFolders(parse(text, powershell), PROJECT)) {
    const found = checkDelete(name, args, cwd, shell === 'powershell', tempVariables(shell, text));
    if (found) return found;
  }
  return null;
}
const asks = (text, powershell) => assert.ok(reason(text, powershell), `should ask: ${text}`);
const silent = (text, powershell) => assert.equal(reason(text, powershell), null, `should stay silent: ${text}`);
const folder = (text, powershell = false) => withFolders(parse(text, powershell), PROJECT).at(-1).cwd;

test('returns to the right folder after nested detours', () => {
  assert.equal(folder('((cd /a; ls); cd /b; ls); pwd'), PROJECT);
  assert.equal(folder('cd app; (cd /a; ls); pwd'), path.join(PROJECT, 'app'));
  assert.equal(folder('pushd /a; pushd /b; popd; popd; pwd'), PROJECT);
  assert.equal(folder('cd app && $(cd /a) ; pwd'), path.join(PROJECT, 'app'));
  assert.equal(path.normalize(folder('cd $HOME/x; pwd')), path.join(os.homedir(), 'x'));
  assert.equal(folder('pushd; pwd'), null);
});

test('a bracket too many does not lose the folder', () => {
  assert.equal(folder('case x in a) ls;; esac; pwd'), PROJECT);
  assert.equal(folder(') ) pwd'), PROJECT);
});

test('PowerShell brackets have no folder of their own', () => {
  assert.equal(folder('(cd app); pwd', PS), path.join(PROJECT, 'app'));
});

test('a substitution runs before the command around it', () => {
  asks('x=$(rm -rf src); cd /tmp/work');
  asks('cd "$(rm -rf src; echo /tmp/work)"');
  silent('cd /tmp/work && x=$(rm -rf src)');
});

test('judges a script by the shell it runs in', () => {
  silent('powershell -Command \'Remove-Item "$env:TEMP\\work" -Recurse\'');
  asks("powershell -Command 'Remove-Item \"$TEMP\\work\" -Recurse'");
  silent("bash -c 'rm -rf \"$TMPDIR/work\"'", PS);
  asks('cmd /c "rd /s /q $TEMP\\work"', PS);
});

test('sees when a temp variable gets a new value', () => {
  for (const text of ['declare TMP=src; rm -rf "$TMP/x"', 'unset TMP; rm -rf "$TMP/x"', 'printf -v TMP src; rm -rf "$TMP/x"', 'TMP+=x; rm -rf "$TMP/x"', 'TMP=src bash -c \'rm -rf "$TMP/x"\'', 'cmd /c "set TEMP=src&& rd /s /q %TEMP%\\x"', 'cmd /c "set temp=src&& rd /s /q %temp%\\x"']) asks(text);
  for (const text of ['Set-Item env:TEMP src; Remove-Item "$env:TEMP\\x" -Recurse', '${env:TEMP} = "src"; Remove-Item "$env:TEMP\\x" -Recurse', '$env:temp += "\\.."; Remove-Item "$env:TEMP\\x" -Recurse', '[Environment]::SetEnvironmentVariable("TEMP", "src"); Remove-Item "$env:TEMP\\x" -Recurse']) asks(text, PS);
});

test('sees a new value in any PowerShell or cmd spelling', () => {
  for (const text of ['Set-Item Env:\\TEMP src; Remove-Item "$env:TEMP\\x" -Recurse', 'Set-Content Env:/temp src; Remove-Item "$env:TEMP\\x" -Recurse', '[Environment]::SetEnvironmentVariable("temp", "src"); Remove-Item "$env:TEMP\\x" -Recurse']) asks(text, PS);
  asks('cmd /c "set /p temp=& rd /s /q %TEMP%\\x"');
});

test('reads the folder after cd /d in cmd', () => {
  const work = path.join(os.tmpdir(), 'work');
  assert.equal(folder(`cmd /c "cd /d ${PROJECT} && dir"`), PROJECT);
  assert.equal(folder(`cmd /c "chdir /D ${PROJECT} && dir"`), PROJECT);
  silent(`cmd /c "cd /d ${work} && rd /s /q src"`);
  asks(`cd /tmp/work && cmd /c "cd /d ${PROJECT} && rd /s /q src"`);
});

test('a cmd variable makes the folder unknown', () => {
  assert.equal(folder('cmd /c "cd %APP% && dir"'), null);
  asks('cd /tmp/work && cmd /c "cd %APP%\\x && rd /s /q src"');
});

test('another variable or a path does not count as a new value', () => {
  for (const text of ['MY_TMP=src; rm -rf "$TMP/x"', 'TMPDIR=src; rm -rf "$TMP/x"', 'ls /c/TMP; rm -rf "$TMP/x"', 'echo "$TMP"; rm -rf "$TMP/x"']) silent(text);
  silent('if ($env:TEMP -eq "x") { ls }; Remove-Item "$env:TEMP\\x" -Recurse', PS);
});

test('a temp variable alone or with a way out still asks', () => {
  for (const text of ['rm -rf "$TMPDIR"', 'rm -rf "$TMPDIR"/*', 'rm -rf "$TMPDIR/../x"']) asks(text);
});

test('paths are no cmd switches', () => {
  asks('rm -rf /s/q');
  asks('Remove-Item /a/b -Recurse', PS);
  asks('cmd /c rd /s/q C:\\app\\src');
  asks('cmd /c "del /a:h /s src"');
});

test('stays fast for many brackets', () => {
  const start = Date.now();
  silent(`${'(cd a; '.repeat(1500)}ls${')'.repeat(1500)}`);
  assert.ok(Date.now() - start < 2000);
});
