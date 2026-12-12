import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileVersion, parseSums, urlShaPairs, validateRendered } from './release-files.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sums = name => parseSums(readFileSync(new URL(`./fixtures/sums/${name}.txt`, import.meta.url), 'utf8'));
const packages = JSON.parse(read('packages.json')).packages;
const rproxy = read('Formula/rproxy.rb'), cli = read('Formula/shards-cli.rb'), cask = read('Casks/shards.rb'), vibe = read('Formula/vibe-kit.rb');
const shards = { project: 'LennardZuendorf/shards', version: '0.5.1', sums: sums('shards-0.5.1'), packages };
const shardsFiles = [{ path: 'Formula/shards-cli.rb', text: cli }, { path: 'Casks/shards.rb', text: cask }];

test('parseSums reads sha256sum lines and rejects malformed ones', () => {
  assert.equal(sums('vibe-0.5.0').get('vibe-0.5.0-aarch64-apple-darwin.tar.gz'), '3b6ee4190abd5a575812ac8924941c6ac79be0afaf4565be5869bb49b536e5eb');
  assert.throws(() => parseSums('nothex  a.tar.gz\n'), /invalid SHA256SUMS/);
  assert.throws(() => parseSums(`${'a'.repeat(64)}  a\n${'b'.repeat(64)}  a\n`), /duplicate/);
});

test('validateRendered accepts the committed files at their own versions', () => {
  validateRendered({ project: 'LennardZuendorf/proxy', version: '0.1.0', files: [{ path: 'Formula/rproxy.rb', text: rproxy }], sums: sums('proxy-0.1.0'), packages });
  validateRendered({ ...shards, files: shardsFiles });
  validateRendered({ project: 'LennardZuendorf/vibe', version: '0.5.0', files: [{ path: 'Formula/vibe-kit.rb', text: vibe }], sums: sums('vibe-0.5.0'), packages });
});

test('validateRendered rejects drift, foreign urls, missing files and a wrong version', () => {
  const proxy = { project: 'LennardZuendorf/proxy', version: '0.1.0', sums: sums('proxy-0.1.0'), packages };
  const changed = rproxy.replace('a663cc45', 'b663cc45');
  assert.throws(() => validateRendered({ ...proxy, files: [{ path: 'Formula/rproxy.rb', text: changed }] }), /sha256 mismatch/);
  const foreign = rproxy.replaceAll('LennardZuendorf/proxy', 'LennardZuendorf/vibe');
  assert.throws(() => validateRendered({ ...proxy, files: [{ path: 'Formula/rproxy.rb', text: foreign }] }), /foreign url/);
  assert.throws(() => validateRendered({ ...shards, files: shardsFiles.slice(0, 1) }), /missing Casks\/shards.rb/);
  assert.throws(() => validateRendered({ ...proxy, version: '0.1.1', files: [{ path: 'Formula/rproxy.rb', text: rproxy }] }), /version/);
  assert.throws(() => validateRendered({ ...proxy, files: [{ path: 'Formula/vibe-kit.rb', text: vibe }] }), /not registered/);
});

test('fileVersion reads formulae and casks and rejects disagreeing urls', () => {
  assert.equal(fileVersion('formula', vibe), '0.5.0');
  assert.equal(fileVersion('cask', cask), '0.5.1');
  assert.throws(() => fileVersion('formula', vibe.replace('v0.5.0/vibe-0.5.0-aarch64-apple', 'v0.5.1/vibe-0.5.1-aarch64-apple')), /disagree/);
  assert.throws(() => fileVersion('formula', 'class X < Formula\nend\n'), /invalid/);
});

test('urlShaPairs expands the committed cask layout', () => {
  const s = sums('shards-0.5.1');
  const base = 'https://github.com/LennardZuendorf/shards/releases/download/v0.5.1/';
  assert.deepEqual(urlShaPairs('cask', cask), ['aarch64-apple-darwin', 'x86_64-apple-darwin'].map(t => ({ url: `${base}Shards-0.5.1-${t}.dmg`, sha256: s.get(`Shards-0.5.1-${t}.dmg`) })));
  assert.equal(urlShaPairs('formula', vibe).length, 4);
});

test('a cask whose sha256 keys differ from its arch keys is rejected', () => {
  assert.throws(() => urlShaPairs('cask', cask.replace('intel: "9b41', 'arm64: "9b41')), /arch keys/);
  assert.throws(() => urlShaPairs('cask', cask.replace('sha256 arm:   "', 'sha256 arm64: "')), /arch keys/);
});

test('validateRendered fails closed on an unregistered project or no files', () => {
  assert.throws(() => validateRendered({ ...shards, project: 'Nope/x', files: [] }), /no packages registered to Nope\/x/);
  assert.throws(() => validateRendered({ ...shards, files: [] }), /no files/);
});

test('a cask url without #{arch} is rejected', () => {
  assert.throws(() => urlShaPairs('cask', cask.replace('-#{arch}.dmg', '.dmg')), /arch/);
});
