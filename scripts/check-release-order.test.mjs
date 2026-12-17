import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkRelease } from './check-release-order.mjs';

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
