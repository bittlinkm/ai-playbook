'use strict';
// Run: node --test tests/content.test.js
// Guards the written rules: complete, linked, short, and free of source content.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const exists = (rel) => fs.existsSync(path.join(ROOT, rel));
const list = (dir) => (exists(dir) ? fs.readdirSync(path.join(ROOT, dir)).map((f) => `${dir}/${f}`) : []);

const committed = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: ROOT, encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && exists(f));
// Each area has its own rules; a project loads only the areas it names.
const AREAS = ['dev', 'marketing', 'social-media'];
const ruleFiles = () => ['AGENTS.md', ...AREAS.map((a) => `${a}/AGENTS.md`).filter(exists), ...list('dev/process'), ...list('dev/topics')];

const STEPS = ['01-refinement', '02-solution', '03-plan', '04-tests', '05-implement', '06-review'];

test('AGENTS.md exists and stays short, it is always loaded', () => {
  assert.ok(exists('AGENTS.md'));
  assert.ok(read('AGENTS.md').split('\n').length <= 60);
});

for (const area of AREAS) {
  test(`area ${area} has its rules and is listed`, () => {
    assert.ok(exists(`${area}/AGENTS.md`));
    assert.ok(read(`${area}/AGENTS.md`).split('\n').length <= 100, 'too long');
    assert.ok(read('AGENTS.md').includes(`\`${area}/AGENTS.md\``), 'not listed');
  });
}

test('the always loaded file carries no development flow', () => {
  const root = read('AGENTS.md');
  for (const dev of ['## Ablauf einer Story', 'Statuszeile', 'Test vor Code', 'test-lock.js']) assert.ok(!root.includes(dev), dev);
});

test('the always loaded file says how a project picks its area', () => {
  const text = read('AGENTS.md').replace(/\s+/g, ' ');
  for (const rule of ['`Bereich:`', '`AGENTS.md` des Projekts', 'Ohne Angabe']) assert.ok(text.includes(rule), rule);
});

test('no rule file points to the old paths outside dev/', () => {
  for (const f of ruleFiles()) {
    assert.doesNotMatch(read(f), /`(?:~\/\.playbook\/)?(?:process|topics)\//, f);
  }
});

for (const step of STEPS) {
  test(`step ${step} is complete`, () => {
    const text = read(`dev/process/${step}.md`);
    for (const heading of ['## Quelle', '## Kurzregel', '## Eigene Abweichungen', '## Hilfen', '## Weiter, wenn']) {
      assert.ok(text.includes(heading), heading);
    }
    assert.ok(text.split('\n').length <= 60, 'too long');
  });
}

// Rules that must not get lost, per topic.
const TOPICS = {
  git: ['`feature/…`', '`fix/…`', '`chore/…`', 'git fetch', 'git log origin/dev..origin/main', 'nicht selbst anlegen', 'Conventional Commits', 'Selbstständig committen', 'PR `dev` nach `main`', 'Mergen erst nach Go', 'Batch', 'Deployment', 'claude-setup', 'Fast-Forward'],
  'project-setup': ['`AGENTS.md` im Root', 'Stolperfallen', 'Vorschlag zeigen', '`Bereich:`', '`@AGENTS.md`', '`@~/.playbook/<bereich>/AGENTS.md`', 'keine `CLAUDE.local.md`', 'chore/agents-md', '`dev` als Default-Branch', 'Test-Setup', 'GitHub Project', 'Service Hero', 'Backlog, Als Nächstes, In Arbeit, Review, Fertig', 'Priorität', 'Schätzung (Tage)', 'Ist (Tage)', 'Iteration', 'Kanban', 'im Browser', 'Firmen-Board'],
  stack: ['Angular oder Astro', 'nur wenn nötig, dann C#', 'web-tech-conventions', 'astro-webapp-conventions', 'angular-webapp-conventions', 'dotnet-webapi', 'skillOverrides', 'user-invocable-only', 'vom Playbook genannt', '~/.claude/SKILLS.md'],
  design: ['21st.dev', 'impeccable', 'superpowers:brainstorming', 'nicht raten', 'Core Web Vitals', 'excalidraw-diagram', 'NotebookLM', 'nicht für Code'],
  deployment: ['Cloudflare Workers Builds', '`<projekt>-dev`', 'live', 'nur mit Go', 'wrangler deploy', 'npm run deploy', 'cloudflare-workers-deploy', 'CMS', 'Fast-Forward-Push'],
  done: ['Nichts ohne Beweis', 'Test, der ihn nachstellt', 'dor-dod-check', 'keine neuen Warnungen', 'alte nur gemeldet', 'Doku bei Bedarf', 'Issue und Board stimmen überein', 'Conventional Commits', 'anderen Menschen'],
  documentation: ['genau einen Ort', 'Issue und Board', '„Als Nächstes“', '`AGENTS.md` und `docs/`', 'Notion', 'kein Ticket-Status', 'Passwort-Manager', 'Keine Beträge', 'Item closed', 'Auto-close issue', 'im Browser'],
  feedback: ['Auf Zuruf', 'kein Gate', 'drei Tester', 'selbst nachstellen', 'Go', 'höchstens drei Runden', 'lokale Version', 'technisch blockieren', 'ersetzen keine Tests aus Schritt 4', 'Playwright', 'mobile-agent-testers', 'Store-Release'],
  security: ['Secure-Code-Guideline/Authentifizierung-und-Autorisierung.md', 'Secure-Code-Guideline/Datenvalidierung-und-%2Dverarbeitung.md', 'Secure-Code-Guideline/Fehlerbehandlung-und-Logging.md', 'SDLC-%2D', 'Kurzregel ohne Quelle', 'security-audit-cloudflare'],
};

for (const [topic, rules] of Object.entries(TOPICS)) {
  test(`topic ${topic} is complete and listed`, () => {
    const text = read(`dev/topics/${topic}.md`).replace(/\s+/g, ' ');
    for (const rule of rules) assert.ok(text.includes(rule), rule);
    assert.ok(read(`dev/topics/${topic}.md`).split('\n').length <= 60, 'too long');
    assert.ok(read('dev/AGENTS.md').includes(`\`dev/topics/${topic}.md\``), 'not listed');
  });
}

