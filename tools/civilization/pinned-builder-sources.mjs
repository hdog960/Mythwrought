import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function readBuilderBlob(builder, revision, path) {
  return execFileSync('git', ['show', revision + ':' + path], { cwd: builder, maxBuffer: 16 * 1024 * 1024 });
}

export async function openPinnedBuilderSources(builder) {
  const builderHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
  const git = (...args) => execFileSync('git', args, { cwd: builder, encoding: 'utf8' }).trim();
  assert.equal(git('rev-parse', 'HEAD'), builderHead);
  assert.equal(git('status', '--porcelain'), '');
  const builderTree = git('rev-parse', 'HEAD^{tree}');
  const { createBuildingCatalog, openUnifiedBuildingCatalog } = await import(pathToFileURL(resolve(builder,
    'src/building-pool/unified/catalog.mjs')));

  // Observe the same metadata payloads the original catalog validates and applies.
  const sources = new Map();
  let ledger, repairs;
  let collectingSources = true;
  const inherited = await openUnifiedBuildingCatalog({ async readJson(url) {
    const data = JSON.parse(await readFile(url, 'utf8'));
    if (!collectingSources) return data;
    const file = basename(url.pathname);
    if (file === 'ownership-ledger.json') ledger = data;
    else if (file === 'physical-source-repairs.json') repairs = data.rows;
    else for (const source of data.rows) sources.set(source.canonicalId, source);
    return data;
  } });
  collectingSources = false;
  for (const repair of repairs) {
    const original = sources.get(repair.canonicalId);
    sources.set(repair.canonicalId, {
      ...repair, evidencePath: original.evidencePath ?? original.sourcePath, evidenceBlob: original.evidenceBlob ?? original.sourceBlob,
    });
  }
  assert.equal(sources.size, 3030);
  assert.equal(inherited.query().length, sources.size);
  const eager = [...sources.values()].filter(source => source.sourceSelection === 'array' || source.sourceSelection === 'object');
  // Evidence hashes describe the original Git blobs across checkout configurations.
  const readSourceBlob = path => readBuilderBlob(builder, builderHead, path);
  return { builderHead, builderTree, git, inherited, createBuildingCatalog, ledger, sources, eager, readSourceBlob };
}
