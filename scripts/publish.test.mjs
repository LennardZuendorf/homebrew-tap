import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assetDrift, branchFor, exitCodeFor, isLegacyHead, planAll, upToDate } from './publish.mjs';
import { parseSums } from './release-files.mjs';

const pkgs = [
  { token: 'shards-cli', type: 'formula', project: 'LennardZuendorf/shards' },
  { token: 'shards', type: 'cask', project: 'LennardZuendorf/shards' },
  { token: 'vibe-kit', type: 'formula', project: 'LennardZuendorf/vibe' },
];
const rel = tag => ({ tag_name: tag });
const plan = (latest, current, extra) => planAll({ packages: pkgs, latest: new Map(latest), current: new Map(current), ...extra });
const cur = [['shards-cli', '0.5.0'], ['shards', '0.5.0'], ['vibe-kit', '0.5.0']];
const byProject = results => Object.fromEntries(results.map(result => [result.project.split('/')[1], result]));

test('planAll renders newer, and closes equal or older releases', () => {
  const result = byProject(plan([['LennardZuendorf/vibe', rel('v0.6.1')], ['LennardZuendorf/shards', rel('v0.5.0')]], cur));
  assert.deepEqual(result.vibe, { project: 'LennardZuendorf/vibe', action: 'render', version: '0.6.1' });
  assert.deepEqual(result.shards, { project: 'LennardZuendorf/shards', action: 'close', version: '0.5.0' });
  const older = byProject(plan([['LennardZuendorf/vibe', rel('v0.4.0')], ['LennardZuendorf/shards', rel('v0.5.0')]], cur));
  assert.equal(older.vibe.action, 'close');
  assert.equal(older.vibe.reason, 'tap is newer');
});

test('planAll compares versions numerically', () => {
  const result = byProject(plan([['LennardZuendorf/vibe', rel('v0.10.0')], ['LennardZuendorf/shards', rel('v0.5.0')]], cur));
  assert.equal(result.vibe.action, 'render');
});

test('planAll errors when packages of one project disagree', () => {
  const result = byProject(plan([['LennardZuendorf/vibe', rel('v0.5.0')], ['LennardZuendorf/shards', rel('v0.5.1')]],
    [['shards-cli', '0.5.1'], ['shards', '0.5.0'], ['vibe-kit', '0.5.0']]));
  assert.equal(result.shards.action, 'error');
  assert.match(result.shards.reason, /disagree/);
});

test('planAll errors on a missing release, a prerelease tag and a missing current version', () => {
  const result = byProject(plan([['LennardZuendorf/vibe', null], ['LennardZuendorf/shards', rel('v1.0.0-rc.1')]], cur));
  assert.equal(result.vibe.action, 'error');
  assert.equal(result.shards.action, 'error');
  const missing = byProject(plan([['LennardZuendorf/vibe', rel('v0.6.0')], ['LennardZuendorf/shards', rel('v0.5.0')]], [['shards-cli', '0.5.0'], ['vibe-kit', '0.5.0']]));
  assert.equal(missing.shards.action, 'error');
  assert.match(missing.shards.reason, /no current version for shards$/);
});

test('a project with no files yet waits for its first stable release, then renders', () => {
  const others = [['shards-cli', '0.5.0'], ['shards', '0.5.0']];
  const waiting = byProject(plan([['LennardZuendorf/vibe', null], ['LennardZuendorf/shards', rel('v0.5.0')]], others));
  assert.deepEqual(waiting.vibe, { project: 'LennardZuendorf/vibe', action: 'skip', reason: 'pending first stable release' });
  assert.equal(exitCodeFor(Object.values(waiting)), 0);
  const first = byProject(plan([['LennardZuendorf/vibe', rel('v0.2.0')], ['LennardZuendorf/shards', rel('v0.5.0')]], others));
  assert.deepEqual(first.vibe, { project: 'LennardZuendorf/vibe', action: 'render', version: '0.2.0' });
  const pre = byProject(plan([['LennardZuendorf/vibe', rel('v0.2.0-rc.1')], ['LennardZuendorf/shards', rel('v0.5.0')]], others));
  assert.equal(pre.vibe.action, 'error');
});

test('planAll ignores the dispatch label', () => {
  const latest = [['LennardZuendorf/vibe', rel('v0.6.1')], ['LennardZuendorf/shards', rel('v0.5.0')]];
  assert.deepEqual(plan(latest, cur), plan(latest, cur, { label: 'LennardZuendorf/shards' }));
});

test('exitCodeFor fails only when a project errored', () => {
  assert.equal(exitCodeFor([{ action: 'render' }, { action: 'close' }, { action: 'close' }]), 0);
  assert.equal(exitCodeFor([{ action: 'render' }, { action: 'error' }]), 1);
  assert.equal(exitCodeFor([]), 0);
});

