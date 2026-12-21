'use strict';
// Run: node --test tests/release-check.test.js
// Guards the checklist before going live: complete, checkable and linked where it is needed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const read = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8').replace(/\r\n/g, '\n');
const flat = (rel) => read(rel).replace(/\s+/g, ' ');
const CHECKLIST = 'dev/topics/release-check.md';

// Rows of the table below a heading, as cells.
function rows(heading) {
  const section = read(CHECKLIST).split(`\n## ${heading}\n`)[1];
  assert.ok(section, `no section ${heading}`);
  return section
    .split('\n## ')[0]
    .split('\n')
    .filter((line) => /^\| \d+ \|/.test(line))
    .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()));
}

const POINTS = {
  Security: ['Script im Benutzernamen', 'ID in der URL', '/admin', 'API-Key im Browser', 'RLS', 'KI-Regeln', 'Admin werden', 'Login-Codes', '.env', 'Upload'],
  Bedienung: ['Dark Mode', 'Schrift', 'Kleines iPhone', 'Kein Netz', 'Umlaut', 'Komma', 'Doppelt tippen', 'ablehnen', '3.000 Einträge', 'Löschen'],
};

for (const [heading, points] of Object.entries(POINTS)) {
  test(`${heading} has ten points, each with a check and an expected result`, () => {
    const table = rows(heading);
    assert.deepEqual(table.map(([number]) => Number(number)), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    table.forEach((cells, i) => {
      assert.equal(cells.length, 4, `point ${i + 1}`);
      assert.ok(cells[1].includes(points[i]), `point ${i + 1} is ${cells[1]}`);
      for (const cell of cells.slice(2)) assert.ok(cell.length >= 15, `point ${i + 1} says too little: ${cell}`);
    });
  });
}

test('says when the whole list is due, how to record it and who decides', () => {
  const text = flat(CHECKLIST);
  for (const rule of ['ersten Livegang', 'Login, Formular, Datenbank, Upload oder KI', 'geprüft', 'trifft nicht zu', 'offen', 'entscheidet der Mensch', 'PR nach `main`']) assert.ok(text.includes(rule), rule);
});

test('is only run against the own project with test data', () => {
  const text = flat(CHECKLIST);
  for (const rule of ['nur im eigenen Projekt', 'Testkonten', 'nicht auf der Live-Seite']) assert.ok(text.includes(rule), rule);
});

test('is linked where it is needed', () => {
  for (const file of ['dev/topics/deployment.md', 'dev/process/04-tests.md', 'dev/topics/security.md']) assert.ok(read(file).includes(`\`${CHECKLIST}\``), file);
  assert.match(flat('dev/topics/deployment.md'), /Vor dem Merge nach `main`[^.]*release-check\.md/);
});

test('all production layers have a check and an expected result', () => {
  const layers = rows('13 Layer');
  const names = ['Frontend', 'APIs', 'Datenbank', 'Auth', 'Hosting', 'Cloud', 'CI/CD', 'Security', 'Rate Limiting', 'Caching', 'Load Balancing', 'Error Tracking', 'Availability'];
  assert.equal(layers.length, names.length);
  layers.forEach(([number, name, check, expected], index) => {
    assert.equal(Number(number), index + 1);
    assert.ok(name.startsWith(names[index]), name);
    assert.ok(check && expected, name);
  });
});

test('story steps address layers and the topic index points to operational rules', () => {
  for (const step of ['01-refinement', '02-solution', '03-plan', '04-tests', '05-implement', '06-review']) {
    assert.match(read('dev/process/' + step + '.md'), /Layer/, step);
  }
  for (const [topic, terms] of Object.entries({
    database: ['Migration', 'Restore', 'RPO', 'RTO'],
    operations: ['Correlation ID', 'Alarm', 'Health Check'],
    performance: ['Rate Limiting', 'Cache-Control', 'Lasttest'],
  })) {
    const file = 'dev/topics/' + topic + '.md';
    assert.ok(read('dev/AGENTS.md').includes(file), file);
    for (const term of terms) assert.ok(read(file).includes(term), term);
  }
});
