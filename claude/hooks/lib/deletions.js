'use strict';
// Finds commands that delete folders, throw away work in git or remove docker data.
// Each check returns the reason to ask the human, or null.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Folders a build or an install creates again.
const REBUILT = new Set(['node_modules', 'dist', 'build', '.astro', '.angular', 'coverage']);
// Also rebuilt, but only inside a project: /usr/bin and ~/bin are something else.
const REBUILT_IN_PROJECT = new Set(['bin', 'obj']);

const DELETERS = new Set(['rm', 'remove-item', 'ri', 'del', 'erase', 'rd', 'rmdir']);
const POWERSHELL_VALUE_OPTIONS = ['include', 'exclude', 'filter', 'stream', 'credential', 'erroraction', 'errorvariable', 'warningaction'];
const POWERSHELL_VALUE_ALIASES = new Set(['ea', 'ev', 'wa']);
const CMD_DELETERS = new Set(['del', 'erase', 'rd', 'rmdir']);
const TEMP_NAMES = ['TMPDIR', 'TEMP', 'TMP'];
const DOCKER_VALUE_OPTIONS = new Set(['--context', '-c', '--host', '-H', '--config', '--log-level', '-l']);
const COMPOSE_VALUE_OPTIONS = new Set(['-f', '--file', '-p', '--project-name', '--project-directory', '--profile', '--env-file', '--parallel', '--progress', '--ansi']);

const isOption = (word) => word.startsWith('-') && word.length > 1;
const hasShort = (args, letter) => args.some((a) => /^-[a-zA-Z]+$/.test(a) && a.includes(letter));
const slashes = (file) => file.replace(/\\/g, '/');
const isAbsolute = (file) => /^([a-zA-Z]:)?\//.test(file);
const comparable = (file) => (process.platform === 'win32' ? file.toLowerCase() : file);

function tempFolders() {
  const folders = ['/tmp', os.tmpdir()];
  try {
    folders.push(fs.realpathSync.native(os.tmpdir()));
  } catch {
    // The name from os.tmpdir() has to do.
  }
  return folders.map(slashes);
}

// True when the command line itself seems to give the variable a new value.
function isReassigned(name, shell, text) {
  return (
    // TMP=x, export TMP, read TMP, for TMP in, "TEMP" as an argument; not $TMP, ${TMP}, %TMP%, env:TMP or a part of a path
    new RegExp(`(?<![$\\w{%:/\\\\.-])${name}(?![\\w%])`, shell === 'bash' ? '' : 'i').test(text) ||
    new RegExp(`\\bset\\s+"?${name}=`, 'i').test(text) ||
    new RegExp(`(?<!\\$|\\$\\{)\\benv:[\\\\/]*${name}\\b`, 'i').test(text) ||
    new RegExp(`\\$\\{?env:${name}\\}?\\s*[-+*?]*=`, 'i').test(text)
  );
}

// Matches a variable at the start of a path that holds the temp folder in this shell.
function tempVariables(shell, text) {
  const names = TEMP_NAMES.filter((name) => !isReassigned(name, shell, text)).join('|');
  if (!names) return null;
  if (shell === 'cmd') return new RegExp(`^%(${names})%(?=/|$)`, 'i');
  if (shell === 'powershell') return new RegExp(`^(\\$env:(${names})|\\$\\{env:(${names})\\})(?=/|$)`, 'i');
  return new RegExp(`^(\\$(${names})|\\$\\{(${names})\\})(?=/|$)`);
}

// Path below a folder, '' for the folder itself, null when it is outside.
function below(folder, file) {
  const [root, full] = [comparable(folder.replace(/\/$/, '')), comparable(file)];
  if (full === root) return '';
  return full.startsWith(`${root}/`) ? file.slice(root.length + 1) : null;
}

