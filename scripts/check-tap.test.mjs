import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { layoutProblems, matrix, parseRegistry } from './check-tap.mjs';

const registry = {
  schema_version: 1,
  tap: 'LennardZuendorf/tap',
  packages: [
    { token: 'shards-cli', type: 'formula', project: 'LennardZuendorf/shards', platforms: ['macos'] },
    { token: 'shards', type: 'cask', project: 'LennardZuendorf/shards', platforms: ['macos'], app: 'Shards.app' },
    { token: 'vibe-kit', type: 'formula', project: 'LennardZuendorf/vibe', platforms: ['macos', 'linux'] },
  ],
};
const text = value => JSON.stringify(value);
const formula = (name, project) => `class X < Formula\n  homepage "https://github.com/${project}"\nend\n`;

function tap(files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'tap-check-'));
  mkdirSync(join(root, 'Formula'), { recursive: true });
  mkdirSync(join(root, 'Casks'), { recursive: true });
  const all = {
    'Formula/shards-cli.rb': formula('shards-cli', 'LennardZuendorf/shards'),
    'Casks/shards.rb': formula('shards', 'LennardZuendorf/shards'),
    'Formula/vibe-kit.rb': formula('vibe-kit', 'LennardZuendorf/vibe'),
    ...files,
  };
  for (const [path, body] of Object.entries(all)) writeFileSync(join(root, path), body);
  writeFileSync(join(root, 'README.md'), 'tap\n');
  return root;
}

test('a well-formed registry parses', () => {
  assert.equal(parseRegistry(text(registry)).packages.length, 3);
});

test('registry rejects unknown keys, bad types and duplicate tokens', () => {
  assert.throws(() => parseRegistry(text({ ...registry, extra: 1 })), /unknown key extra/);
  assert.throws(() => parseRegistry(text({ ...registry, packages: [{ ...registry.packages[0], type: 'tap' }] })), /unknown type/);
  assert.throws(() => parseRegistry(text({ ...registry, packages: [registry.packages[0], { ...registry.packages[0], type: 'cask', app: 'A.app' }] })), /duplicate token/);
});

test('a cask needs an app name and macOS only', () => {
  const cask = { ...registry.packages[1] };
  assert.throws(() => parseRegistry(text({ ...registry, packages: [{ ...cask, app: undefined }] })), /needs an app name/);
  assert.throws(() => parseRegistry(text({ ...registry, packages: [{ ...cask, platforms: ['linux'] }] })), /macOS only/);
});

test('a formula may not declare an app', () => {
  assert.throws(() => parseRegistry(text({ ...registry, packages: [{ ...registry.packages[0], app: 'X.app' }] })), /app is only for casks/);
});

test('a conforming tap has no layout problems', () => {
  assert.deepEqual(layoutProblems(tap(), parseRegistry(text(registry))), []);
});

test('an unregistered formula is reported, so a project cannot add silently', () => {
  const root = tap({ 'Formula/other.rb': formula('other', 'LennardZuendorf/other') });
  assert.deepEqual(layoutProblems(root, parseRegistry(text(registry))), ['unregistered file: Formula/other.rb']);
});

test('a project file at the tap root is a stray entry', () => {
  const root = tap();
  writeFileSync(join(root, 'README.vibe.md'), 'x');
  assert.deepEqual(layoutProblems(root, parseRegistry(text(registry))), ['stray top-level entry: README.vibe.md']);
});

test('a registered package without its file is reported', () => {
  const root = tap();
  assert.deepEqual(layoutProblems(root, parseRegistry(text({ ...registry, packages: [...registry.packages, { token: 'ghost', type: 'formula', project: 'LennardZuendorf/ghost', platforms: ['macos'] }] }))), ['registered package has no file: Formula/ghost.rb']);
});

test('a formula whose homepage names another project is refused', () => {
  const root = tap({ 'Formula/vibe-kit.rb': formula('vibe-kit', 'LennardZuendorf/somebody-else') });
  assert.deepEqual(layoutProblems(root, parseRegistry(text(registry))), ['Formula/vibe-kit.rb: homepage must name LennardZuendorf/vibe']);
});

test('the install matrix runs casks only on macOS and formulae on every platform', () => {
  const { include } = matrix(parseRegistry(text(registry)));
  const runners = token => include.filter(entry => entry.token === token).map(entry => entry.runner).sort();
  assert.deepEqual(runners('shards'), ['macos-15', 'macos-15-intel']);
  assert.deepEqual(runners('shards-cli'), ['macos-15', 'macos-15-intel']);
  assert.deepEqual(runners('vibe-kit'), ['macos-15', 'macos-15-intel', 'ubuntu-24.04']);
  assert.equal(include.find(entry => entry.token === 'shards').app, 'Shards.app');
  assert.equal(include.find(entry => entry.token === 'vibe-kit').app, '');
});

import './check-rproxy-version.test.mjs';
import { checkPullRequest } from './check-rproxy-version.mjs';
import { execFileSync } from 'node:child_process';

test('PR check reads the base commit and rejects a removed rproxy formula', () => {
  const root = mkdtempSync(join(tmpdir(), 'tap-pr-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  mkdirSync(join(root, 'Formula'));
  writeFileSync(join(root, 'Formula/rproxy.rb'), 'base formula');
  git('add', '.');
  git('commit', '-qm', 'base');
  const sha = git('rev-parse', 'HEAD');
  const event = join(root, 'event.json');
  writeFileSync(event, JSON.stringify({ pull_request: { base: { sha } } }));
  execFileSync('rm', [join(root, 'Formula/rproxy.rb')]);
  assert.throws(() => checkPullRequest(root, { GITHUB_EVENT_NAME: 'pull_request', GITHUB_EVENT_PATH: event }), /removed/);
  assert.doesNotThrow(() => checkPullRequest(root, { GITHUB_EVENT_NAME: 'push' }));
  writeFileSync(event, JSON.stringify({ pull_request: { base: { sha: '--help' } } }));
  assert.throws(() => checkPullRequest(root, { GITHUB_EVENT_NAME: 'pull_request', GITHUB_EVENT_PATH: event }), /base commit SHA/);
});
