import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pack4BuilderAsset, resolvePack4BuilderBlueprint } from '../../src/block-packs/pack-4/builder-handoff.mjs';
import { originalModuleStaticPlacements } from '../../src/civilization/settlement-materializer.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, ...ids] = process.argv.slice(2);
assert.ok(builder && output && ids.length > 0 && ids.length <= 8 && new Set(ids).size === ids.length,
  'Pass BUILDER OUTPUT and up to eight original blacksmith versions.');
const began = performance.now();
const sha = value => createHash('sha256').update(value).digest('hex');
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const authoringPaths = ['src/building-pool/roadmap-3/m1-pack4-physical.mjs', 'src/building-pool/roadmap-3/pack4-hearth-junction.mjs'];
const authoredContracts = await Promise.all(authoringPaths.map(async path => ({ path, blob: git('rev-parse', builderHead + ':' + path),
  sha256: sha(await readFile(resolve(builder, path))) })));
const { getM1Pack4Construction } = await import(pathToFileURL(resolve(builder, authoringPaths[0])));
const results = [];
for (const canonicalId of ids) {
  const original = sources.get(canonicalId), { sourceVersion } = inherited.get(canonicalId);
  assert.equal(inherited.get(canonicalId).category, 'blacksmith');
  assert.equal(git('rev-parse', builderHead + ':' + original.sourcePath), original.sourceBlob);
  const authored = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  assert.equal(authenticatePinnedBlueprint(authored, original), sourceVersion);
  const blueprint = authored.id === canonicalId ? authored : { ...authored, id: canonicalId };
  try {
    const [draft] = getM1Pack4Construction({ resolvePack4BuilderBlueprint }, { blueprints: [blueprint] });
    assert.ok(draft.hearthPhysicalContactCertified && draft.physicalPlan.verticalFlueOpen);
    const { addedHearthBackings, addedHollowFlueCourses } = draft.physicalSource;
    const originalCells = new Set(blueprint.modules.flatMap(({ cells }) => cells.map(([x, y, z]) => [x, y, z].join(','))));
    const additions = [...addedHearthBackings, ...addedHollowFlueCourses];
    additions.forEach(({ at }) => assert.ok(!originalCells.has(at.join(',')) && at.every((value, axis) =>
      Number.isSafeInteger(value) && value >= 0 && value < original.dimensions[axis])));
    const receiving = originalModuleStaticPlacements(blueprint, sourceVersion);
    assert.deepEqual(receiving.filter(({ at }) => !originalCells.has(at.join(','))).map(({ at, asset }) => ({ at, asset })),
      additions.map(({ at, asset }) => ({ at, asset })));
    const parts = new Map(receiving.map(cell => [cell.at.join(','), cell]));
    const components = draft.physicalPlan.placements.filter(({ candidateId }) => candidateId === 176 || candidateId === 177)
      .map(({ at, candidateId, rotation, physical }) => {
        const row = parts.get(at.join(','));
        const actual = pack4BuilderAsset(row.asset, { candidateId, rotation: row.orientation, assembly: row.variant });
        assert.equal(actual.rotation, rotation);
        assert.deepEqual(actual.collision, physical.collision);
        assert.deepEqual(actual.selection, physical.selection);
        for (const pass of ['opaque', 'translucent']) {
          const rendered = actual.previewMesh[pass], authored = physical.previewMesh[pass];
          assert.equal(rendered.length, authored.length);
          assert.ok(rendered.every((value, index) => Math.abs(value - authored[index]) <= 1e-6),
            'The receiving renderer differs from the Builder’s physical hearth');
        }
        return { at, candidateId, rotation, detail: physical.builderAssemblyProfile ?? null,
          collisionParts: physical.collision.length, renderedVertices: physical.previewMesh.opaque.length / physical.previewMesh.stride };
      });
    results.push({ canonicalId, sourceVersion, state: 'source-authored-physical-assembly', additions,
      exactReceivingCollisionSelectionAndMesh: true,
      components, hearthSeams: draft.physicalPlan.fireplaceSeamBonds, chimneySeams: draft.physicalPlan.hollowCourseBonds });
  } catch (error) {
    results.push({ canonicalId, sourceVersion, state: 'source-assembly-exception', reason: error.message });
  }
}
await writeFile(output, JSON.stringify({ builderHead, builderTree, authoredContracts, geometryReads: ids.length,
  materials: 'Original Pack 4 assets and inherited Builder hearth assembly geometry', results,
  milliseconds: Math.round(performance.now() - began) }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(results.map(({ canonicalId, state, additions, reason }) => ({ canonicalId, state, added: additions?.length, reason }))));