// True for a target that may go without asking: rebuilt folders and anything inside the temp folder.
function isExpendable(target, cwd, temp) {
  const known = slashes(target)
    .replace(temp || /(?!)/, () => slashes(os.tmpdir()))
    .replace(/^~(?=\/|$)/, () => slashes(os.homedir()))
    .replace(/^\/([a-zA-Z])(?=\/|$)/, (all, drive) => (process.platform === 'win32' ? `${drive}:` : all));
  if (/[$`%]/.test(known)) return false;
  const base = cwd === null ? null : slashes(cwd);
  const normal = path.posix.normalize(known).replace(/(?<=.)\/$/, '');
  const full = isAbsolute(normal) ? normal : base && path.posix.join(base, normal);

  if (full && tempFolders().some((folder) => /^[^*?/]+(\/|$)/.test(below(folder, full) || ''))) return true;

  const inProject = full && base ? below(base, full) : isAbsolute(normal) || /^\.\.(\/|$)/.test(normal) ? null : normal;
  if (inProject === null) return REBUILT.has(path.posix.basename(normal));
  const isSystem = base !== null && ['', '/usr', '/usr/local', comparable(slashes(os.homedir()))].includes(comparable(base.replace(/\/$/, '')));
  return inProject.split('/').some((part) => REBUILT.has(part) || (REBUILT_IN_PROJECT.has(part) && !isSystem));
}

// Splits the arguments of rm, Remove-Item, del and rd into what they delete and how.
function readDeletion(name, args) {
  const found = { targets: [], recursive: false, trial: false };
  let optionsEnd = false;
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === '<' || arg === '>') {
      while (args[i + 1] === '>') i += 1;
      i += 1;
      continue;
    }
    if (/^\d$/.test(arg) && args[i + 1] === '>') continue;
    if (arg === '--' && !optionsEnd) {
      optionsEnd = true;
      continue;
    }
    // Switches of rd and del in cmd, also written together: /s/q.
    if (CMD_DELETERS.has(name) && /^(\/[afpqs](:[a-z-]+)?)+$/i.test(arg)) {
      if (/\/s/i.test(arg)) found.recursive = true;
      continue;
    }
    if (optionsEnd || !isOption(arg)) {
      found.targets.push(...arg.split(',').filter(Boolean));
      continue;
    }
    const [option, value] = arg.replace(/^--?/, '').toLowerCase().split(':');
    const cluster = /^-[rRfivdI]+$/.test(arg);
    if (/^--rec/.test(arg) || (cluster && /r/i.test(arg)) || 'recurse'.startsWith(option)) found.recursive = value !== '$false';
    else if (option === 'wi' || (option.length > 1 && 'whatif'.startsWith(option))) found.trial = value !== '$false';
    else if (!cluster && value === undefined && (POWERSHELL_VALUE_ALIASES.has(option) || (option.length > 1 && POWERSHELL_VALUE_OPTIONS.some((known) => known.startsWith(option))))) i += 1;
  }
  return found;
}

// temp comes from tempVariables(); without it no variable counts as the temp folder.
function checkDelete(name, args, cwd, powershell, temp = null) {
  if (!DELETERS.has(name)) return null;
  const { targets, recursive, trial } = readDeletion(name, args);
  if (trial) return null;
  // Without a target the files come from a pipe.
  if (!targets.length) return powershell || name === 'remove-item' ? 'Löscht alle Dateien aus einer Pipe.' : null;
  const lost = targets.filter((target) => !isExpendable(target, cwd, temp));
  if (!lost.length) return null;
  if (recursive) return 'Löscht einen Ordner samt Inhalt.';
  // The question mark in "${DIR:?}" is no wildcard.
  return lost.some((target) => /[*?]/.test(target.replace(/\$\{[^}]*\}/g, ''))) ? 'Löscht mit Platzhalter mehrere Dateien.' : null;
}

function checkGitLoss(command, args) {
  const has = (...names) => args.some((a) => names.includes(a));
  const forced = has('--force') || hasShort(args, 'f');
  const changes = 'Verwirft nicht gespeicherte Änderungen.';
  if (command === 'reset') return has('--hard') ? changes : null;
  if (command === 'clean') return forced && !has('--dry-run') && !hasShort(args, 'n') ? 'Löscht Dateien und Änderungen, die nicht in Git sind.' : null;
  if (command === 'checkout') {
    const files = args.indexOf('--');
    return forced || has('.') || (files !== -1 && files < args.length - 1) ? changes : null;
  }
  if (command === 'switch') return forced || has('--discard-changes') ? changes : null;
  if (command === 'restore') {
    const onlyIndex = (has('--staged') || hasShort(args, 'S')) && !has('--worktree') && !hasShort(args, 'W');
    return onlyIndex || args.every(isOption) ? null : changes;
  }
  if (command === 'branch') return hasShort(args, 'D') || (forced && (has('--delete') || hasShort(args, 'd'))) ? 'Löscht einen Branch, auch wenn er nicht gemergt ist.' : null;
  if (command === 'stash') return ['drop', 'clear'].includes(args[0]) ? 'Löscht Änderungen aus dem Stash.' : null;
  return null;
}

function skipOptions(args, withValue) {
  let i = 0;
  while (i < args.length && isOption(args[i])) i += withValue.has(args[i]) ? 2 : 1;
  return args.slice(i);
}

function checkDocker(name, args) {
  if (name !== 'docker' && name !== 'docker-compose') return null;
  let rest = name === 'docker' ? skipOptions(args, DOCKER_VALUE_OPTIONS) : ['compose', ...args];
  if (rest[0] === 'system' && rest[1] === 'prune') return 'Räumt ungenutzte Docker-Daten weg.';
  if (rest[0] === 'volume' && ['rm', 'remove', 'prune'].includes(rest[1])) return 'Löscht Docker-Volumes samt Daten.';
  if (rest[0] !== 'compose') return null;
  rest = skipOptions(rest.slice(1), COMPOSE_VALUE_OPTIONS);
  return rest[0] === 'down' && (rest.includes('--volumes') || hasShort(rest, 'v')) ? 'Löscht Docker-Volumes samt Daten.' : null;
}

module.exports = { checkDelete, checkGitLoss, checkDocker, tempVariables };
