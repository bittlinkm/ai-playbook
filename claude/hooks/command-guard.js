'use strict';
// PreToolUse hook for Bash and PowerShell: asks before force pushes, deleting remote branches,
// pushes to main or dev, merging pull requests, deployments, lifting the test lock, deleting folders and
// throwing away work or docker data. Catches mistakes, not intent.

const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { checkDelete, checkDocker, checkGitLoss } = require('./lib/deletions.js');
const { parse } = require('./lib/shell.js');

// Codex knows no "ask", only "deny", and on Windows runs PowerShell under the tool name Bash.
const CODEX = process.argv.includes('--codex');

const PROTECTED = new Set(['main', 'dev', 'master']);
const RUNNERS = new Set(['npx', 'pnpx', 'bunx', 'npm', 'pnpm', 'yarn', 'bun']);
const GIT_VALUE_OPTIONS = new Set(['-C', '-c', '--git-dir', '--work-tree', '--namespace', '--exec-path']);
const PUSH_VALUE_OPTIONS = new Set(['-o', '--push-option', '--receive-pack', '--exec', '--repo']);

const isOption = (word) => word.startsWith('-') && word.length > 1;

// Folder after "cd target", or null when it cannot be known.
function resolveFolder(cwd, target) {
  if (target === undefined) return os.homedir();
  if (/[$`*?]/.test(target) || target === '-') return null;
  const native = target.replace(/^~(?=$|[\\/])/, () => os.homedir()).replace(/^\/([a-zA-Z])(?=\/|$)/, (_, drive) => (process.platform === 'win32' ? `${drive}:` : `/${drive}`));
  if (path.isAbsolute(native)) return native;
  return cwd === null ? null : path.resolve(cwd, native);
}

function currentBranch(cwd) {
  if (cwd === null) return null;
  try {
    return execFileSync('git', ['symbolic-ref', '--quiet', '--short', 'HEAD'], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return null;
  }
}

function checkPush(args, cwd) {
  const flags = [];
  const values = [];
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '<' || args[i] === '>') i += 1;
    else if (PUSH_VALUE_OPTIONS.has(args[i])) i += 1;
    else if (isOption(args[i])) flags.push(args[i]);
    else values.push(args[i]);
  }
  const short = (letter) => flags.some((f) => /^-[a-zA-Z]+$/.test(f) && f.includes(letter));
  const long = (...names) => flags.some((f) => names.includes(f.split('=')[0]));
  if (long('--dry-run') || short('n')) return null;
  const refs = values.slice(1);
  if (long('--force', '--force-with-lease', '--force-if-includes', '--mirror') || short('f') || refs.some((r) => r.startsWith('+'))) return 'Force-Push.';
  if (long('--delete', '--prune') || short('d') || refs.some((r) => r.startsWith(':'))) return 'Löscht einen Branch auf dem Server.';
  if (long('--all', '--branches')) return 'Pusht alle Branches, auch main und dev.';
  const branchOfHead = () => currentBranch(cwd);
  if (!refs.length || refs.some((r) => r === 'HEAD' || r === '@')) {
    const branch = branchOfHead();
    if (branch === null) return 'Push, dessen Branch nicht erkennbar ist.';
    if (PROTECTED.has(branch)) return `Direkter Push auf ${branch}.`;
  }
  const target = refs.map((r) => r.slice(r.indexOf(':') + 1).replace(/^refs\/heads\//, '')).find((r) => PROTECTED.has(r));
  return target ? `Direkter Push auf ${target}.` : null;
}

function checkGit(args, cwd) {
  let folder = cwd;
  let i = 0;
  while (i < args.length && isOption(args[i])) {
    if (args[i] === '-C') folder = resolveFolder(folder, args[i + 1]);
    i += GIT_VALUE_OPTIONS.has(args[i]) ? 2 : 1;
  }
  return args[i] === 'push' ? checkPush(args.slice(i + 1), folder) : checkGitLoss(args[i], args.slice(i + 1));
}

function checkGh(args) {
  const words = args.filter((a, i) => !isOption(a) && !['-R', '--repo', '-X', '--method', '-f', '-F', '-H'].includes(args[i - 1]));
  if (words[0] === 'pr' && words[1] === 'merge') return 'Mergt einen Pull Request.';
  if (words[0] !== 'api') return null;
  const put = args.some((a, i) => /^put$/i.test(a) && /^(-X|--method)$/.test(args[i - 1])) || args.some((a) => /^(-X|--method=)put$/i.test(a));
  if (put && words.some((w) => /\/pulls\/[^/]+\/merge$/.test(w))) return 'Mergt einen Pull Request.';
  return args.some((a) => a.includes('mergePullRequest')) ? 'Mergt einen Pull Request.' : null;
}

function checkDeploy(name, args) {
  const words = args.filter((a) => !isOption(a));
  const at = name === 'wrangler' ? 0 : RUNNERS.has(name) ? words.findIndex((w) => /^wrangler(@.*)?$/.test(w)) + 1 : -1;
  if (name === 'wrangler' || at > 0) {
    const sub = words.slice(at);
    if (['deploy', 'publish'].includes(sub[0]) || (['versions', 'pages'].includes(sub[0]) && ['deploy', 'publish'].includes(sub[1]))) return 'Deployment mit wrangler.';
  }
  if (!['npm', 'pnpm', 'yarn', 'bun'].includes(name)) return null;
  const isDeploy = (w) => w !== undefined && /^deploy(:|$)/.test(w);
  const run = words.findIndex((w) => w === 'run' || w === 'run-script');
  if (run !== -1 ? isDeploy(words[run + 1]) : name !== 'npm' && isDeploy(words[0])) return 'Deployment-Skript.';
  return null;
}

// "node [options] .../test-lock.js unlock", or the script itself.
function checkUnlock(name, args) {
  const words = name === 'node' ? args.filter((a) => !isOption(a)) : [name, ...args];
  const isLock = /^(.*[\\/])?test-lock\.js$/.test(words[0] || '');
  return isLock && words[1] === 'unlock' ? 'Hebt die Testsperre auf.' : null;
}

// First reason to ask the human, or null.
function reasonToAsk(text, powershell, start) {
  let cwd = start;
  for (const { name, args } of parse(text, powershell)) {
    if (['cd', 'pushd', 'set-location', 'sl', 'chdir'].includes(name)) cwd = resolveFolder(cwd, args.find((a) => !isOption(a)));
    const other = () => checkDeploy(name, args) || checkUnlock(name, args) || checkDelete(name, args, cwd, powershell) || checkDocker(name, args);
    const reason = name === 'git' ? checkGit(args, cwd) : name === 'gh' ? checkGh(args) : other();
    if (reason) return reason;
  }
  return null;
}

let input = '';
process.stdin.on('data', (chunk) => {
  input += chunk;
});
process.stdin.on('end', () => {
  try {
    const event = JSON.parse(input);
    const command = event && event.tool_input && event.tool_input.command;
    if (event.hook_event_name !== 'PreToolUse' || !['Bash', 'PowerShell'].includes(event.tool_name) || typeof command !== 'string') return;
    const powershell = event.tool_name === 'PowerShell' || (CODEX && process.platform === 'win32');
    const reason = reasonToAsk(command, powershell, event.cwd || process.cwd());
    if (reason) {
      console.log(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            permissionDecision: CODEX ? 'deny' : 'ask',
            permissionDecisionReason: `${reason} Das entscheidet der Mensch.${CODEX ? ' Codex fragt nicht nach: Der Mensch führt es selbst aus.' : ''}`,
          },
        }),
      );
    }
  } catch {
    // Errors of the hook itself must not get in the way of the work.
  }
});
