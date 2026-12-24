import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyDownloads } from './check.mjs';

test('every url is downloaded and compared with its own hash', () => {
  const dir = mkdtempSync(join(tmpdir(), 'tap-asset-'));
  const stanza = (name, body) => {
    writeFileSync(join(dir, name), body);
    return `  url "${pathToFileURL(join(dir, name))}"\n  sha256 "${createHash('sha256').update(body).digest('hex')}"\n`;
  };
  const formula = stanza('arm', 'arm bytes') + stanza('intel', 'intel bytes');
  verifyDownloads('formula', formula);
  writeFileSync(join(dir, 'intel'), 'rebuilt bytes');
  assert.throws(() => verifyDownloads('formula', formula), /sha256 mismatch for .*intel/);
});
