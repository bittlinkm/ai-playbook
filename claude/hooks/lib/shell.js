'use strict';
// Splits a Bash or PowerShell command line into simple commands, without executing anything.
// Good enough to catch mistakes: no variables, aliases, loops over values or scripts in files.

const MAX_DEPTH = 5;
const PREFIXES = new Set(['sudo', 'env', 'command', 'exec', 'time', 'nohup', 'if', 'then', 'elif', 'else', 'do', 'while', 'until', '!', '{', '}']);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'powershell', 'pwsh']);

function stripHereDocs(text, powershell) {
  if (powershell) return text.replace(/@(['"])[ \t]*\r?\n[\s\S]*?\n\1@/g, "''");
  const lines = text.split('\n');
  const kept = [];
  for (let i = 0; i < lines.length; i += 1) {
    kept.push(lines[i]);
    for (const [, dash, , word] of lines[i].matchAll(/(?<!<)<<(-?)[ \t]*(['"\\]?)([A-Za-z_]\w*)/g)) {
      const end = lines.findIndex((l, n) => n > i && (dash ? l.trimStart() : l).trimEnd() === word);
      if (end !== -1) i = end;
    }
  }
  return kept.join('\n');
}

// End index of "$(" ... ")" that starts with its opening parenthesis at index open.
function closing(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === '(') depth += 1;
    if (text[i] === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return text.length;
}

function tokenize(text, powershell) {
  const escape = powershell ? '`' : '\\';
  const commands = [];
  const nested = [];
  let words = [];
  let word = null;
  const add = (c) => {
    word = (word === null ? '' : word) + c;
  };
  const endWord = () => {
    if (word !== null) words.push(word);
    word = null;
  };
  const endCommand = () => {
    endWord();
    if (words.length) commands.push(words);
    words = [];
  };
  // Takes over "$(...)" and, in Bash, backticks; returns the index of their last character.
  const substitution = (i) => {
    const end = text[i] === '`' ? text.indexOf('`', i + 1) : closing(text, i + 1);
    const stop = end === -1 ? text.length : end;
    nested.push(text.slice(text[i] === '`' ? i + 1 : i + 2, stop));
    add('$');
    return stop;
  };

  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    const isSubstitution = (c === '$' && text[i + 1] === '(') || (c === '`' && !powershell);
    if (c === escape) {
      i += 1;
      if (text[i] === '\r') i += 1;
      if (i < text.length && text[i] !== '\n') add(text[i]);
    } else if (c === "'") {
      const end = text.indexOf("'", i + 1);
      const stop = end === -1 ? text.length : end;
      add(text.slice(i + 1, stop));
      i = stop;
    } else if (c === '"') {
      add('');
      for (i += 1; i < text.length && text[i] !== '"'; i += 1) {
        if (text[i] === escape && i + 1 < text.length) {
          // In Bash a backslash only escapes a few characters inside double quotes.
          if (!powershell && !'"\\$`\n'.includes(text[i + 1])) add(text[i]);
          i += 1;
          add(text[i]);
        } else if ((text[i] === '$' && text[i + 1] === '(') || (text[i] === '`' && !powershell)) i = substitution(i);
        else add(text[i]);
      }
    } else if (isSubstitution) i = substitution(i);
    else if (c === '#' && word === null) {
      const end = text.indexOf('\n', i);
      i = end === -1 ? text.length : end - 1;
    } else if (c === '<' || c === '>') {
      endWord();
      words.push(c);
      if (text[i + 1] === '&') {
        i += 1;
        while (/[0-9-]/.test(text[i + 1] || '')) i += 1;
      }
    } else if (';&|()\n'.includes(c)) endCommand();
    else if (c === ' ' || c === '\t' || c === '\r') endWord();
    else add(c);
  }
  endCommand();
  return { commands, nested };
}

const program = (word) =>
  word
    .split(/[\\/]/)
    .pop()
    .toLowerCase()
    .replace(/\.(exe|cmd|bat|ps1)$/, '');

function simplify(words) {
  const rest = [...words];
  while (rest.length && (PREFIXES.has(rest[0].toLowerCase()) || /^[A-Za-z_]\w*=/.test(rest[0]))) rest.shift();
  if (rest.length && rest[0].length > 1 && rest[0][0] === '{') rest[0] = rest[0].slice(1);
  if (rest.length && rest[rest.length - 1] === '}') rest.pop();
  return rest;
}

// List of { name, args } in order of appearance, including substitutions, "bash -c" and "cmd /c" strings.
function parse(text, powershell = false, depth = 0) {
  if (depth > MAX_DEPTH) return [];
  const { commands, nested } = tokenize(stripHereDocs(text, powershell), powershell);
  const result = [];
  for (const words of commands) {
    const [first, ...args] = simplify(words);
    if (first === undefined) continue;
    const name = program(first);
    result.push({ name, args });
    const script = SHELLS.has(name) ? args[args.findIndex((a) => /^-(c|lc|command)$/i.test(a)) + 1] : name === 'eval' ? args.join(' ') : undefined;
    if (script !== undefined && (name === 'eval' || args.some((a) => /^-(c|lc|command)$/i.test(a)))) {
      result.push(...parse(script, name === 'powershell' || name === 'pwsh', depth + 1));
    }
    // Git Bash needs "cmd //c". Backslashes are no escapes in cmd, as in PowerShell.
    const run = name === 'cmd' ? args.findIndex((a) => /^\/\/?[ck]$/i.test(a)) : -1;
    if (run !== -1) result.push(...parse(args.slice(run + 1).join(' '), true, depth + 1));
  }
  for (const inner of nested) result.push(...parse(inner, powershell, depth + 1));
  return result;
}

module.exports = { parse };
