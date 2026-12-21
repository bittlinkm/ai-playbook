'use strict';
// Run: node --test claude/hooks/secret-guard.gaps.test.js
// Other ways to name ~/.aws/credentials, found by a security review after the merge.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function status(tool_name, tool_input, cwd = '/home/me/app') {
  return spawnSync(process.execPath, [path.join(__dirname, 'secret-guard.js')], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name, cwd, tool_input }),
    encoding: 'utf8',
  }).status;
}
const BLOCKED = 2;

function check(title, expected, commands, tool = 'Bash', cwd = undefined) {
  for (const command of commands) test(`${title}: ${tool} ${JSON.stringify(command)}`, () => assert.equal(status(tool, { command }, cwd), expected));
}

check('blocks the AWS credentials after changing the folder', BLOCKED, ['cd ~/.aws && cat credentials', 'cd /home/me/.aws; grep key credentials', 'pushd ~/.aws && cat ./credentials', 'cd ~ && cat .aws/credentials', 'cd ~/.aws && cat < credentials']);
check('blocks the AWS credentials after changing the folder', BLOCKED, ['Set-Location ~\\.aws; Get-Content credentials', 'cd C:\\Users\\me\\.aws; gc .\\credentials'], 'PowerShell');
check('blocks the AWS credentials when the session is in the folder', BLOCKED, ['cat credentials', 'cat cred*'], 'Bash', '/home/me/.aws');
check('blocks the AWS credentials behind a detour in the path', BLOCKED, ['cat ~/.aws//credentials', 'cat ~/.aws/./credentials', 'cat ~/.aws/cli/../credentials']);
check('blocks the AWS credentials behind a detour in the path', BLOCKED, ['gc ~\\.aws\\.\\credentials'], 'PowerShell');

test('blocks the file tools behind a detour in the path', () => {
  for (const file_path of ['/home/me/.aws/./credentials', '/home/me/.aws//credentials', 'C:\\Users\\me\\.aws\\cli\\..\\credentials']) assert.equal(status('Read', { file_path }), BLOCKED, file_path);
});

test('blocks a search whose folder and filter name the AWS credentials together', () => {
  for (const glob of ['credentials', 'cred*', '{config,credentials}']) assert.equal(status('Grep', { pattern: 'key', path: '/home/me/.aws', glob }), BLOCKED, glob);
  assert.equal(status('Grep', { pattern: 'key', path: 'C:\\Users\\me\\.aws', glob: 'credentials' }), BLOCKED);
});

check('allows other files', 0, ['cat credentials', 'cd ~/.aws && cat config', 'cd ~/.aws && cd ../app && cat credentials', 'cat ~/.aws/../app/credentials']);
test('allows searches in other files', () => {
  assert.equal(status('Grep', { pattern: 'key', path: '/home/me/.aws', glob: 'config' }), 0);
  assert.equal(status('Grep', { pattern: 'key', path: '/home/me/app', glob: 'credentials' }), 0);
});
