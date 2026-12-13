import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { checkRelease } from './check-release-order.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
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
test('guards vibe-kit against removal, downgrade and drift', () => {
  const now = read('Formula/vibe-kit.rb');
  const newer = now.replaceAll('0.5.0', '0.6.0');
  assert.doesNotThrow(() => checkRelease(vibe, now, newer));
  assert.throws(() => checkRelease(vibe, now, null), /removed/);
  assert.throws(() => checkRelease(vibe, newer, now), /older/);
  assert.throws(() => checkRelease(vibe, now, now.replace('3b6ee419', '4b6ee419')), /drift/);
});
test('guards the shards cask against removal, downgrade and drift', () => {
  const now = read('Casks/shards.rb');
  assert.doesNotThrow(() => checkRelease(shards, now, now.replace('"0.5.1"', '"0.5.2"')));
  assert.throws(() => checkRelease(shards, now, null), /removed/);
  assert.throws(() => checkRelease(shards, now.replace('"0.5.1"', '"0.5.2"'), now), /older/);
  assert.throws(() => checkRelease(shards, now, now.replace('814c827f', '914c827f')), /drift/);
});
