'use strict';
// Run: node --test claude/hooks/lib/shell.more.test.js
// Edge cases of redirections, found while fixing "2>&1".

const test = require('node:test');
const assert = require('node:assert/strict');
const { parse } = require('./shell.js');

const words = (text, powershell) => parse(text, powershell).map(({ name, args }) => [name, ...args]);

test('appending names one file', () => {
  assert.deepEqual(words('git push origin >>log'), [['git', 'push', 'origin', '>', 'log']]);
  assert.deepEqual(words('git push origin >> log 2>&1'), [['git', 'push', 'origin', '>', 'log']]);
  assert.deepEqual(words('git add . 2>>$null', true), [['git', 'add', '.', '>', '$null']]);
});

test('a closed output names no file', () => assert.deepEqual(words('ls 2>&- src'), [['ls', 'src']]));

test('a star is an output only in PowerShell', () => {
  assert.deepEqual(words('ls *>log', true), [['ls', '>', 'log']]);
  assert.deepEqual(words('ls *>log'), [['ls', '*', '>', 'log']]);
});

test('redirections inside quotes are text', () => assert.deepEqual(words('echo "a 2>&1 b" \'3>x\''), [['echo', 'a 2>&1 b', '3>x']]));
