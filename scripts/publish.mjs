#!/usr/bin/env node
// Reconciles every project in packages.json against its latest GitHub release and publishes
// one auto-merge PR per project. Node built-ins plus git and gh only.
//
//   plan                                          print the render matrix and close list to $GITHUB_OUTPUT
//   validate <project> <version> <dir> <sums>     check rendered files against the release checksums
//   pr <project> <version> <dir>                  push publish/<repo> and open an auto-merge PR
//   close <project>                               close the open PRs of a project that is already current
import { execFileSync } from 'node:child_process';
import { appendFileSync, copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { fileVersion, packageFile, parseSums, urlShaPairs, validateRendered } from './release-files.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TAG = /^v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))$/;
const fail = message => { throw new Error(message); };
const repoName = project => project.split('/')[1];
const parts = version => version.split('.').map(Number);
const compare = (a, b) => { const [x, y] = [parts(a), parts(b)]; const i = x.findIndex((n, k) => n !== y[k]); return i < 0 ? 0 : x[i] - y[i]; };

export const branchFor = project => `publish/${repoName(project)}`;
export const exitCodeFor = results => (results.some(result => result.action === 'error') ? 1 : 0);

// A tap that already carries the latest version can still be broken: re-running a product's release
// once re-uploaded rebuilt assets under the same tag, and every pinned sha256 stopped matching the
// download. Versions alone cannot see that, so an up-to-date project is also checked against the
// release's SHA256SUMS. The fix belongs to the product (assets are immutable once published); the
// tap refuses to rewrite a same-version digest (check-release-order.mjs), so this only reports.
export function assetDrift({ packages, project, texts, sums }) {
  const problems = [];
  for (const pkg of packages.filter(entry => entry.project === project)) {
    for (const { url, sha256 } of urlShaPairs(pkg.type, texts.get(pkg.token))) {
      const served = sums.get(basename(url));
      if (served !== sha256) problems.push(`${pkg.token}: ${basename(url)} ${served ? 'is served with a different sha256' : 'is missing from SHA256SUMS'}`);
    }
  }
  return problems;
}

// `label` (the dispatch payload) is deliberately unused: every project is reconciled every run.
export function planAll({ packages, latest, current }) {
  const projects = [...new Set(packages.map(pkg => pkg.project))];
  return projects.map(project => {
    const error = reason => ({ project, action: 'error', reason });
    const release = latest.get(project);
    const versions = packages.filter(pkg => pkg.project === project).map(pkg => ({ token: pkg.token, version: current.get(pkg.token) }));
    // Registered before its first stable release: wait for one, then render the project's first files.
    const pending = versions.every(entry => !entry.version);
    if (pending && !release) return { project, action: 'skip', reason: 'pending first stable release' };
    const match = typeof release?.tag_name === 'string' ? release.tag_name.match(TAG) : null;
    if (!match) return error(release ? `latest release tag is not vMAJOR.MINOR.PATCH: ${release.tag_name}` : 'no latest release');
    if (pending) return { project, action: 'render', version: match[1] };
    const missing = versions.find(entry => !entry.version);
    if (missing) return error(`no current version for ${missing.token}`);
    if (new Set(versions.map(entry => entry.version)).size !== 1) return error(`tap versions disagree: ${versions.map(entry => `${entry.token} ${entry.version}`).join(', ')}`);
    const order = compare(match[1], versions[0].version);
    if (order > 0) return { project, action: 'render', version: match[1] };
    if (order === 0) return { project, action: 'close', version: match[1] };
    return { project, action: 'close', version: match[1], reason: 'tap is newer' };
  });
}

const run = (cmd, args, options = {}) => execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], ...options }).trim();
const git = (args, options) => run('git', args, options);

// True only for an existing branch whose tree is the candidate tree and whose parent is main.
export function upToDate(branchRef, mainRef, candidateTree, cwd = ROOT) {
  try {
    const tree = git(['rev-parse', '--verify', '-q', `${branchRef}^{tree}`], { cwd });
    const parent = git(['rev-parse', '--verify', '-q', `${branchRef}^`], { cwd });
    return tree === candidateTree && parent === git(['rev-parse', '--verify', '-q', `${mainRef}^{commit}`], { cwd });
  } catch { return false; }
}

const registry = () => JSON.parse(readFileSync(join(ROOT, 'packages.json'), 'utf8')).packages;
const tapRepo = () => process.env.GITHUB_REPOSITORY || 'LennardZuendorf/homebrew-tap';
const api = (args, options) => run('gh', ['api', ...args], options);

function latestRelease(project) {
  try { return JSON.parse(api([`repos/${project}/releases/latest`])); } catch { return null; }
}

function releaseSums(release) {
  const asset = release.assets?.find(entry => entry.name === 'SHA256SUMS') ?? fail('release has no SHA256SUMS asset');
  return run('curl', ['-fsSL', '--retry', '3', asset.browser_download_url]);
}

function listFiles(dir) {
  const files = [];
  const walk = current => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.isFile()) files.push(path);
      else fail(`${relative(dir, path)}: not a regular file`);
    }
  };
  walk(dir);
  return files.map(path => ({ rel: relative(dir, path), path }));
}

function validate(project, version, dir, sumsPath) {
  const files = listFiles(dir).map(({ rel, path }) => ({ path: rel, text: readFileSync(path, 'utf8') }));
  validateRendered({ project, version, files, sums: parseSums(readFileSync(sumsPath, 'utf8')), packages: registry() });
}

