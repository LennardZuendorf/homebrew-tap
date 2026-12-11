import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkVersion } from './check-rproxy-version.mjs';

const targets = ['aarch64-apple-darwin', 'x86_64-apple-darwin', 'aarch64-unknown-linux-gnu', 'x86_64-unknown-linux-gnu'];
const formula = (version, hash = 'a') => targets.map(target => `  url "https://github.com/LennardZuendorf/proxy/releases/download/v${version}/rproxy-${version}-${target}.tar.gz"\n  sha256 "${hash.repeat(64)}"`).join('\n');

test('allows absent formula and initial registration', () => {
  assert.doesNotThrow(() => checkVersion(null, null));
  assert.doesNotThrow(() => checkVersion(null, formula('1.0.0')));
});
test('compares versions numerically and allows same release', () => {
  assert.doesNotThrow(() => checkVersion(formula('1.9.9'), formula('1.10.0')));
  assert.doesNotThrow(() => checkVersion(formula('1.10.0'), formula('1.10.0')));
  assert.throws(() => checkVersion(formula('1.10.0'), formula('1.9.9')), /older/);
});
test('rejects removal, changed digest and malformed formula', () => {
  assert.throws(() => checkVersion(formula('1.2.3'), null), /removed/);
  assert.throws(() => checkVersion(formula('1.2.3'), formula('1.2.3', 'b')), /drift/);
  assert.throws(() => checkVersion(formula('1.2.3'), 'invalid'), /invalid/);
});
