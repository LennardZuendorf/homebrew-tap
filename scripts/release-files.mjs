// Parse and validate the version, urls and sha256 digests of tap formulae and casks.
// Node built-ins only. Used by the release-order check and the publisher.
import { basename } from 'node:path';

const VERSION = /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)$/;
const DOWNLOAD = /^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\/v([^/]+)\/[^/]+$/;
const HEX = /^[0-9a-f]{64}$/;

const fail = message => { throw new Error(message); };
export const packageFile = pkg => `${pkg.type === 'cask' ? 'Casks' : 'Formula'}/${pkg.token}.rb`;

export function parseSums(text) {
  const sums = new Map();
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const match = line.match(/^([0-9a-f]{64}) [ *]([^\s/][^/]*)$/);
    if (!match) fail(`invalid SHA256SUMS line: ${line}`);
    if (sums.has(match[2])) fail(`duplicate SHA256SUMS entry: ${match[2]}`);
    sums.set(match[2], match[1]);
  }
  return sums;
}

function caskParts(text) {
  const url = text.match(/^\s*url "([^"\n]+)"\s*$/m);
  const version = text.match(/^\s*version "([^"\n]+)"\s*$/m);
  if (!url || !version || [...text.matchAll(/^\s*sha256\b/gm)].length !== 1) {
    fail('invalid cask: expected version, url and one sha256 stanza');
  }
  const singleSha = text.match(/^\s*sha256 "([0-9a-f]{64})"\s*$/m);
  if (singleSha) {
    if (/^\s*arch\s/m.test(text) || url[1].includes('#{arch}')) {
      fail('invalid cask: a single sha256 requires a url without arch selectors');
    }
    return { sha256: singleSha[1], url: url[1], version: version[1] };
  }
  const arch = text.match(/^\s*arch (\w+): "([^"\n]+)", (\w+): "([^"\n]+)"\s*$/m);
  const sha = text.match(/^\s*sha256 (\w+):\s+"([0-9a-f]{64})",\s*\n\s*(\w+):\s+"([0-9a-f]{64})"\s*$/m);
  if (!arch || !sha) fail('invalid cask: expected matching arch and sha256 stanzas');
  return { arch: { [arch[1]]: arch[2], [arch[3]]: arch[4] }, sha: { [sha[1]]: sha[2], [sha[3]]: sha[4] }, url: url[1], version: version[1] };
}

export function urlShaPairs(type, text) {
  if (type === 'cask') {
    const { arch, sha, sha256, url, version } = caskParts(text);
    if (sha256) return [{ url: url.replaceAll('#{version}', version), sha256 }];
    if (Object.keys(arch).sort().join() !== Object.keys(sha).sort().join()) fail('invalid cask: sha256 keys differ from arch keys');
    const pairs = Object.keys(arch).map(key => ({ url: url.replaceAll('#{version}', version).replaceAll('#{arch}', arch[key]), sha256: sha[key] }));
    if (new Set(pairs.map(pair => pair.url)).size !== pairs.length) fail('invalid cask: url must contain #{arch}, one distinct url per arch key');
    return pairs;
  }
  const pairs = [...text.matchAll(/^\s*url "([^"\n]+)"\s*\n\s*sha256 "([0-9a-f]{64})"\s*$/gm)].map(([, url, sha256]) => ({ url, sha256 }));
  const stanzas = [...text.matchAll(/^\s*(?:url|sha256)\s+/gm)].length;
  if (!pairs.length || stanzas !== pairs.length * 2) fail('invalid formula: every url needs one sha256 line');
  return pairs;
}

export function fileVersion(type, text) {
  if (type === 'cask') {
    const { version } = caskParts(text);
    if (!VERSION.test(version)) fail(`invalid cask version: ${version}`);
    return version;
  }
  const versions = new Set(urlShaPairs('formula', text).map(({ url }) => url.match(DOWNLOAD)?.[1] ?? fail(`invalid formula url: ${url}`)));
  if (versions.size !== 1) fail(`invalid formula: urls disagree on version (${[...versions].join(', ')})`);
  const [version] = versions;
  if (!VERSION.test(version)) fail(`invalid formula version: ${version}`);
  return version;
}

export function validateRendered({ project, version, files, sums, packages }) {
  const owned = new Map(packages.filter(pkg => pkg.project === project).map(pkg => [packageFile(pkg), pkg]));
  if (!owned.size) fail(`no packages registered to ${project}`);
  if (!files.length) fail('no files to validate');
  const seen = new Set();
  for (const { path, text } of files) {
    const pkg = owned.get(path) ?? fail(`${path}: not registered to ${project}`);
    seen.add(path);
    const found = fileVersion(pkg.type, text);
    if (found !== version) fail(`${path}: version ${found} does not match v${version}`);
    const prefix = `https://github.com/${project}/releases/download/v${version}/`;
    for (const { url, sha256 } of urlShaPairs(pkg.type, text)) {
      if (!url.startsWith(prefix) || url.slice(prefix.length).includes('/')) fail(`${path}: foreign url ${url}`);
      if (sums.get(basename(url)) !== sha256) fail(`${path}: sha256 mismatch for ${basename(url)}`);
    }
  }
  for (const path of owned.keys()) if (!seen.has(path)) fail(`missing ${path}`);
}