function openPulls() {
  const pages = JSON.parse(`[${api(['--paginate', `repos/${tapRepo()}/pulls?state=open&per_page=100`, '--jq', '.[]|tojson']).split('\n').filter(Boolean).join(',')}]`);
  return pages.filter(pull => pull.head.repo?.full_name === tapRepo());
}

function pr(project, version, dir) {
  const repo = repoName(project), branch = branchFor(project), tap = tapRepo();
  git(['fetch', '-q', 'origin', 'main']);
  const remote = (() => { try { git(['fetch', '-q', 'origin', `+refs/heads/${branch}:refs/remotes/origin/${branch}`]); return true; } catch { return false; } })();
  git(['checkout', '-q', '-B', branch, 'origin/main']);
  for (const { rel, path } of listFiles(dir)) {
    mkdirSync(dirname(join(ROOT, rel)), { recursive: true });
    copyFileSync(path, join(ROOT, rel));
  }
  git(['add', '-A']);
  if (!git(['status', '--porcelain'])) return console.log(`${repo} ${version}: tap already matches the rendered files`);
  const tree = git(['write-tree']);
  if (remote && upToDate(`origin/${branch}`, 'origin/main', tree)) console.log(`${branch} is up to date; no push`);
  else {
    git(['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com', 'commit', '-q', '-m', `chore: release ${repo} ${version}`]);
    git(['push', '--force', 'origin', `${branch}:refs/heads/${branch}`]);
  }
  const owner = tap.split('/')[0];
  let number = api([`repos/${tap}/pulls?state=open&head=${owner}:${branch}`, '--jq', '.[0].number // empty']);
  if (!number) number = api(['-X', 'POST', `repos/${tap}/pulls`, '-f', `title=chore: release ${repo} ${version}`, '-f', `head=${branch}`, '-f', 'base=main',
    '-f', `body=Rendered from ${project} v${version} by publish.yml.`, '--jq', '.number']);
  // Auto-merge is a GraphQL mutation under the hood; it works in Actions.
  run('gh', ['pr', 'merge', '--auto', '--squash', '-R', tap, number]);
  console.log(`${branch}: PR #${number} set to auto-merge`);
}

// Heads the retired release flow or a hand-opened PR used: release/<name>-* and <token>-*.
export function isLegacyHead(head, project, packages) {
  const names = [repoName(project), ...packages.filter(pkg => pkg.project === project).map(pkg => pkg.token)];
  return names.some(name => head.startsWith(`release/${name}-`)) || packages.some(pkg => pkg.project === project && head.startsWith(`${pkg.token}-`));
}

function close(project) {
  const tap = tapRepo();
  const packages = registry();
  for (const pull of openPulls()) {
    const ref = pull.head.ref;
    if (ref !== branchFor(project) && !isLegacyHead(ref, project, packages)) continue;
    api(['-X', 'POST', `repos/${tap}/issues/${pull.number}/comments`, '-f', `body=The tap already has the latest ${project} release; closing.`]);
    api(['-X', 'PATCH', `repos/${tap}/pulls/${pull.number}`, '-f', 'state=closed']);
    console.log(`closed #${pull.number} (${ref})`);
  }
}

function plan() {
  const packages = registry();
  const texts = new Map(packages.map(pkg => { try { return [pkg.token, readFileSync(join(ROOT, packageFile(pkg)), 'utf8')]; } catch { return [pkg.token, undefined]; } }));
  const current = new Map(packages.map(pkg => { try { return [pkg.token, fileVersion(pkg.type, texts.get(pkg.token))]; } catch { return [pkg.token, undefined]; } }));
  const latest = new Map([...new Set(packages.map(pkg => pkg.project))].map(project => [project, latestRelease(project)]));
  const results = planAll({ packages, latest, current }).map(result => {
    if (result.action !== 'close' || result.reason) return result;
    try {
      const problems = assetDrift({ packages, project: result.project, texts, sums: parseSums(releaseSums(latest.get(result.project))) });
      return problems.length ? { ...result, action: 'error', reason: `v${result.version} assets changed after the tap pinned them (${problems.join('; ')}); assets must never be replaced once published — cut a new patch release` } : result;
    } catch (error) { return { ...result, action: 'error', reason: `cannot check v${result.version} against its SHA256SUMS: ${error.message}` }; }
  });
  for (const result of results) console.log(`${result.project}: ${result.action}${result.version ? ` ${result.version}` : ''}${result.reason ? ` (${result.reason})` : ''}`);
  const matrix = results.filter(result => result.action === 'render').map(({ project, version }) => ({ project, version, repo: repoName(project) }));
  const closing = results.filter(result => result.action === 'close').map(result => result.project);
  // Exit 0 so one broken project does not stop the others; the result job turns `failed` red.
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${JSON.stringify(matrix)}\nclose=${JSON.stringify(closing)}\nfailed=${exitCodeFor(results) === 1}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command, ...args] = process.argv.slice(2);
  try {
    if (command === 'plan') plan();
    else if (command === 'validate' && args.length === 4) validate(...args);
    else if (command === 'pr' && args.length === 3) pr(...args);
    else if (command === 'close' && args.length === 1) close(...args);
    else fail('usage: publish.mjs plan | validate <project> <version> <dir> <sums> | pr <project> <version> <dir> | close <project>');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}