test('pushing to main or dev needs an explicit go', () => {
  const section = read('AGENTS.md').split('## Nie ohne ausdrückliches Go')[1].split('\n## ')[0];
  assert.match(section, /Direkt auf `main` oder `dev` pushen/);
});

test('step 04 covers frameworks, changed tests, refactoring and the end of the lock', () => {
  const text = read('dev/process/04-tests.md').replace(/\s+/g, ' ');
  for (const rule of ['Vitest', 'xUnit', 'bestehendes Verhalten', 'Umbau ohne neues Verhalten', 'Die Sperre endet']) assert.ok(text.includes(rule), rule);
});

test('AGENTS.md carries the general working rules in full', () => {
  const section = read('AGENTS.md').split('## Immer')[1].split('\n## ')[0].replace(/\s+/g, ' ');
  for (const rule of [
    'Tech-Begriffe englisch lassen',
    'kein Ja-Sager',
    'Bei mehreren Deutungen',
    'keine ungefragten Abstraktionen',
    'Konfigurierbarkeit',
    'Nachbarcode nicht verbessern',
    'Stil des Bestands',
    'Eigene Reste aufräumen, fremde melden',
  ]) assert.ok(section.includes(rule), rule);
});

test('git topic covers syncing dev and releasing the playbook', () => {
  const text = read('dev/topics/git.md').replace(/\s+/g, ' ');
  for (const rule of ['`main` → `dev` nachziehen', 'nach einem CMS-Commit oder Release-Merge', 'nie mit Force', 'Playbook: Release `dev` → `main`', 'am Ende einer Phase']) {
    assert.ok(text.includes(rule), rule);
  }
});

// Lessons from the first dry run.
const DRY_RUN = {
  '01-refinement': ['Annahmen statt Antworten', 'ausdrücklich bestätigt', 'stehen in der Story'],
  '02-solution': ['nur für die Bibliotheken, die die Story betrifft'],
  '03-plan': ['Remote', 'Plan im Chat zeigen', 'Freigabe im Chat'],
  '04-tests': ['Verhalten prüfen', 'keine Regex auf Quelltext'],
};

for (const [step, rules] of Object.entries(DRY_RUN)) {
  test(`step ${step} carries the dry-run lesson`, () => {
    const text = read(`dev/process/${step}.md`).replace(/\s+/g, ' ');
    for (const rule of rules) assert.ok(text.includes(rule), rule);
  });
}

