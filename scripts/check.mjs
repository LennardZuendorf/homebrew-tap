#!/usr/bin/env node
// The checks themselves, so CI and `task check` run the same commands.
//
//   check.mjs lint | test | test-macos      one CI job ($PLAN from changes.mjs, else everything)
//   check.mjs [--all] [--base <ref>]        what a pull request runs for your changes
//   --brew                                  outside CI, also tap this checkout and install packages
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, outputs, planFor } from './changes.mjs';
import { packageFile, urlShaPairs } from './release-files.mjs';

const TAP = 'LennardZuendorf/tap';
const CI = Boolean(process.env.GITHUB_ACTIONS);
const run = (cmd, ...args) => { console.log(`$ ${cmd} ${args.join(' ')}`); execFileSync(cmd, args, { cwd: ROOT, stdio: 'inherit' }); };
const has = cmd => { try { execFileSync(cmd, ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } };
const list = (dir, suffix) => readdirSync(join(ROOT, dir)).filter(name => name.endsWith(suffix)).sort().map(name => `${dir}/${name}`);
const name = token => `${TAP}/${token}`;

// A tool CI must have; on a developer machine its absence is reported, not hidden.
function optional(cmd, what) {
  if (CI || has(cmd)) return true;
  console.log(`SKIPPED ${what}: ${cmd} is not on PATH`);
  return false;
}

// Tapping and installing change the machine's Homebrew, so outside CI they are opt-in.
function packages(brew, what) {
  if (CI || brew) {
    run('brew', 'tap', '--custom-remote', TAP, ROOT);
    if (execFileSync('brew', ['commands', '--quiet'], { encoding: 'utf8' }).split('\n').includes('trust')) run('brew', 'trust', '--tap', TAP);
    return true;
  }
  console.log(`SKIPPED ${what}: needs --brew (taps this checkout's HEAD into your Homebrew)`);
  return false;
}

// Every URL and hash, for every OS and arch. `brew fetch --os=all --arch=all` cannot do this: for a
// formula without bottles it warns, downloads nothing and exits 0.
export function verifyDownloads(type, text) {
  const dir = mkdtempSync(join(tmpdir(), 'tap-download-'));
  try {
    for (const { url, sha256 } of urlShaPairs(type, text)) {
      const file = join(dir, 'asset');
      execFileSync('curl', ['-fsSL', '--retry', '3', '-o', file, url], { stdio: ['ignore', 'ignore', 'inherit'] });
      const got = createHash('sha256').update(readFileSync(file)).digest('hex');
      if (got !== sha256) throw new Error(`sha256 mismatch for ${url}: pinned ${sha256}, served ${got}`);
      console.log(`sha256 ok: ${url}`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

export const steps = {
  lint(plan, { brew }) {
    if (optional('ruby', 'Ruby syntax')) for (const file of [...list('Formula', '.rb'), ...list('Casks', '.rb')]) run('ruby', '-c', file);
    for (const file of list('scripts', '.mjs')) run('node', '--check', file);
    run('node', 'scripts/check-tap.mjs', 'check');
    if (optional('actionlint', 'workflow syntax')) run('actionlint');
    if (optional('brew', 'brew style')) run('brew', 'style', 'Formula', 'Casks');
    if (!packages(brew, 'brew readall and audit')) return;
    // A package that fails to load on any OS or arch makes the whole shared tap untappable there.
    // Must run on Linux: a macOS-only constant passes readall on a macOS host.
    run('brew', 'readall', '--os=all', '--arch=all', TAP);
    for (const token of plan.formulae) run('brew', 'audit', '--strict', '--online', name(token));
  },

  test(plan, { brew }) {
    if (plan.unit) run('node', '--test', ...list('scripts', '.test.mjs'));
    for (const [type, tokens] of [['formula', plan.formulae], ['cask', plan.casks]]) {
      for (const token of tokens) verifyDownloads(type, readFileSync(join(ROOT, packageFile({ type, token })), 'utf8'));
    }
    if (process.platform !== 'linux' || !plan.linux.length || !packages(brew, 'formula installs')) return;
    for (const token of plan.linux) { run('brew', 'install', name(token)); run('brew', 'test', name(token)); }
  },

  'test-macos'(plan, { brew }) {
    if (process.platform !== 'darwin') return console.log('SKIPPED macOS installs: not macOS');
    if (!packages(brew, 'macOS installs')) return;
    for (const token of plan.macos) { run('brew', 'install', name(token)); run('brew', 'test', name(token)); }
    const temp = process.env.RUNNER_TEMP || tmpdir();
    for (const token of plan.casks) {
      // Cask audit needs a macOS host. livecheck_version (and hosting_with_livecheck, which calls
      // it) fails whenever upstream is newer than the tap: publisher state, not a defect here.
      run('brew', 'audit', '--strict', '--online', '--except=livecheck_version,hosting_with_livecheck', '--cask', name(token));
      const apps = mkdtempSync(join(temp, 'apps-'));
      run('brew', 'install', '--cask', `--appdir=${apps}`, name(token));
      const app = plan.apps[token];
      if (!existsSync(join(apps, app))) throw new Error(`${token}: ${app} was not installed`);
      run('brew', 'uninstall', '--cask', name(token));
    }
  },
};

function main(argv) {
  const flags = { brew: argv.includes('--brew') };
  const job = argv.find(arg => Object.hasOwn(steps, arg));
  const at = argv.indexOf('--base');
  const known = arg => ['--brew', '--all', '--base', job].includes(arg);
  const unknown = argv.find((arg, i) => !known(arg) && !(at >= 0 && i === at + 1));
  if (unknown) throw new Error(`unknown argument: ${unknown}`);
  const plan = process.env.PLAN ? JSON.parse(process.env.PLAN) : planFor(argv.includes('--all') || job
    ? { event: 'workflow_dispatch' }
    : { event: 'pull_request', base: at >= 0 ? argv[at + 1] : 'origin/main', worktree: true });
  if (job) return steps[job](plan, flags);
  const wanted = outputs(plan);
  if (wanted.lint) steps.lint(plan, flags);
  if (wanted.test) steps.test(plan, flags);
  if (wanted.test_macos) steps['test-macos'](plan, flags);
  if (!wanted.lint && !wanted.test && !wanted.test_macos) console.log('nothing to check: only docs changed');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(`check: ${error.message}`); process.exitCode = 1; }
}
