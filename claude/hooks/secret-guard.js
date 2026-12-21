'use strict';
// PreToolUse hook: blocks reading files that usually hold secrets and asks before writing them.
// In Codex (--codex) it also blocks apply_patch on such files.
// Catches mistakes, not intent: scripts and programs can still read such files.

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

function isSecret(file) {
  // A glob counts as the names it obviously covers: .env* as .env, *.key as x.key.
  const name = file
    .split(/[\\/]/)
    .pop()
    .toLowerCase()
    .replace(/^\*(?=\.)/, 'x')
    .replace(/\*/g, '')
    .replace(/\.$/, '');
  return !EXAMPLE.test(name) && SECRET.some((pattern) => pattern.test(name));
}

// "*.{ts,key}" as "*.ts" and "*.key", so every alternative is checked.
function alternatives(glob) {
  const brace = glob.match(/^([^{]*){([^{}]*)}(.*)$/);
  return brace ? brace[2].split(',').flatMap((part) => alternatives(brace[1] + part + brace[3])) : [glob];
}

// "process\.env" is a search pattern, "C:\x\.env" and ".\.env" are paths. "app\.env" could be both and counts as a pattern.
function looksLikePattern(word) {
  return /\\\.[^\\/]*$/.test(word) && !/^([a-z]:|\.{1,2}\\|~|\$|\\\\)/i.test(word);
}

// True for an option that brings the pattern or program: -e KEY, -eKEY, -rne KEY, --regexp=KEY. Case matters: grep -E and -F take no value.
function givesPattern(name, option) {
  if (name === 'select-string' || name === 'sls') return /^-pattern\b/i.test(option);
  return /^-[A-Za-z]*[ef]/.test(option) || /^--(regexp|expression|file|from-file)\b/.test(option);
}

// Files after -Path or -LiteralPath, including a PowerShell list such as "-Path a.md, b.md".
function namedFiles(args) {
  let inPath = false;
  return args.filter((arg, i) => {
    const previous = args[i - 1] || '';
    inPath = /^-(literal)?path$/i.test(previous) || (inPath && (previous.endsWith(',') || arg.startsWith(',')));
    return inPath;
  });
}

function readsSecret(text, powershell) {
  for (const { name, args, shell } of parse(text, powershell)) {
    if (args.some((arg, i) => args[i - 1] === '<' && isSecret(arg))) return true;
    if (!READERS.has(name)) continue;
    const files = args.filter((arg, i) => !arg.startsWith('-') && arg !== '<' && arg !== '>' && args[i - 1] !== '>');
    const searches = PATTERN_FIRST.has(name);
    const patternGiven = args.some((arg) => givesPattern(name, arg));
    // Select-String -Path names the files, so the first other argument is the pattern.
    const named = namedFiles(args);
    const unnamed = files.filter((file) => !named.includes(file));
    const candidates = [...named, ...unnamed.slice(searches && !patternGiven ? 1 : 0)].flatMap((file) => (shell === 'powershell' ? file.split(',') : [file]));
    if (candidates.some((file) => isSecret(file) && !(searches && shell === 'bash' && looksLikePattern(file)))) return true;
  }
  // [IO.File]::ReadAllText(".env") is an expression, not a command with arguments.
  return powershell && /::(ReadAll|ReadLines|OpenRead|OpenText)/i.test(text) && (text.match(/["'][^"']+["']/g) || []).some((quoted) => isSecret(quoted.slice(1, -1)));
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

function main({ hook_event_name: event, tool_name: tool, tool_input: input }) {
  if (event !== 'PreToolUse' || !input) return;
  if (tool === 'Bash' || tool === 'PowerShell') {
    const powershell = tool === 'PowerShell' || (CODEX && process.platform === 'win32');
    if (typeof input.command === 'string' && readsSecret(input.command, powershell)) block();
    return;
  }
  if (tool === 'apply_patch') {
    if (typeof input.command === 'string' && patchedFiles(input.command).some((file) => isSecret(file))) block();
    return;
  }
  if (tool === 'Grep' && typeof input.glob === 'string' && alternatives(input.glob).some((glob) => isSecret(glob))) return block();
  const file = input.file_path || input.notebook_path || (tool === 'Grep' ? input.path : undefined);
  if (typeof file !== 'string' || !isSecret(file)) return;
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