test('branchFor names the branch after the repository', () => {
  assert.equal(branchFor('LennardZuendorf/shards'), 'publish/shards');
});

test('isLegacyHead matches retired release and hand-opened heads only', () => {
  const packages = JSON.parse(readFileSync(new URL('../packages.json', import.meta.url), 'utf8')).packages;
  assert.equal(isLegacyHead('release/shards-0.5.1', 'LennardZuendorf/shards', packages), true);
  assert.equal(isLegacyHead('release/rproxy-0.1.0', 'LennardZuendorf/proxy', packages), true);
  assert.equal(isLegacyHead('vibe-kit-0.6.1', 'LennardZuendorf/vibe', packages), true);
  assert.equal(isLegacyHead('claude/foo', 'LennardZuendorf/vibe', packages), false);
  assert.equal(isLegacyHead('publish/vibe', 'LennardZuendorf/vibe', packages), false);
});

const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd, encoding: 'utf8' }).trim();
function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'publish-'));
  git(dir, 'init', '-q', '-b', 'main');
  writeFileSync(join(dir, 'a.txt'), 'a\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'one');
  return dir;
}
function candidate(dir, name, text) {
  git(dir, 'checkout', '-q', '-B', name, 'main');
  mkdirSync(join(dir, 'Formula'), { recursive: true });
  writeFileSync(join(dir, 'Formula/x.rb'), text);
  git(dir, 'add', '-A');
  return git(dir, 'write-tree');
}

test('upToDate needs the same tree and the current main as parent', () => {
  const dir = repo();
  const tree = candidate(dir, 'publish/x', 'v1\n');
  git(dir, 'commit', '-q', '-m', 'release');
  git(dir, 'checkout', '-q', 'main');
  assert.equal(upToDate('publish/x', 'main', tree, dir), true);
  assert.equal(upToDate('publish/missing', 'main', tree, dir), false);
  const other = candidate(dir, 'scratch', 'v2\n');
  assert.equal(upToDate('publish/x', 'main', other, dir), false);
});

test('upToDate rejects an identical tree on a stale parent', () => {
  const dir = repo();
  const tree = candidate(dir, 'publish/x', 'v1\n');
  git(dir, 'commit', '-q', '-m', 'release');
  git(dir, 'checkout', '-q', 'main');
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'main moved');
  assert.equal(upToDate('publish/x', 'main', tree, dir), false);
});
const fixture = name => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8');
const vibePkg = [{ token: 'vibe-kit', type: 'formula', project: 'LennardZuendorf/vibe' }];

test('assetDrift is empty when the tap pins exactly what the release serves', () => {
  const texts = new Map([['vibe-kit', fixture('packages/vibe-kit.rb')]]);
  assert.deepEqual(assetDrift({ packages: vibePkg, project: 'LennardZuendorf/vibe', texts, sums: parseSums(fixture('sums/vibe-0.6.3.txt')) }), []);
});

test('assetDrift names every asset that was replaced or dropped under the same version', () => {
  const texts = new Map([['vibe-kit', fixture('packages/vibe-kit.rb')]]);
  const sums = parseSums(fixture('sums/vibe-0.6.3.txt'));
  sums.set('vibe-0.6.3-x86_64-unknown-linux-musl.tar.gz', 'f'.repeat(64));
  sums.delete('vibe-0.6.3-aarch64-apple-darwin.tar.gz');
  assert.deepEqual(assetDrift({ packages: vibePkg, project: 'LennardZuendorf/vibe', texts, sums }), [
    'vibe-kit: vibe-0.6.3-aarch64-apple-darwin.tar.gz is missing from SHA256SUMS',
    'vibe-kit: vibe-0.6.3-x86_64-unknown-linux-musl.tar.gz is served with a different sha256',
  ]);
});

test('assetDrift checks every package of the project, casks included', () => {
  const shardsPkgs = [{ token: 'shards-cli', type: 'formula', project: 'LennardZuendorf/shards' }, { token: 'shards', type: 'cask', project: 'LennardZuendorf/shards' }];
  const texts = new Map([['shards-cli', fixture('packages/shards-cli.rb')], ['shards', fixture('packages/shards-cask.rb')]]);
  const sums = parseSums(fixture('sums/shards-0.5.1.txt'));
  assert.deepEqual(assetDrift({ packages: shardsPkgs, project: 'LennardZuendorf/shards', texts, sums }), []);
  sums.set('Shards-0.5.1-x86_64-apple-darwin.dmg', '0'.repeat(64));
  assert.deepEqual(assetDrift({ packages: shardsPkgs, project: 'LennardZuendorf/shards', texts, sums }), ['shards: Shards-0.5.1-x86_64-apple-darwin.dmg is served with a different sha256']);
});
