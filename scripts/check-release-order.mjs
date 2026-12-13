#!/usr/bin/env node
// Compare the checked-out candidate with its base commit for every registered package.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { fileVersion, packageFile, urlShaPairs } from './release-files.mjs';


function release(pkg, text) {
  return { version: fileVersion(pkg.type, text), pairs: new Map(urlShaPairs(pkg.type, text).map(({ url, sha256 }) => [url, sha256])) };
}

export function checkRelease(pkg, base, candidate) {
  if (base === null && candidate === null) return;
  if (candidate === null) throw new Error(`${pkg.token} was removed`);
  const next = release(pkg, candidate);
  if (base === null) return;
  const old = release(pkg, base);
  const a = next.version.split('.').map(BigInt), b = old.version.split('.').map(BigInt);
  const comparison = a.findIndex((value, i) => value !== b[i]);
  if (comparison !== -1 && a[comparison] < b[comparison]) throw new Error(`${pkg.token} version is older than base`);
  if (comparison === -1 && [...old.pairs].some(([url, sha]) => next.pairs.get(url) !== sha)) throw new Error(`same-version ${pkg.token} asset drift`);
}

function git(root, args, extra = {}) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...extra });
}

function baseCommit(root, env) {
  if (env.GITHUB_EVENT_NAME === 'pull_request') {
    const base = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'))?.pull_request?.base?.sha;
    if (typeof base !== 'string' || !/^[0-9a-f]{40}$/.test(base)) throw new Error('expected a base commit SHA');
    try { git(root, ['cat-file', '-e', `${base}^{commit}`]); }
    catch {
      git(root, ['-c', 'credential.helper=', '-c', 'http.extraHeader=', 'fetch', '--no-tags', '--depth=1', 'https://github.com/LennardZuendorf/homebrew-tap.git', base], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
      git(root, ['cat-file', '-e', `${base}^{commit}`]);
    }
    return base;
  }
  const mergeBase = () => git(root, ['merge-base', 'HEAD', 'origin/main']).trim();
  try { return mergeBase(); }
  catch {
    try {
      git(root, ['fetch', '--no-tags', '--depth=50', 'origin', '+main:refs/remotes/origin/main'], { env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
      return mergeBase();
    } catch { throw new Error('cannot find a merge base with origin/main'); }
  }
}

export function checkAll(root, packages, env = process.env) {
  const base = baseCommit(root, env);
  for (const pkg of packages) {
    const path = packageFile(pkg);
    const listed = git(root, ['ls-tree', '--name-only', base, '--', path]).trim();
    const previous = listed === path ? git(root, ['show', `${base}:${path}`]) : null;
    const candidatePath = join(root, path);
    checkRelease(pkg, previous, existsSync(candidatePath) ? readFileSync(candidatePath, 'utf8') : null);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const { packages } = JSON.parse(readFileSync('packages.json', 'utf8'));
    checkAll(process.cwd(), packages, {});
    console.log('releases do not regress');
  } catch (error) {
    console.error(`release order check: ${error.message}`);
    process.exitCode = 1;
  }
}
