'use strict';
// PreToolUse hook: blocks reading files that usually hold secrets and asks before writing them.
// In Codex (--codex) it also blocks apply_patch on such files.
// Catches mistakes, not intent: scripts and programs can still read such files.

const { withFolders } = require('./lib/folders.js');
const { parse } = require('./lib/shell.js');

// Codex runs PowerShell under the tool name Bash on Windows.
const CODEX = process.argv.includes('--codex');

const EXAMPLE = /\.(example|sample|template|dist|defaults|test)$/;
const SECRET = [/^\.env(\..+)?$/, /^\.dev\.vars(\..+)?$/, /\.(pfx|p12|key)$/, /^id_(rsa|dsa|ecdsa|ed25519)$/, /^\.credentials\.json$/];
const READERS = new Set(
  'cat type gc get-content less more head tail bat nl tac cut sort strings xxd od hexdump base64 jq source . grep egrep fgrep rg select-string sls sed awk gawk'.split(' '),
);
// Their first plain argument is a pattern or program, not a file.
const PATTERN_FIRST = new Set('grep egrep fgrep rg select-string sls sed awk gawk jq'.split(' '));

// Name of the folder a file is in, after resolving ".", ".." and a relative path.
function folderName(file, separator, cwd) {
  const parts = [];
  for (const part of [...(cwd || '').split(/[\\/]/), ...file.split(separator)]) {
    if (part === '..') parts.pop();
    else if (part && part !== '.') parts.push(part);
  }
  return (parts[parts.length - 2] || '').toLowerCase();
}

// In Bash a backslash is no path separator.
function isSecret(file, backslash = true, cwd = null) {
  // A glob counts as the names it obviously covers: .env* as .env, *.key as x.key.
  const separator = backslash ? /[\\/]/ : '/';
  const last = file.split(separator).pop();
  const name = last
    .toLowerCase()
    .replace(/^\*(?=\.)/, 'x')
    .replace(/\*/g, '')
    .replace(/\.$/, '');
  // "credentials" is a common name, so only the one of the AWS tools counts.
  if (folderName(file, separator, cwd) === '.aws' && (last.includes('*') ? 'credentials'.startsWith(name) : name === 'credentials')) return true;
  return !EXAMPLE.test(name) && SECRET.some((pattern) => pattern.test(name));
}

// "*.{ts,key}" as "*.ts" and "*.key", so every alternative is checked.
function alternatives(glob) {
  const brace = glob.match(/^([^{]*){([^{}]*)}(.*)$/);
  return brace ? brace[2].split(',').flatMap((part) => alternatives(brace[1] + part + brace[3])) : [glob];
}

function readsSecret(text, powershell, start) {
  for (const { name, args, shell, cwd } of withFolders(parse(text, powershell), start)) {
    const secret = (word) => isSecret(word, shell !== 'bash', cwd);
    if (args.some((arg, i) => args[i - 1] === '<' && secret(arg))) return true;
    if (!READERS.has(name)) continue;
    const files = args.filter((arg, i) => !arg.startsWith('-') && arg !== '<' && arg !== '>' && args[i - 1] !== '>');
    const patternGiven = args.some((arg) => /^(-e|-f|--regexp|--file|-pattern)\b/i.test(arg));
    if (files.slice(PATTERN_FIRST.has(name) && !patternGiven ? 1 : 0).some(secret)) return true;
  }
  // [IO.File]::ReadAllText(".env") is an expression, not a command with arguments.
  return powershell && /::(ReadAll|ReadLines|OpenRead|OpenText)/i.test(text) && (text.match(/["'][^"']+["']/g) || []).some((quoted) => isSecret(quoted.slice(1, -1), true, start));
}

function block() {
  process.stderr.write('Datei enthält vermutlich Secrets und wird nicht gelesen. Braucht der Auftrag einen Wert daraus: den Menschen fragen.\n');
  process.exitCode = 2;
}

function ask() {
  console.log(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'ask', permissionDecisionReason: 'Schreibt eine Datei, die vermutlich Secrets enthält. Das entscheidet der Mensch.' },
    }),
  );
}

// Files an apply_patch (Codex) adds, changes, deletes or moves to; content lines start with + - or a space.
function patchedFiles(patch) {
  return [...patch.matchAll(/^\*\*\* (?:(?:Add|Update|Delete) File|Move to): ([^\r\n]+)/gm)].map((m) => m[1].trim());
}

function main({ hook_event_name: event, tool_name: tool, tool_input: input, cwd = null }) {
  if (event !== 'PreToolUse' || !input) return;
  if (tool === 'Bash' || tool === 'PowerShell') {
    const powershell = tool === 'PowerShell' || (CODEX && process.platform === 'win32');
    if (typeof input.command === 'string' && readsSecret(input.command, powershell, cwd)) block();
    return;
  }
  if (tool === 'apply_patch') {
    if (typeof input.command === 'string' && patchedFiles(input.command).some((file) => isSecret(file))) block();
    return;
  }
  const inSearch = (glob) => isSecret(typeof input.path === 'string' ? `${input.path}/${glob}` : glob, true, cwd);
  if (tool === 'Grep' && typeof input.glob === 'string' && alternatives(input.glob).some(inSearch)) return block();
  const file = input.file_path || input.notebook_path || (tool === 'Grep' ? input.path : undefined);
  if (typeof file !== 'string' || !isSecret(file, true, cwd)) return;
  if (['Read', 'Edit', 'MultiEdit', 'NotebookEdit', 'Grep'].includes(tool)) block();
  if (tool === 'Write') ask();
}

let text = '';
process.stdin.on('data', (chunk) => {
  text += chunk;
});
process.stdin.on('end', () => {
  try {
    main(JSON.parse(text));
  } catch {
    // Errors of the hook itself must not get in the way of the work.
  }
});