test('the test lock is documented where it is used', () => {
  assert.ok(exists('tools/test-lock.js'));
  const step4 = read('dev/process/04-tests.md').replace(/\s+/g, ' ');
  for (const rule of ['`tools/test-lock.js`', 'test-lock.js lock <story> <dateien>', 'nach der Freigabe']) assert.ok(step4.includes(rule), rule);
  const step5 = read('dev/process/05-implement.md').replace(/\s+/g, ' ');
  assert.ok(step5.includes('test-lock.js status'));
  const never = read('dev/AGENTS.md').split('## Nie\n')[1] || read('dev/AGENTS.md').split('## Nie\r\n')[1];
  assert.match(never.split(/\n## /)[0], /test-lock\.js unlock.*Mensch/);
});

test('the limits of the test lock are stated', () => {
  const readme = read('README.md').replace(/\s+/g, ' ');
  for (const rule of ['## Testsperre', 'test-lock.js install', '--no-verify', 'Versehen', 'kein Schutz gegen Absicht', 'aktuellen Ordner']) assert.ok(readme.includes(rule), rule);
  assert.ok(read('dev/process/04-tests.md').includes('test-lock.js install'));
});

test('the Claude Code hooks are part of the playbook and documented', () => {
  for (const name of ['command-guard', 'secret-guard', 'format-hook']) {
    assert.ok(exists(`claude/hooks/${name}.js`), name);
    assert.ok(exists(`claude/hooks/${name}.test.js`), name);
    assert.ok(read('claude/README.md').includes(`\`${name}.js\``), name);
  }
  assert.ok(read('README.md').includes('claude/README.md'));
});

test('every development rule file is reachable from dev/AGENTS.md', () => {
  const index = read('dev/AGENTS.md');
  for (const f of [...list('dev/process'), ...list('dev/topics')]) assert.ok(index.includes(f), f);
});

test('the README lists every area', () => {
  for (const area of AREAS) assert.match(read('README.md'), new RegExp(`^\\| \\[?\`${area}/\``, 'm'), area);
});

test('Codex is told to load the area of the project', () => {
  const text = read('codex/AGENTS.md').replace(/\s+/g, ' ');
  for (const rule of ['`Bereich:`', '~/.playbook/<bereich>/AGENTS.md']) assert.ok(text.includes(rule), rule);
});

test('every mentioned path exists', (t) => {
  const missingClones = new Set();
  for (const f of ruleFiles()) {
    for (const [, rel] of read(f).matchAll(/`(?:~\/\.playbook\/)?((?:dev|marketing|social-media|guidelines|tools|skills)\/[^`\s<]+)`/g)) {
      const clone = rel.match(/^guidelines\/[^/]+/);
      if (clone && !exists(clone[0])) missingClones.add(clone[0]);
      else assert.ok(exists(rel), `${f}: ${rel}`);
    }
  }
  if (missingClones.size) t.diagnostic(`not checked, not cloned here: ${[...missingClones].join(', ')}`);
});

test('no internal hosts or organisation names', { skip: !exists('guidelines/sources.json') && 'no sources.json' }, () => {
  const terms = new Set();
  for (const { url } of JSON.parse(read('guidelines/sources.json')).sources) {
    const u = new URL(url);
    for (const name of [u.hostname, u.username, u.pathname.split('/')[1]]) {
      if (!name) continue;
      terms.add(name.toLowerCase());
      const lead = name.split(/[-.]/)[0].toLowerCase();
      if (lead.length >= 4) terms.add(lead);
    }
  }
  assert.ok(terms.size > 0);
  for (const f of committed) {
    const words = new Set(read(f).toLowerCase().split(/[^\p{L}\p{N}.-]+/u).flatMap((w) => [w, ...w.split(/[-.]/)]));
    for (const term of terms) assert.ok(!words.has(term) && !read(f).toLowerCase().includes(`${term}/`), `${f} contains an internal term`);
  }
});

test('no sentences copied from the guidelines', { skip: !exists('guidelines/agent-skills') && 'not cloned' }, () => {
  const normalize = (line) => line.replace(/^[\s>*\-#|\d.[\]x]+/, '').replace(/[*`_]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const source = new Set();
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name === '.git') continue;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else if (e.name.endsWith('.md')) for (const l of fs.readFileSync(full, 'utf8').split('\n').map(normalize)) if (l.length >= 30) source.add(l);
    }
  };
  for (const e of fs.readdirSync(path.join(ROOT, 'guidelines'), { withFileTypes: true })) if (e.isDirectory()) walk(path.join(ROOT, 'guidelines', e.name));
  for (const f of committed.filter((c) => c.endsWith('.md'))) {
    for (const line of read(f).split('\n').map(normalize)) assert.ok(!source.has(line), `${f}: copied line "${line}"`);
  }
});

test('nothing from the guideline clones is tracked', () => {
  const allowed = ['README.md', 'sources.example.json', 'sync.js', 'sync.test.js'].map((f) => `guidelines/${f}`);
  assert.deepEqual(committed.filter((f) => f.startsWith('guidelines/') && !allowed.includes(f)), []);
});
