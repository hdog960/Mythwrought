import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Authenticate a loaded blueprint under its frozen catalog's recorded version basis. */
export function authenticatePinnedBlueprint(blueprint, { canonicalId, version, signature, sourceBlob, versionBasis }) {
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  assert.equal(blueprint.id, canonicalId);
  const payloadSha256 = digest(JSON.stringify(blueprint));
  if (versionBasis === 'compiled-cells-and-source') {
    assert.equal(digest(JSON.stringify(blueprint.cells ?? blueprint.voxels ?? blueprint.placements)), signature,
      'Original compiled cells differ from the authenticated producer signature');
    assert.equal(digest(sourceBlob + '\n' + signature), version, 'Original compiled version differs from the frozen catalog');
  } else {
    assert.equal(payloadSha256, version, 'Original blueprint bytes differ from the catalog version');
  }
  return payloadSha256;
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
  return { builderHead, builderTree, git, inherited, createBuildingCatalog, ledger, sources, eager };
}
