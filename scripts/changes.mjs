#!/usr/bin/env node
// Decides what CI and `task check` run for a set of changed files. The rules name what may be
// skipped; anything they do not know runs everything. Node built-ins and git only.
//
//   changes.mjs          print the plan; in Actions also write it to $GITHUB_OUTPUT
//   changes.mjs gate     the `ci` job: fail unless every job in $NEEDS did what the plan asked
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { packageFile, parseRegistry, pendingProjects } from './check-tap.mjs';

// Prose no check reads.
const DOCS = /^((README|AGENTS|CLAUDE)\.md|LICENSE|docs\/.+\.md)$/;
const PACKAGE = /^(Formula|Casks)\/[^/]+\.rb$/;
// Tests and frozen fixtures cannot change what a package installs.
const TESTS = /^scripts\/([^/]+\.test\.mjs|fixtures\/.+)$/;

// `files` is [{ status, path }], or null when there is nothing trustworthy to compare with.
export function detect({ files, event, root, registry }) {
  const pending = pendingProjects(root, registry);
  const live = registry.packages.filter(pkg => !pending.has(pkg.project) && existsSync(join(root, packageFile(pkg))));
  const known = files?.length ? files : null;
  const manual = event === 'workflow_dispatch' || event === 'schedule';

  let lint = false, unit = false, all = !known || manual;
  const touched = new Set();
  for (const { path } of known ?? []) {
    if (DOCS.test(path)) continue;
    lint = true;
    if (PACKAGE.test(path)) touched.add(path);
    else if (TESTS.test(path)) unit = true;
    else all = true;
  }
  const selected = all ? live : live.filter(pkg => touched.has(packageFile(pkg)));
  const tokens = (list, type, platform) => list.filter(pkg => pkg.type === type && (!platform || pkg.platforms.includes(platform))).map(pkg => pkg.token);

  // A push to main was verified on its pull request: it only installs what it published.
  const verify = event !== 'push';
  const published = event === 'push' || manual;
  const added = new Set((known ?? []).filter(file => file.status !== 'D').map(file => file.path));
  const publicList = !published ? [] : !known || manual ? live : live.filter(pkg => added.has(packageFile(pkg)));

  return {
    lint: verify && (all || lint),
    unit: verify && (all || unit),
    formulae: verify ? tokens(selected, 'formula') : [],
    linux: verify ? tokens(selected, 'formula', 'linux') : [],
    macos: verify ? tokens(selected, 'formula', 'macos') : [],
    casks: verify ? tokens(selected, 'cask') : [],
    apps: Object.fromEntries(live.filter(pkg => pkg.type === 'cask').map(pkg => [pkg.token, pkg.app])),
    publicFormulae: tokens(publicList, 'formula'),
    publicLinux: tokens(publicList, 'formula', 'linux'),
    publicCasks: tokens(publicList, 'cask'),
  };
}

export function outputs(plan) {
  return {
    lint: plan.lint,
    test: plan.unit || plan.formulae.length + plan.casks.length > 0,
    test_macos: plan.macos.length + plan.casks.length > 0,
    public_formulae: JSON.stringify(plan.publicFormulae),
    public_linux: JSON.stringify(plan.publicLinux),
    public_casks: JSON.stringify(plan.publicCasks),
    plan: JSON.stringify(plan),
  };
}

// A job may be skipped only when `changes` said there was nothing for it to do.
export function gate(needs) {
  const planned = needs.changes?.outputs ?? {};
  const wanted = {
    changes: true,
    lint: planned.lint === 'true',
    test: planned.test === 'true',
    'test-macos': planned.test_macos === 'true',
    'public-formulae': planned.public_formulae !== '[]',
    'public-casks': planned.public_casks !== '[]',
  };
  const problems = [];
  for (const job of new Set([...Object.keys(wanted), ...Object.keys(needs)])) {
    const result = needs[job]?.result;
    if (result === 'success' || (result === 'skipped' && wanted[job] === false)) continue;
    problems.push(`${job}: ${result ?? 'missing'}`);
  }
  return problems;
}

const git = (root, ...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });

// Changed files since the merge base, both sides of a rename included. Locally the working
// tree counts too. Null when the comparison cannot be made.
export function changedFiles(root, base, { worktree = false } = {}) {
  if (!base || /^0+$/.test(base)) return null;
  try {
    const from = git(root, 'merge-base', '--end-of-options', base, 'HEAD').trim();
    const diff = git(root, 'diff', '--name-status', '--no-renames', '-z', from, ...(worktree ? [] : ['HEAD'])).split('\0');
    const files = [];
    for (let i = 0; i + 1 < diff.length; i += 2) files.push({ status: diff[i], path: diff[i + 1] });
    if (worktree) {
      for (const path of git(root, 'ls-files', '--others', '--exclude-standard', '-z').split('\0').filter(Boolean)) files.push({ status: 'A', path });
    }
    return files;
  } catch { return null; }
}

export const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

export function planFor({ root = ROOT, event, base, worktree }) {
  const registry = parseRegistry(readFileSync(join(root, 'packages.json'), 'utf8'));
  return detect({ files: changedFiles(root, base, { worktree }), event, root, registry });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv[2] === 'gate') {
    const needs = JSON.parse(process.env.NEEDS);
    for (const [job, { result }] of Object.entries(needs)) console.log(`${job}: ${result}`);
    const problems = gate(needs);
    for (const problem of problems) console.error(`ci: ${problem}`);
    if (problems.length) process.exitCode = 1;
  } else {
    const local = !process.env.GITHUB_EVENT_NAME;
    const plan = planFor({ event: process.env.GITHUB_EVENT_NAME, base: process.env.BASE || (local ? 'origin/main' : ''), worktree: local });
    const lines = Object.entries(outputs(plan)).map(([key, value]) => `${key}=${value}`).join('\n');
    console.log(lines);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines}\n`);
  }
}
