'use strict';
// Run: node --test tests/design-flow.test.js
// Design skills get fixed roles: one creates, another one checks with fresh eyes, the human decides.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const design = () => fs.readFileSync(path.join(__dirname, '..', 'dev', 'topics', 'design.md'), 'utf8').replace(/\s+/g, ' ');

test('each design skill has a fixed role in a fixed order', () => {
  const text = design();
  const order = ['`superpowers:brainstorming`', '`hallmark`', '`impeccable detect`', '`impeccable-finish-reviewer`'].map((skill) => text.indexOf(skill));
  for (const at of order) assert.ok(at >= 0, 'missing skill');
  assert.deepEqual([...order].sort((a, b) => a - b), order, 'order');
});

test('the creator does not check its own work and rounds are limited', () => {
  const text = design();
  for (const part of ['eigener Agent', 'höchstens 2 Runden', 'Abnahme macht der Mensch']) assert.ok(text.includes(part), part);
});

test('with a given design reference, hallmark audits it and the human picks an alternative', () => {
  const text = design();
  for (const part of ['prüft `hallmark` sie', 'Alternativen', 'Marke der Vorlage', 'Der Mensch wählt', 'gilt die Vorlage']) {
    assert.ok(text.includes(part), part);
  }
  assert.ok(!text.includes('Dann entfällt Schritt 2'), 'step 2 must not be skipped');
});

test('hallmark runs on request, keeps the brand and never installs itself', () => {
  const text = design();
  for (const part of ['nur für neue Seiten und Redesigns', 'Markenfarben, Schrift und Texte bleiben', 'Install- und Hook-Skripte nicht ausführen']) {
    assert.ok(text.includes(part), part);
  }
});

test('ui-ux-pro-max only helps projects without a brand', () => {
  assert.ok(design().includes('`ui-ux-pro-max` nur ohne eigene Marke'));
});

test('a given design reference wins and fonts stay self-hosted', () => {
  const text = design();
  for (const part of ['Gibt es eine Vorlage', 'keine Google Fonts']) assert.ok(text.includes(part), part);
});
