import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { originalDesertShopWorkplaces } from '../../src/civilization/original-desert-shop-workplaces.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { openPinnedBuilderSources } from '../../tools/civilization/pinned-builder-sources.mjs';

export const originalShopDigest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function prepareOriginalDesertShopGeometry(reportPath, canonicalId, builder) {
  const terrain = JSON.parse(await readFile(reportPath));
  const entry = terrain.results.find(row => row.canonicalId === canonicalId);
  assert.equal(entry?.state, 'native-placement');
  const { origin, turns, interiors, stageSha256 } = entry.accepted;
  const witness = interiors.workday;
  assert.ok(witness.verifiedMovementTicks.every(ticks => ticks > 0));
  const scope = { seed: terrain.seed, generator: terrain.generator, site: terrain.site.id };
  const path = reportPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json';
  const bytes = await readFile(path).catch(async error => {
    if (error.code !== 'ENOENT') throw error;
    return gunzipSync(await readFile(path + '.gz'));
  });
  assert.equal(originalShopDigest(bytes), stageSha256);
  const { stage } = openVillagePlacementStage(bytes.toString(), scope);
  assert.deepEqual(stage.plots, [{ canonicalId, sourceVersion: entry.sourceVersion, origin, turns }]);

  const translate = local => local.map((coordinate, axis) => coordinate + origin[axis]);
  let orient = translate;
  if (turns) {
    assert.ok(builder && entry.authoredTrade?.turns.includes(turns), 'Rotated shop needs the exact authored fixture and frozen Builder checkout');
    const { builderHead, builderTree, sources } = await openPinnedBuilderSources(builder);
    assert.deepEqual([builderHead, builderTree], [terrain.builderHead, terrain.builderTree]);
    const source = sources.get(canonicalId);
    assert.equal(source?.version, entry.sourceVersion);
    const [x, , z] = source.dimensions;
    orient = tradePlacementTransform({ extents: { x, z } }, { origin, turns });
  }
  // Workday path points already include the native turn. Fixture anchors still use source cells.
  const route = witness.route.map(translate);
  const workplace = originalDesertShopWorkplaces.find(contract => contract.canonicalId === canonicalId &&
    contract.sourceVersion === entry.sourceVersion && contract.turns === turns);
  // Retain every native workday anchor and verify the rest of this exact receiving contract.
  const fixtureAnchors = new Map(witness.fixtures.map(fixture => [fixture.at.join(','), fixture]));
  for (const fixture of workplace?.fixtures ?? []) {
    const key = fixture.at.join(',');
    if (fixtureAnchors.has(key)) assert.deepEqual(fixtureAnchors.get(key), fixture);
    else fixtureAnchors.set(key, fixture);
  }
  const fixtures = Array.from(fixtureAnchors.values(), ({ at, asset, variant, orientation }) =>
    ({ at: orient(at), symbolicId: asset, variant, rotation: (orientation + turns) % 4 }));
  return { entry, scope, stage, route, fixtures };
}
