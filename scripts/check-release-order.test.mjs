import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkAll, checkRelease } from './check-release-order.mjs';

const read = path => readFileSync(new URL(`./fixtures/packages/${path}`, import.meta.url), 'utf8');
const rproxy = { token: 'rproxy', type: 'formula' }, vibe = { token: 'vibe-kit', type: 'formula' }, shards = { token: 'shards', type: 'cask' };
const targets = ['aarch64-apple-darwin', 'x86_64-apple-darwin', 'aarch64-unknown-linux-gnu', 'x86_64-unknown-linux-gnu'];
const formula = (version, hash = 'a') => targets.map(target => `  url "https://github.com/LennardZuendorf/proxy/releases/download/v${version}/rproxy-${version}-${target}.tar.gz"\n  sha256 "${hash.repeat(64)}"`).join('\n');

test('allows absent formula and initial registration', () => {
  assert.doesNotThrow(() => checkRelease(rproxy, null, null));
  assert.doesNotThrow(() => checkRelease(rproxy, null, formula('1.0.0')));
});
test('compares versions numerically and allows same release', () => {
  assert.doesNotThrow(() => checkRelease(rproxy, formula('1.9.9'), formula('1.10.0')));
  assert.doesNotThrow(() => checkRelease(rproxy, formula('1.10.0'), formula('1.10.0')));
  assert.throws(() => checkRelease(rproxy, formula('1.10.0'), formula('1.9.9')), /older/);
});
test('rejects removal, changed digest and malformed formula', () => {
  assert.throws(() => checkRelease(rproxy, formula('1.2.3'), null), /removed/);
  assert.throws(() => checkRelease(rproxy, formula('1.2.3'), formula('1.2.3', 'b')), /drift/);
  assert.throws(() => checkRelease(rproxy, formula('1.2.3'), 'invalid'), /invalid/);
});
const versionOfFormula = text => text.match(/releases\/download\/v(\d+\.\d+\.\d+)\//)[1];
const versionOfCask = text => text.match(/^\s+version "(\d+\.\d+\.\d+)"/m)[1];
const bumpPatch = version => { const [major, minor, patch] = version.split('.').map(Number); return `${major}.${minor}.${patch + 1}`; };
const driftDigest = text => { const digest = text.match(/[0-9a-f]{64}/)[0]; return text.replace(digest, (digest[0] === 'a' ? 'b' : 'a') + digest.slice(1)); };

test('guards vibe-kit against removal, downgrade and drift', () => {
  const now = read('vibe-kit.rb');
  const newer = now.replaceAll(versionOfFormula(now), bumpPatch(versionOfFormula(now)));
  assert.notEqual(newer, now, 'the fixture must actually move to a newer version');
  assert.doesNotThrow(() => checkRelease(vibe, now, newer));
  assert.throws(() => checkRelease(vibe, now, null), /removed/);
  assert.throws(() => checkRelease(vibe, newer, now), /older/);
  assert.throws(() => checkRelease(vibe, now, driftDigest(now)), /drift/);
});
test('guards the shards cask against removal, downgrade and drift', () => {
  const now = read('shards-cask.rb');
  const version = versionOfCask(now);
  const newer = now.replace(`"${version}"`, `"${bumpPatch(version)}"`);
  assert.notEqual(newer, now, 'the fixture must actually move to a newer version');
  assert.doesNotThrow(() => checkRelease(shards, now, newer));
  assert.throws(() => checkRelease(shards, now, null), /removed/);
  assert.throws(() => checkRelease(shards, newer, now), /older/);
  assert.throws(() => checkRelease(shards, now, driftDigest(now)), /drift/);
});

test('the release check reads the base commit and rejects a removed package', () => {
  const root = mkdtempSync(join(tmpdir(), 'tap-pr-'));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  git('init', '-q');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  mkdirSync(join(root, 'Formula'));
  const rproxy = readFileSync(new URL('./fixtures/packages/rproxy.rb', import.meta.url), 'utf8');
  writeFileSync(join(root, 'Formula/rproxy.rb'), rproxy);
  git('add', '.');
  git('commit', '-qm', 'base');
  const sha = git('rev-parse', 'HEAD');
  const event = join(root, 'event.json');
  writeFileSync(event, JSON.stringify({ pull_request: { base: { sha } } }));
  const pr = { GITHUB_EVENT_NAME: 'pull_request', GITHUB_EVENT_PATH: event };
  const packages = [{ token: 'rproxy', type: 'formula' }];
  assert.doesNotThrow(() => checkAll(root, packages, pr));
  unlinkSync(join(root, 'Formula/rproxy.rb'));
  assert.throws(() => checkAll(root, packages, pr), /removed/);
  writeFileSync(event, JSON.stringify({ pull_request: { base: { sha: '--help' } } }));
  assert.throws(() => checkAll(root, packages, pr), /base commit SHA/);
});

test('outside a pull request the release check compares with the merge base of origin/main', () => {
  const origin = mkdtempSync(join(tmpdir(), 'tap-origin-'));
  const root = mkdtempSync(join(tmpdir(), 'tap-push-'));
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  git(origin, 'init', '-q', '--bare', '-b', 'main');
  git(root, 'init', '-q', '-b', 'main');
  git(root, 'config', 'user.email', 'test@example.com');
  git(root, 'config', 'user.name', 'Test');
  mkdirSync(join(root, 'Formula'));
  writeFileSync(join(root, 'Formula/rproxy.rb'), readFileSync(new URL('./fixtures/packages/rproxy.rb', import.meta.url), 'utf8'));
  git(root, 'add', '.');
  git(root, 'commit', '-qm', 'base');
  git(root, 'remote', 'add', 'origin', origin);
  git(root, 'push', '-q', 'origin', 'main');
  git(root, 'checkout', '-qb', 'topic');
  unlinkSync(join(root, 'Formula/rproxy.rb'));
  assert.throws(() => checkAll(root, [{ token: 'rproxy', type: 'formula' }], {}), /removed/);
});
