import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { layoutProblems, parseRegistry, pendingProjects } from './check-tap.mjs';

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

test('a registered package without its file is reported when its project has other files', () => {
  const root = tap();
  assert.deepEqual(layoutProblems(root, parseRegistry(text({ ...registry, packages: [...registry.packages, { token: 'ghost', type: 'formula', project: 'LennardZuendorf/vibe', platforms: ['macos'] }] }))), ['registered package has no file: Formula/ghost.rb']);
});

test('a project with no files at all is pending, not missing', () => {
  const root = tap();
  const withPending = parseRegistry(text({ ...registry, packages: [...registry.packages, { token: 'mesh', type: 'formula', project: 'LennardZuendorf/mesh', platforms: ['macos', 'linux'] }] }));
  assert.deepEqual(layoutProblems(root, withPending), []);
  const pending = pendingProjects(root, withPending);
  assert.deepEqual([...pending], ['LennardZuendorf/mesh']);
});

test('one missing file of a project that has others is still reported', () => {
  const root = tap();
  unlinkSync(join(root, 'Casks/shards.rb'));
  assert.deepEqual(layoutProblems(root, parseRegistry(text(registry))), ['registered package has no file: Casks/shards.rb']);
});

test('a formula whose homepage names another project is refused', () => {
  const root = tap({ 'Formula/vibe-kit.rb': formula('vibe-kit', 'LennardZuendorf/somebody-else') });
  assert.deepEqual(layoutProblems(root, parseRegistry(text(registry))), ['Formula/vibe-kit.rb: homepage must name LennardZuendorf/vibe']);
});
