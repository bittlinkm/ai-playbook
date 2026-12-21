'use strict';
// Run: node --test tests/story-format.test.js
// Stories are written for the customer and live as GitHub issues on the project board.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const own = () => {
  const text = fs.readFileSync(path.join(__dirname, '..', 'dev', 'process', '01-refinement.md'), 'utf8').replace(/\r\n/g, '\n');
  return text.split('## Eigene Abweichungen\n')[1].split('\n## ')[0].replace(/\s+/g, ' ');
};

test('acceptance criteria are plain sentences a customer understands, Given/When/Then is optional', () => {
  const rules = own();
  for (const part of ['Endkunden verständlich', 'Checkliste', 'Given/When/Then nur, wo es hilft']) assert.ok(rules.includes(part), part);
});

test('the story is a GitHub issue from the template and goes on the board', () => {
  const rules = own();
  for (const part of ['GitHub Issue', 'Vorlage „Story“', 'Board']) assert.ok(rules.includes(part), part);
});
