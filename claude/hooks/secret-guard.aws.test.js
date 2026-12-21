'use strict';
// Run: node --test claude/hooks/secret-guard.aws.test.js
// ~/.aws/credentials holds access keys. Its name alone is too common, so the folder counts too.

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

function run(tool_name, tool_input) {
  return spawnSync(process.execPath, [path.join(__dirname, 'secret-guard.js')], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name, cwd: __dirname, tool_input }),
    encoding: 'utf8',
  });
}
const BLOCKED = 2;

test('blocks reading the AWS credentials with a command', () => {
  for (const command of ['cat ~/.aws/credentials', 'grep key /home/me/.aws/credentials', 'cat < ~/.aws/credentials', 'cat ~/.aws/*']) assert.equal(run('Bash', { command }).status, BLOCKED, command);
  for (const command of ['Get-Content "$HOME\\.aws\\credentials"', 'gc C:\\Users\\me\\.aws\\credentials']) assert.equal(run('PowerShell', { command }).status, BLOCKED, command);
});

test('blocks reading the AWS credentials with the file tools', () => {
  for (const file_path of ['/home/me/.aws/credentials', 'C:\\Users\\me\\.aws\\credentials', 'C:/Users/me/.AWS/Credentials']) {
    for (const tool of ['Read', 'Edit']) assert.equal(run(tool, { file_path }).status, BLOCKED, `${tool} ${file_path}`);
  }
  assert.equal(run('Grep', { pattern: 'key', path: '/home/me/.aws/credentials' }).status, BLOCKED);
  assert.equal(run('Grep', { pattern: 'key', path: '/home/me', glob: '**/.aws/credentials' }).status, BLOCKED);
});

test('asks before writing the AWS credentials', () => {
  const r = run('Write', { file_path: '/home/me/.aws/credentials', content: 'x' });
  assert.equal(r.status, 0);
  assert.equal(JSON.parse(r.stdout).hookSpecificOutput.permissionDecision, 'ask');
});

test('allows other files named credentials and the AWS config', () => {
  for (const file_path of ['/home/me/app/credentials', 'src/credentials.ts', 'docs/credentials.md', '/home/me/.aws/config']) assert.equal(run('Read', { file_path }).status, 0, file_path);
  for (const command of ['cat ~/.aws/config', 'cat src/credentials.ts', 'ls ~/.aws']) assert.equal(run('Bash', { command }).status, 0, command);
});
