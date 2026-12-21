'use strict';
// Run: node --test tests/skills.frameworks.test.js
// Guards the Angular and Astro skills: complete, linked, and without the real prefix of the source project.
// Organisation names in any file are checked by content.test.js.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));

const SKILLS = {
  'angular-webapp-conventions': ['architecture', 'cross-cutting', 'naming-and-linting', 'styling', 'testing'],
  'astro-webapp-conventions': ['architecture', 'content-and-data', 'naming-and-linting', 'styling'],
};
const ANGULAR = 'skills/angular-webapp-conventions';

for (const [name, references] of Object.entries(SKILLS)) {
  test(`${name} is complete`, () => {
    assert.ok(exists(`skills/${name}/SKILL.md`));
    for (const reference of references) assert.ok(exists(`skills/${name}/references/${reference}.md`), reference);
  });

  test(`${name}: every file it mentions exists`, () => {
    const files = ['SKILL.md', ...references.map((r) => `references/${r}.md`)];
    let found = 0;
    for (const file of files) {
      const text = read(`skills/${name}/${file}`);
      // [text](references/x.md), relative to the file
      for (const [, rel] of text.matchAll(/\]\(([^)\s:]+\.md)\)/g)) {
        found += 1;
        assert.ok(exists(path.posix.join('skills', name, path.posix.dirname(file), rel)), `${file}: ${rel}`);
      }
      // `x.md` inside references/ means its neighbour
      if (!file.startsWith('references/')) continue;
      for (const [, rel] of text.matchAll(/(?<!'s )`([a-z-]+\.md)`/g)) {
        found += 1;
        assert.ok(exists(`skills/${name}/references/${rel}`), `${file}: ${rel}`);
      }
    }
    assert.ok(found > 0);
  });

  test(`dev/topics/stack.md names the path of ${name}`, () => {
    assert.ok(read('dev/topics/stack.md').includes(`\`skills/${name}/SKILL.md\``));
  });
}

test('the shared component prefix is a placeholder in every Angular file that uses it', () => {
  for (const file of ['architecture', 'naming-and-linting', 'styling']) {
    assert.ok(read(`${ANGULAR}/references/${file}.md`).includes('<prefix>-'), file);
  }
});

test('the skill says where the real prefix comes from', () => {
  const text = read(`${ANGULAR}/references/architecture.md`).replace(/\s+/g, ' ');
  assert.match(text, /`<prefix>` stands for [^.]*`shared\/components\/`/);
});

test('no component prefix other than app and the placeholder is left in selectors', () => {
  for (const file of ['architecture', 'naming-and-linting', 'styling']) {
    const prefixes = [...read(`${ANGULAR}/references/${file}.md`).matchAll(/`([a-z]+|<prefix>)-\*`/g)].map((m) => m[1]);
    const known = ['app', '<prefix>', 'is'];
    assert.deepEqual(prefixes.filter((p) => !known.includes(p)), [], file);
  }
});

test('the Astro skill names no prefix of the Angular project', () => {
  const line = read('skills/astro-webapp-conventions/references/styling.md')
    .split('\n')
    .find((l) => l.includes('`angular-webapp-conventions`'));
  assert.ok(line);
  assert.doesNotMatch(line, /`[a-z]+-\*`/);
});

test('the general skill and the framework skills point to each other', () => {
  for (const name of Object.keys(SKILLS)) {
    assert.ok(read(`skills/${name}/SKILL.md`).includes('web-tech-conventions'), name);
    assert.ok(read('skills/web-tech-conventions/SKILL.md').includes(name), name);
  }
});
