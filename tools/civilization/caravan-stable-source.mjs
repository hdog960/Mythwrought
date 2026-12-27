import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { caravanShelters } from '../../src/civilization/caravan-shelters.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { intrinsicHearthContract } from './qualify-residential-building-family.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export async function openCaravanStable(builder, id) {
  const policy = caravanShelters.find(p => p.canonicalId === id);
  assert(policy && policy.turns === 0 && policy.settlement === 'town');
  const { canonicalId, sourceVersion, placementContractSha256 } = policy;
  requireNewAlphaBuilding({canonicalId,sourceVersion});
  const frozen = await openPinnedBuilderSources(builder), original = frozen.sources.get(id);
  assert.equal(original.version, sourceVersion);
  assert.equal(frozen.git('rev-parse', 'HEAD:' + original.sourcePath), original.sourceBlob);
  const { blueprint } = await readPinnedBlueprint(frozen.inherited, original);
  assert.equal(hash(blueprint), sourceVersion);
  assert.equal(blueprint.category, 'stable');
  assert(!blueprint.workers && !blueprint.jobs && !original.pairedDoorOverlay);
  const load = path => import(pathToFileURL(resolve(builder, path)));
  const { createPlacementContract, planBuildingPlacement } = await load('src/building-pool/unified/placement.mjs');
  const { createHearthFixtureContract } = await load('tools/building-pool/fixture-placement-contracts.mjs');
  const { auditM1PhysicalSources } = await load('src/building-pool/roadmap-1a/m1-physical-sources.mjs');
  const placement = intrinsicHearthContract(blueprint, sourceVersion, 0, createHearthFixtureContract, createPlacementContract);
  assert.equal(hash(placement), placementContractSha256);
  const { overlay, overrides } = nativeHearthOverlay(blueprint, { auditM1PhysicalSources, buildHearthsDoorSuccessor });
  assert.deepEqual(overrides, []);
  const fixture = null;
  const mount = value => {
    assert.equal(hash(value), sourceVersion);
    return buildReviewedHearthOverlay(value, sourceVersion, {}, buildHearthsDoorSuccessor);
  };
  assert.deepEqual(overlay, mount(blueprint));
  const { category, biome, size } = frozen.inherited.get(id);
  const entry = Object.freeze({ canonicalId, sourceVersion, category, biome, size, placement, settlements: Object.freeze(['town']) });
  const exact = (key, options) => key === id && options?.version === sourceVersion && options.settlement === 'town';
  const catalog = Object.freeze({
    get: key => key === id ? entry : null,
    loadBlueprint: async (key, options) => exact(key, options) ? blueprint : null,
    planPlacement: (key, options, ground) => exact(key, options) && options.turns === 0 ?
      planBuildingPlacement(placement, { origin: options.origin, turns: 0 }, ground) : null,
  });
  return { policy, blueprint, mount, catalog, placement, fixture, explicitPolicy: true,
    sourceBindingSha256: hash({ fixture, policy }), overlaySha256: hash(overlay) };
}
