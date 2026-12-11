#!/usr/bin/env node
// Compare the checked-out PR merge candidate with its base commit.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const path = 'Formula/rproxy.rb';
const targets = new Set(['aarch64-apple-darwin', 'x86_64-apple-darwin', 'aarch64-unknown-linux-gnu', 'x86_64-unknown-linux-gnu']);

function release(text) {
  const pairs = [...text.matchAll(/^\s*url "([^"\n]+)"\s*\n\s*sha256 "([0-9a-f]{64})"\s*$/gm)];
  const assets = new Map();
  let version;
  for (const [, url, digest] of pairs) {
    const match = url.match(/^https:\/\/github\.com\/LennardZuendorf\/proxy\/releases\/download\/v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))\/rproxy-\1-([a-z0-9_-]+)\.tar\.gz$/);
    if (!match || !targets.has(match[2]) || assets.has(match[2]) || (version && version !== match[1])) throw new Error('invalid rproxy formula assets');
    version = match[1];
    assets.set(match[2], `${url} ${digest}`);
  }
  if (assets.size !== 4 || pairs.length !== 4 || [...text.matchAll(/^\s*(?:url|sha256)\s+/gm)].length !== 8) throw new Error('invalid rproxy formula assets');
  return { version, assets };
}

export function checkVersion(base, candidate) {
  if (base === null && candidate === null) return;
  if (candidate === null) throw new Error('rproxy formula was removed');
  const next = release(candidate);
  if (base === null) return;
  const old = release(base);
  const a = next.version.split('.').map(BigInt), b = old.version.split('.').map(BigInt);
  const comparison = a.findIndex((value, i) => value !== b[i]);
  if (comparison !== -1 && a[comparison] < b[comparison]) throw new Error('rproxy version is older than base');
  if (comparison === -1 && [...old.assets].some(([target, value]) => next.assets.get(target) !== value)) throw new Error('same-version rproxy asset drift');
}

export function checkPullRequest(root, env = process.env) {
  if (env.GITHUB_EVENT_NAME !== 'pull_request') return;
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8'));
  const base = event?.pull_request?.base?.sha;
  if (typeof base !== 'string' || !/^[0-9a-f]{40}$/.test(base)) throw new Error('expected a base commit SHA');
  const options = { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] };
  try {
    execFileSync('git', ['cat-file', '-e', `${base}^{commit}`], options);
  } catch {
    execFileSync('git', ['-c', 'credential.helper=', '-c', 'http.extraHeader=', 'fetch', '--no-tags', '--depth=1', 'https://github.com/LennardZuendorf/homebrew-tap.git', base], {
      ...options, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
    });
    execFileSync('git', ['cat-file', '-e', `${base}^{commit}`], options);
  }
  const listed = execFileSync('git', ['ls-tree', '--name-only', base, '--', path], options).trim();
  const previous = listed === path ? execFileSync('git', ['show', `${base}:${path}`], options) : null;
  const candidatePath = join(root, path);
  checkVersion(previous, existsSync(candidatePath) ? readFileSync(candidatePath, 'utf8') : null);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const base = process.argv[2];
    if (!base || !/^[0-9a-f]{40,64}$/.test(base)) throw new Error('expected a base commit SHA');
    const listed = execFileSync('git', ['ls-tree', '--name-only', base, '--', path], { encoding: 'utf8' }).trim();
    const previous = listed === path ? execFileSync('git', ['show', `${base}:${path}`], { encoding: 'utf8' }) : null;
    checkVersion(previous, existsSync(path) ? readFileSync(path, 'utf8') : null);
    console.log('rproxy release does not regress');
  } catch (error) {
    console.error(`rproxy version check: ${error.message}`);
    process.exitCode = 1;
  }
}
