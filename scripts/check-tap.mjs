#!/usr/bin/env node
// Checks the tap registry (packages.json) against Formula/ and Casks/, and prints the CI
// plan. Node built-ins only, so it runs on any GitHub runner without an install step.
//
//   node scripts/check-tap.mjs check     validate the registry and the tap layout
//   node scripts/check-tap.mjs packages  one "<type> <token>" line per package
//   node scripts/check-tap.mjs matrix    JSON install matrix: one entry per package and runner
import { checkAll } from './check-release-order.mjs';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TYPES = { formula: 'Formula', cask: 'Casks' };
export const PLATFORM_RUNNERS = { macos: ['macos-15', 'macos-15-intel'], linux: ['ubuntu-24.04'] };
// Everything a project may never create at the tap root. Anything else is a stray file.
export const TAP_OWNED = ['.git', '.github', '.gitignore', 'Casks', 'Formula', 'LICENSE', 'README.md', 'Taskfile.yml', 'packages.json', 'scripts'];
const PACKAGE_KEYS = ['token', 'type', 'project', 'platforms', 'app'];
const TOKEN = /^[a-z0-9][a-z0-9-]*$/;
const REPO = /^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function invariant(condition, message) { if (!condition) throw new Error(message); }

export function parseRegistry(text) {
  const registry = JSON.parse(text);
  invariant(registry && typeof registry === 'object' && !Array.isArray(registry), 'registry must be an object');
  for (const key of Object.keys(registry)) invariant(['schema_version', 'tap', 'packages'].includes(key), `registry: unknown key ${key}`);
  invariant(registry.schema_version === 1, 'unsupported registry schema');
  invariant(typeof registry.tap === 'string' && REPO.test(registry.tap), 'invalid tap name');
  invariant(Array.isArray(registry.packages) && registry.packages.length > 0, 'registry lists no packages');
  const tokens = new Set();
  for (const pkg of registry.packages) {
    const label = `package ${pkg?.token}`;
    for (const key of Object.keys(pkg)) invariant(PACKAGE_KEYS.includes(key), `${label}: unknown key ${key}`);
    invariant(typeof pkg.token === 'string' && TOKEN.test(pkg.token), `invalid token: ${pkg.token}`);
    invariant(!tokens.has(pkg.token), `duplicate token: ${pkg.token} (a formula and a cask may not share a name)`);
    tokens.add(pkg.token);
    invariant(Object.hasOwn(TYPES, pkg.type), `${label}: unknown type ${pkg.type}`);
    invariant(typeof pkg.project === 'string' && REPO.test(pkg.project), `${label}: invalid project`);
    invariant(Array.isArray(pkg.platforms) && pkg.platforms.length > 0 && new Set(pkg.platforms).size === pkg.platforms.length &&
      pkg.platforms.every(platform => Object.hasOwn(PLATFORM_RUNNERS, platform)), `${label}: invalid platforms`);
    if (pkg.type === 'cask') {
      invariant(typeof pkg.app === 'string' && /^[A-Za-z0-9 ._-]+\.app$/.test(pkg.app), `${label}: a cask needs an app name`);
      invariant(pkg.platforms.every(platform => platform === 'macos'), `${label}: casks are macOS only`);
    } else invariant(pkg.app === undefined, `${label}: app is only for casks`);
  }
  return registry;
}

export function packageFile(pkg) { return `${TYPES[pkg.type]}/${pkg.token}.rb`; }

// A project registered before its first stable release has no package files yet. It is pending:
// the layout allows it, CI skips it, and the reconciler renders its files once the release exists.
// Pending is all-or-nothing per project, so a single missing file is still a defect.
export function pendingProjects(root, registry) {
  const present = pkg => existsSync(join(root, packageFile(pkg)));
  const projects = [...new Set(registry.packages.map(pkg => pkg.project))];
  return new Set(projects.filter(project => registry.packages.filter(pkg => pkg.project === project).every(pkg => !present(pkg))));
}

export function layoutProblems(root, registry) {
  const problems = [];
  for (const entry of readdirSync(root)) if (!TAP_OWNED.includes(entry)) problems.push(`stray top-level entry: ${entry}`);
  const registered = new Map(registry.packages.map(pkg => [packageFile(pkg), pkg]));
  const pending = pendingProjects(root, registry);
  for (const dir of Object.values(TYPES)) {
    const path = join(root, dir);
    for (const name of existsSync(path) ? readdirSync(path) : []) {
      if (!registered.has(`${dir}/${name}`)) problems.push(`unregistered file: ${dir}/${name}`);
    }
  }
  for (const [file, pkg] of registered) {
    const path = join(root, file);
    if (!existsSync(path)) { if (!pending.has(pkg.project)) problems.push(`registered package has no file: ${file}`); continue; }
    const homepage = readFileSync(path, 'utf8').match(/^\s*homepage "https:\/\/github\.com\/([^"/]+\/[^"/]+)"/m)?.[1];
    if (!homepage || homepage.toLowerCase() !== pkg.project.toLowerCase()) problems.push(`${file}: homepage must name ${pkg.project}`);
  }
  return problems;
}

export function matrix(registry, pending = new Set()) {
  const include = [];
  for (const pkg of registry.packages.filter(entry => !pending.has(entry.project))) for (const platform of pkg.platforms) for (const runner of PLATFORM_RUNNERS[platform]) {
    include.push({ token: pkg.token, type: pkg.type, app: pkg.app ?? '', runner });
  }
  return { include };
}

function main(argv, root) {
  const [command] = argv;
  const registry = parseRegistry(readFileSync(join(root, 'packages.json'), 'utf8'));
  if (command === 'check') {
    const problems = layoutProblems(root, registry);
    if (problems.length) { for (const problem of problems) console.error(`tap: ${problem}`); process.exitCode = 1; return; }
    checkAll(root, registry.packages);
    const pending = pendingProjects(root, registry);
    console.log(`tap ok: ${registry.packages.length} packages in ${registry.tap}${pending.size ? ` (pending first release: ${[...pending].join(', ')})` : ''}`);
  } else if (command === 'packages') {
    const pending = pendingProjects(root, registry);
    for (const pkg of registry.packages.filter(entry => !pending.has(entry.project))) console.log(`${pkg.type} ${pkg.token}`);
  } else if (command === 'matrix') {
    console.log(JSON.stringify(matrix(registry, pendingProjects(root, registry))));
  } else {
    console.error('usage: check-tap.mjs check|packages|matrix');
    process.exitCode = 2;
  }
}

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { main(process.argv.slice(2), ROOT); }
  catch (error) { console.error(`tap: ${error.message}`); process.exitCode = 1; }
}
