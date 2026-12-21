'use strict';
// Run: node --test tests/step-line.test.js
// The human sees in every answer where in the process the agent is, also without a story.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const always = () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'dev', 'AGENTS.md'), 'utf8').replace(/\r\n/g, '\n');
  return text.split('## Immer\n')[1].split('\n## ')[0].replace(/\s+/g, ' ');
};

test('every answer during development starts with a status line, also without a story', () => {
  const rule = always();
  for (const part of ['Statuszeile', 'jede Antwort', 'Entwicklungsarbeit', 'auch ohne Story', 'was gerade passiert']) assert.ok(rule.includes(part), part);
});

test('the status line shows step, name and a waiting gate', () => {
  const rule = always();
  assert.match(rule, /`Schritt \d\/6 · [^`]+ – [^`]+`/);
  assert.ok(rule.includes('Gate'), 'Gate');
});

test('the short ways name their way in the line', () => {
  assert.match(always(), /`(Bugfix|Kleine Änderung)[^`]*· Schritt \d\/6/);
});

test('plain questions without changes get no line', () => {
  assert.match(always(), /Fragen ohne Änderung: keine Zeile/);
});
