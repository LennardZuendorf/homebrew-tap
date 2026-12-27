import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, renameSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changedFiles, detect, gate, outputs } from './changes.mjs';

const registry = {
  packages: [
    { token: 'cli', type: 'formula', project: 'o/app', platforms: ['macos', 'linux'] },
    { token: 'app', type: 'cask', project: 'o/app', platforms: ['macos'], app: 'A.app' },
    { token: 'maconly', type: 'formula', project: 'o/mac', platforms: ['macos'] },
    { token: 'soon', type: 'formula', project: 'o/soon', platforms: ['macos', 'linux'] },
  ],
};
const root = mkdtempSync(join(tmpdir(), 'tap-changes-'));
for (const file of ['Formula/cli.rb', 'Casks/app.rb', 'Formula/maconly.rb']) {
  mkdirSync(join(root, file, '..'), { recursive: true });
  writeFileSync(join(root, file), '');
}

const run = (paths, event = 'pull_request') => detect({
  event, root, registry,
  files: paths && paths.map(entry => (typeof entry === 'string' ? { status: 'M', path: entry } : entry)),
});
const jobs = plan => { const { lint, test: unit, test_macos } = outputs(plan); return [lint && 'lint', unit && 'test', test_macos && 'macos'].filter(Boolean).join(' '); };
const everything = { formulae: ['cli', 'maconly'], casks: ['app'] };

const cases = [
  // changed files, jobs, linux installs, macos installs, casks
  [['README.md'], '', [], [], []],
  [['AGENTS.md'], '', [], [], []],
  [['docs/releases.md'], '', [], [], []],
  [['Formula/cli.rb', 'README.md'], 'lint test macos', ['cli'], ['cli'], []],
  [['Formula/maconly.rb'], 'lint test macos', [], ['maconly'], []],
  [['Casks/app.rb'], 'lint test macos', [], [], ['app']],
  [['scripts/publish.test.mjs', 'scripts/fixtures/sums/x.txt'], 'lint test', [], [], []],
  [['Formula/unregistered.rb'], 'lint', [], [], []],
  ...['scripts/publish.mjs', 'scripts/changes.mjs', '.github/workflows/ci.yml', 'packages.json', 'Taskfile.yml', 'something-new']
    .map(path => [[path], 'lint test macos', ['cli'], ['cli', 'maconly'], ['app']]),
];

for (const [paths, expected, linux, macos, casks] of cases) {
  test(`${paths.join(' ')} runs: ${expected || 'nothing'}`, () => {
    const plan = run(paths);
    assert.equal(jobs(plan), expected);
    assert.deepEqual([plan.linux, plan.macos, plan.casks], [linux, macos, casks]);
    assert.deepEqual([plan.publicFormulae, plan.publicCasks], [[], []]);
  });
}

test('no usable comparison, a manual run or a schedule runs everything', () => {
  for (const plan of [run(null), run([]), run(['README.md'], 'workflow_dispatch'), run(['README.md'], 'schedule')]) {
    assert.equal(jobs(plan), 'lint test macos');
    assert.deepEqual({ formulae: plan.formulae, casks: plan.casks }, everything);
  }
});

test('a push only installs the published files it added or changed', () => {
  const plan = run(['Formula/cli.rb', { status: 'D', path: 'Casks/app.rb' }, 'scripts/publish.mjs'], 'push');
  assert.equal(jobs(plan), '');
  assert.deepEqual([plan.publicFormulae, plan.publicLinux, plan.publicCasks], [['cli'], ['cli'], []]);
  const unknown = run(null, 'push');
  assert.deepEqual([unknown.publicFormulae, unknown.publicLinux, unknown.publicCasks], [['cli', 'maconly'], ['cli'], ['app']]);
});

test('changedFiles lists both sides of a rename and, locally, uncommitted files', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tap-diff-'));
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], { cwd: dir, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  writeFileSync(join(dir, 'a'), 'some content\n');
  git('add', '.');
  git('commit', '-qm', 'base');
  git('checkout', '-qb', 'topic');
  renameSync(join(dir, 'a'), join(dir, 'b'));
  git('add', '-A');
  git('commit', '-qm', 'move');
  writeFileSync(join(dir, 'untracked'), 'x');
  assert.deepEqual(changedFiles(dir, 'main'), [{ status: 'D', path: 'a' }, { status: 'A', path: 'b' }]);
  assert.deepEqual(changedFiles(dir, 'main', { worktree: true }).map(file => file.path), ['a', 'b', 'untracked']);
  for (const base of ['', undefined, '0'.repeat(40), 'f'.repeat(40), '--help']) assert.equal(changedFiles(dir, base), null);
});

test('gate accepts a skipped job only when changes asked for nothing', () => {
  const needs = (planned, results) => ({
    changes: { result: 'success', outputs: { lint: 'true', test: 'false', test_macos: 'false', public_formulae: '[]', public_casks: '[]', ...planned } },
    ...Object.fromEntries(Object.entries({ lint: 'success', test: 'skipped', 'test-macos': 'skipped', 'public-formulae': 'skipped', 'public-casks': 'skipped', ...results }).map(([job, result]) => [job, { result }])),
  });
  assert.deepEqual(gate(needs({}, {})), []);
  assert.deepEqual(gate(needs({ test: 'true' }, {})), ['test: skipped']);
  assert.deepEqual(gate(needs({ test_macos: 'true' }, { 'test-macos': 'cancelled' })), ['test-macos: cancelled']);
  assert.deepEqual(gate(needs({ public_casks: '["app"]' }, {})), ['public-casks: skipped']);
  assert.deepEqual(gate(needs({}, { test: 'failure' })), ['test: failure']);
  assert.equal(gate({ ...needs({}, {}), changes: { result: 'failure', outputs: {} } }).includes('changes: failure'), true);
});
