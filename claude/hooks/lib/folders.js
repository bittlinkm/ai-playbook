'use strict';
// Follows cd, pushd and popd through a parsed command line, so each command is judged in the folder it runs in.

const os = require('node:os');
const path = require('node:path');

const CHANGE = new Set(['cd', 'chdir', 'set-location', 'sl']);
const PUSH = new Set(['pushd', 'push-location']);
const POP = new Set(['popd', 'pop-location']);
const HOME = /^(~|\$HOME|\$\{HOME\}|\$env:USERPROFILE)(?=$|[\\/])/i;

// Folder after "cd target", or null when it cannot be known.
function resolveFolder(cwd, target) {
  if (target === undefined) return os.homedir();
  const known = target.replace(HOME, () => os.homedir());
  if (/[$`*?%]/.test(known) || known === '-') return null;
  const native = known.replace(/^\/([a-zA-Z])(?=\/|$)/, (_, drive) => (process.platform === 'win32' ? `${drive}:` : `/${drive}`));
  if (path.isAbsolute(native)) return native;
  return cwd === null ? null : path.resolve(cwd, native);
}

// Adds to every command the folder it runs in; null when that is not known.
function withFolders(commands, start) {
  const states = new Map();
  // A subshell starts in the folder of its parent and leaves it unchanged.
  const stateOf = (scope) => {
    if (!states.has(scope)) states.set(scope, { cwd: scope.parent ? stateOf(scope.parent).cwd : start, stack: [] });
    return states.get(scope);
  };
  return commands.map((command) => {
    const state = stateOf(command.scope);
    const { cwd } = state;
    // "cd /d" also changes the drive in cmd.
    const isSwitch = (a) => (a.startsWith('-') && a.length > 1) || (command.shell === 'cmd' && /^\/d$/i.test(a));
    const target = command.args.find((a) => !isSwitch(a));
    if (CHANGE.has(command.name)) state.cwd = resolveFolder(cwd, target);
    if (PUSH.has(command.name)) {
      state.stack.push(cwd);
      state.cwd = target === undefined ? null : resolveFolder(cwd, target);
    }
    if (POP.has(command.name)) state.cwd = state.stack.length ? state.stack.pop() : null;
    return { ...command, cwd };
  });
}

module.exports = { resolveFolder, withFolders };
