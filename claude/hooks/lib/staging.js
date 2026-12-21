'use strict';
// Finds files with secrets that a "git add" would take into the repo. Only reads, stages nothing.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { isSecret } = require('./secrets.js');

// First changed or new file with secrets below the given paths, as "git add" would see them.
function findSecret(paths, { force, tracked }, cwd, timeout) {
  // fsmonitor could start a program that the repo names in its config.
  const args = ['-C', cwd, '-c', 'core.fsmonitor=false', 'ls-files', '-z', '--modified', ...(tracked ? [] : ['--others']), ...(force ? [] : ['--exclude-standard']), '--', ...paths];
  try {
    const out = execFileSync('git', args, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout, maxBuffer: 64 * 1024 * 1024 });
    // --modified also lists deleted files; removing one is fine.
    return out.split('\0').find((file) => isSecret(file) && fs.existsSync(path.join(cwd, file)));
  } catch (error) {
    // With an exit code git itself refused, as it will for the add: no repo, no such folder.
    if (typeof error.status === 'number') return undefined;
    throw error;
  }
}

// words are the words after "git add".
function checkAdd(words, cwd, timeout = 5000) {
  const args = words.filter((word, i) => !['<', '>'].includes(word) && !['<', '>'].includes(words[i - 1]));
  const end = args.indexOf('--');
  const options = args.filter((arg, i) => arg.startsWith('-') && arg.length > 1 && (end === -1 || i < end));
  const paths = args.filter((arg, i) => arg !== '--' && !options.includes(arg));
  const has = (letter, ...names) => options.some((o) => names.includes(o) || (/^-[a-zA-Z]+$/.test(o) && o.includes(letter)));
  if (has('n', '--dry-run')) return null;
  const whole = has('A', '--all') || has('u', '--update');
  if (!paths.length && !whole) return null;
  // The file may not exist yet, so the given names count too. ":!name" leaves a file out.
  const named = paths.find((file) => !file.startsWith(':') && isSecret(file));
  let found = named;
  try {
    if (!named && cwd !== null) found = findSecret(paths.length ? paths : [':/'], { force: has('f', '--force'), tracked: has('u', '--update') }, cwd, timeout);
  } catch {
    return 'Nimmt Dateien ins Repo auf, ließ sich aber nicht prüfen.';
  }
  return found ? `Nimmt eine Datei ins Repo auf, die vermutlich Secrets enthält: ${found}.` : null;
}

module.exports = { checkAdd };
