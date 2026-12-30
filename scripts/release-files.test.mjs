import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileVersion, parseSums, urlShaPairs, validateRendered } from './release-files.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sums = name => parseSums(readFileSync(new URL(`./fixtures/sums/${name}.txt`, import.meta.url), 'utf8'));
const packages = JSON.parse(read('packages.json')).packages;
// Frozen copies of rendered files with the SHA256SUMS they came from. They never follow a release:
// the live Formula/ and Casks/ are checked against the real downloads by ci.yml's `test` job
// and by `publish.mjs validate` at render time, so this suite cannot go red because a product shipped.
const fixture = name => readFileSync(new URL(`./fixtures/packages/${name}.rb`, import.meta.url), 'utf8');
const rproxy = fixture('rproxy'), cli = fixture('shards-cli'), cask = fixture('shards-cask'), vibe = fixture('vibe-kit');
const vibeVersion = '0.6.3', caskVersion = '0.5.1', proxyVersion = '0.2.0';
const bumpPatch = version => { const [major, minor, patch] = version.split('.').map(Number); return `${major}.${minor}.${patch + 1}`; };
const driftDigest = text => { const digest = text.match(/[0-9a-f]{64}/)[0]; return text.replace(digest, (digest[0] === 'a' ? 'b' : 'a') + digest.slice(1)); };
// The frozen Proxy 0.2.0 release predates the cask.
const proxy = {
  project: 'LennardZuendorf/proxy', version: proxyVersion, sums: sums(`proxy-${proxyVersion}`),
  packages: packages.filter(pkg => pkg.token === 'rproxy'),
};
const proxyFiles = [{ path: 'Formula/rproxy.rb', text: rproxy }];
const shards = { project: 'LennardZuendorf/shards', version: caskVersion, sums: sums(`shards-${caskVersion}`), packages };
const shardsFiles = [{ path: 'Formula/shards-cli.rb', text: cli }, { path: 'Casks/shards.rb', text: cask }];

test('parseSums reads sha256sum lines and rejects malformed ones', () => {
  assert.equal(sums('vibe-0.5.0').get('vibe-0.5.0-aarch64-apple-darwin.tar.gz'), '3b6ee4190abd5a575812ac8924941c6ac79be0afaf4565be5869bb49b536e5eb');
  assert.throws(() => parseSums('nothex  a.tar.gz\n'), /invalid SHA256SUMS/);
  assert.throws(() => parseSums(`${'a'.repeat(64)}  a\n${'b'.repeat(64)}  a\n`), /duplicate/);
});

test('validateRendered accepts the fixture files at their own versions', () => {
  validateRendered({ ...proxy, files: proxyFiles });
  validateRendered({ ...shards, files: shardsFiles });
  validateRendered({ project: 'LennardZuendorf/vibe', version: vibeVersion, files: [{ path: 'Formula/vibe-kit.rb', text: vibe }], sums: sums(`vibe-${vibeVersion}`), packages });
});

test('validateRendered rejects drift, foreign urls, missing files and a wrong version', () => {
  const changed = driftDigest(rproxy);
  assert.throws(() => validateRendered({ ...proxy, files: [{ path: 'Formula/rproxy.rb', text: changed }] }), /sha256 mismatch/);
  const foreign = rproxy.replaceAll('LennardZuendorf/proxy', 'LennardZuendorf/vibe');
  assert.throws(() => validateRendered({ ...proxy, files: [{ path: 'Formula/rproxy.rb', text: foreign }] }), /foreign url/);
  assert.throws(() => validateRendered({ ...shards, files: shardsFiles.slice(0, 1) }), /missing Casks\/shards.rb/);
  assert.throws(() => validateRendered({ ...proxy, packages, files: proxyFiles }), /missing Casks\/rproxy-ui.rb/);
  assert.throws(() => validateRendered({ ...proxy, version: '0.1.1', files: [{ path: 'Formula/rproxy.rb', text: rproxy }] }), /version/);
  assert.throws(() => validateRendered({ ...proxy, files: [{ path: 'Formula/vibe-kit.rb', text: vibe }] }), /not registered/);
});

test('fileVersion reads formulae and casks and rejects disagreeing urls', () => {
  assert.equal(fileVersion('formula', vibe), vibeVersion);
  assert.equal(fileVersion('cask', cask), caskVersion);
  assert.throws(() => fileVersion('formula', vibe.replace(`download/v${vibeVersion}/`, `download/v${bumpPatch(vibeVersion)}/`)), /disagree/);
  assert.throws(() => fileVersion('formula', 'class X < Formula\nend\n'), /invalid/);
});

test('urlShaPairs expands the committed cask layout', () => {
  const s = sums(`shards-${caskVersion}`);
  const base = `https://github.com/LennardZuendorf/shards/releases/download/v${caskVersion}/`;
  assert.deepEqual(urlShaPairs('cask', cask), ['aarch64-apple-darwin', 'x86_64-apple-darwin'].map(t => ({ url: `${base}Shards-${caskVersion}-${t}.dmg`, sha256: s.get(`Shards-${caskVersion}-${t}.dmg`) })));
  assert.equal(urlShaPairs('formula', vibe).length, 4);
});

test('a single-asset cask validates the published URL and checksum', () => {
  const project = 'LennardZuendorf/proxy', version = '0.7.1';
  const asset = 'rproxy-ui-0.7.1-aarch64-apple-darwin.dmg', sha256 = 'a'.repeat(64);
  const text = `cask "rproxy-ui" do
  version "${version}"
  sha256 "${sha256}"
  url "https://github.com/${project}/releases/download/v#{version}/rproxy-ui-#{version}-aarch64-apple-darwin.dmg"
  depends_on arch: :arm64
end`;
  const input = {
    project, version, files: [{ path: 'Casks/rproxy-ui.rb', text }],
    sums: parseSums(`${sha256}  ${asset}\n`),
    packages: packages.filter(pkg => pkg.token === 'rproxy-ui'),
  };
  validateRendered(input);
  assert.throws(() => validateRendered({ ...input, sums: parseSums(`${'b'.repeat(64)}  ${asset}\n`) }), /sha256 mismatch/);
  assert.throws(() => urlShaPairs('cask', text.replace('aarch64-apple-darwin.dmg', '#{arch}.dmg')), /arch/);
  assert.throws(() => urlShaPairs('cask', text.replace('  depends_on arch:', '  arch arm: "arm64", intel: "x86_64"\n  depends_on arch:')), /arch/);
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
