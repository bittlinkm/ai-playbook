'use strict';
// Run: node --test claude/hooks/command-guard.add.more.test.js
// Edge cases of the rule for git add. Calls it directly on a throwaway repo, nothing is ever staged.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { checkAdd } = require('./lib/staging.js');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'guard add more-'));
test.after(() => fs.rmSync(root, { recursive: true, force: true }));
execFileSync('git', ['init', '-q', root]);
fs.mkdirSync(path.join(root, 'müßig ordner'));
for (const file of ['.gitignore', '.env', 'a.txt', 'müßig ordner/server.key']) fs.writeFileSync(path.join(root, file), file === '.gitignore' ? '.env\n' : 'x');

const asks = (...args) => assert.ok(checkAdd(args, root), `should ask: ${args.join(' ')}`);
const silent = (...args) => assert.equal(checkAdd(args, root), null, `should stay silent: ${args.join(' ')}`);

test('finds files in folders with spaces and umlauts', () => {
  asks('.');
  asks('müßig ordner');
  assert.match(checkAdd(['.'], root), /server\.key/);
});

test('reads joined options and the end of options', () => {
  asks('-fA');
  asks('-vf', '.env');
  asks('--', '.env');
  silent('--', 'a.txt');
  silent('-An');
});

test('only an update leaves new files alone', () => silent('-u'));

test('without a path git adds nothing', () => silent());

test('an unknown folder still checks the names', () => {
  assert.ok(checkAdd(['.env'], null));
  assert.equal(checkAdd(['.'], null), null);
});

test('does not start a program from the config of the repo', () => {
  const marker = path.join(root, 'started');
  execFileSync('git', ['-C', root, 'config', 'core.fsmonitor', `touch "${marker.replace(/\\/g, '/')}"; false`]);
  checkAdd(['.'], root);
  assert.equal(fs.existsSync(marker), false);
});
