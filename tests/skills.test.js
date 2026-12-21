'use strict';
// Run: node --test tests/skills.test.js
// Guards the skills of the playbook: loadable, complete, found by every agent and linked safely.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const flat = (rel) => read(rel).replace(/\s+/g, ' ');

const EXPECTED = ['cloudflare-workers-deploy', 'dor-dod-check', 'web-tech-conventions'];
const present = () => (exists('skills') ? fs.readdirSync(path.join(ROOT, 'skills')) : []);

test('the own development skills are part of the playbook', () => {
  for (const name of EXPECTED) assert.ok(present().includes(name), name);
});

test('every skill can be loaded: frontmatter with its folder name and a description', () => {
  assert.ok(present().length > 0);
  for (const name of present()) {
    const head = read(`skills/${name}/SKILL.md`).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    assert.ok(head, `${name}: no frontmatter`);
    assert.match(head[1], new RegExp(`^name: ${name}\\r?$`, 'm'));
    assert.match(head[1], /^description: \S/m, name);
  }
});

test('every reference a skill names exists', () => {
  let found = 0;
  for (const name of present()) {
    // "`other-skill`'s `references/…`" belongs to another skill
    for (const [, rel] of read(`skills/${name}/SKILL.md`).matchAll(/(?<!'s )`(references\/[^`\s]+)`/g)) {
      found += 1;
      assert.ok(exists(`skills/${name}/${rel}`), `${name}: ${rel}`);
    }
  }
  assert.ok(found > 0);
});

// Agents without a skill mechanism only find a skill through its path.
const USED_IN = {
  'dev/topics/stack.md': 'skills/web-tech-conventions/SKILL.md',
  'dev/topics/deployment.md': 'skills/cloudflare-workers-deploy/SKILL.md',
  'dev/topics/done.md': 'skills/dor-dod-check/SKILL.md',
  'dev/process/01-refinement.md': 'skills/dor-dod-check/SKILL.md',
  'dev/process/06-review.md': 'skills/dor-dod-check/SKILL.md',
};

for (const [file, skill] of Object.entries(USED_IN)) {
  test(`${file} names the path of its skill`, () => {
    assert.ok(read(file).includes(`\`${skill}\``), skill);
    assert.ok(exists(skill), skill);
  });
}

test('linking the skills is documented for Windows and Linux, with the reason for the prefix', () => {
  const text = flat('claude/README.md');
  for (const rule of ['## Skills', 'ext-', 'Junction', 'ln -s', 'Branchwechsel', 'nie unter dem eigenen Namen']) assert.ok(text.includes(rule), rule);
});

test('the README lists the skills folder', () => {
  assert.match(read('README.md'), /^\| `skills\/` \|/m);
});
