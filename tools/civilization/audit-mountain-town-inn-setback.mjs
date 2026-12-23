import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { switchbackCliffOreWorkday } from '../../src/civilization/original-mountain-market-workday.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { maxSettlementTerrainCutDepth } from '../../src/civilization/settlement-entrance-cuts.mjs';
import { maxSettlementFootprintCuts, previewSettlementFootprintCuts, settlementFootprintBounds } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { planBoundedFootingFill, settlementFootingContacts } from '../../src/civilization/settlement-footing-fills.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Supply a new outcome JSON path.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const input = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/original-switchback-market-v120-cliff-ore-stage-pair.json.gz', import.meta.url);
const { placement, paving } = JSON.parse(gunzipSync(await readFile(input)));
assert.equal(hash(placement), '2bddfaf1eeeb7d66a4b9e1fe47b3252f3b0b61491172c54e182a1dea440c3430');
assert.equal(hash(paving), '39a0d464b53c2a46f730ed7f9aded49d0373756baba2dbed43121cee7d4dd33f');
const scope = villagePlacementStageScope(paving);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
const storage = storageForVillageImage(scope.seed, stage.staged);
const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, scope.generator);
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const site = discoverProceduralSettlementSite(world, 0, -4);
assert.equal(site.id, scope.site);
assert.equal(site.classification, 'town');

const [market] = stage.plots;
const [oldOffice] = inspectVillageWorkplaces(world, [market], [switchbackCliffOreWorkday]);
assert.ok(oldOffice);
const { x: marketWidth, z: marketDepth } = switchbackCliffOreWorkday.extents;
const marketBounds = settlementFootprintBounds({ width: marketWidth, depth: marketDepth }, market);
const marketLane = [[195, 12, -2854], [195, 11, -2855], [195, 10, -2856], [195, 9, -2857], [195, 8, -2858]];
const road = stage.road.map(({ at }) => at);
const oldPath = [...marketLane, ...road];
const reservedAt = (x, _y, z) => !settlementRegionContains(0, -4, x, z) ||
  x >= marketBounds.min[0] - 1 && x <= marketBounds.max[0] && z >= marketBounds.min[1] - 1 && z <= marketBounds.max[1] ||
  oldPath.some(([px, , pz]) => x === px && z === pz);
const original = JSON.stringify([world.save(), world.pack2Snapshot()]);
assert.equal(reservedAt(...road[0]), true);
const heldRoad = inspectTerrainPreparationCell(world, road[0], 'cut', { reservedAt });
assert.equal(heldRoad.reason, 'saved-edit');

const assets = new URL('http://localhost/assets/civilization/');
const localAssets = new URL('../../assets/civilization/', import.meta.url);
const { catalog } = await openOrdinaryDesertProduction({ assets, async fetcher(url) {
  return new Response(await readFile(new URL(new URL(url).pathname.slice(assets.pathname.length), localAssets)));
} });
const canonicalId = 'r1:inn:mountain:medium:002';
const { sourceVersion, settlements, placement: contract } = catalog.get(canonicalId);
assert.equal(sourceVersion, '6dfcb66343b248ae12408dd2af80d329aa80671d61b5556c07dda55a0291effc');
assert.ok(settlements.includes('town'));
const [width, , depth] = contract.dimensions;
const [turns] = contract.orientations;
const setback = contract.setbacks;
assert.equal(turns, 2);
assert.equal(setback, 1);

const poses = [[225, 11, -2829], [225, 11, -2831]].map(origin => {
  const pose = { origin, turns };
  const [, baseY] = origin;
  const bounds = settlementFootprintBounds({ width, depth }, pose);
  const inside = (x, z) => x >= bounds.min[0] && x < bounds.max[0] && z >= bounds.min[1] && z < bounds.max[1];
  const cuts = [];
  for (let z = bounds.min[1] - setback; z < bounds.max[1] + setback; z++) {
    for (let x = bounds.min[0] - setback; x < bounds.max[0] + setback; x++) {
      const observed = readSettlementPlotBearing(world, x, z, site.biome);
      assert.ok(observed && !observed.water);
      for (let y = baseY; y <= observed.topY; y++) {
        const at = [x, y, z];
        const checked = inspectTerrainPreparationCell(world, at, 'cut', { reservedAt });
        assert.ok(checked.ok, JSON.stringify(checked));
        cuts.push({ at, material: checked.material, outside: !inside(x, z) });
      }
    }
  }
  const setbackCuts = cuts.filter(cut => cut.outside);
  assert.equal(setbackCuts.length, 11);
  assert.equal(cuts.length - setbackCuts.length, 64);
  assert.ok(cuts.every(({ at }) => at[1] === baseY));
  const comparePlot = projectedCuts => {
    const projected = {
      ...previewSettlementFootprintCuts(world, projectedCuts),
      manual14Layer: world.manual14Layer, pack5Layer: world.pack5Layer,
    };
    for (const at of oldPath) {
      assert.equal(projected.get(...at), world.get(...at));
      assert.deepEqual(projected.getPack2State(...at), world.getPack2State(...at));
    }
    const [marketOffice] = inspectVillageWorkplaces(projected, [market], [switchbackCliffOreWorkday]);
    assert.deepEqual(marketOffice, oldOffice);
    return projected;
  };
  const onlySetback = comparePlot(setbackCuts);
  const unrestoredFootprint = cuts.filter(({ at, outside }) => !outside && onlySetback.get(...at) === world.get(...at));
  assert.equal(unrestoredFootprint.length, 64);
  const bearingWorld = comparePlot(cuts);
  const hypotheticalSupport = planBoundedFootingFill(world, site, contract, settlementFootingContacts(contract, pose), baseY,
    { bearingWorld, preparationCells: cuts.length, reservedAt });
  assert.ok(hypotheticalSupport.ok);
  return { pose, bounds, setback, cuts, insideRequiredAfterSetback: unrestoredFootprint.length, hypotheticalSupport };
});
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot()]), original);
const report = {
  scope, stages: { placement: hash(placement), paving: hash(paving) },
  source: { canonicalId, sourceVersion, maximumFoundationDepth: contract.maxFoundationDepth, foundationBudget: contract.maxFoundationCells },
  cutoff: { cutDepth: maxSettlementTerrainCutDepth, totalCells: maxSettlementFootprintCuts },
  poses, protectedRoadRefusal: heldRoad, originalMarketWorkdayAndRoadUnchanged: true, originalWorldUnchanged: true,
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(poses.map(({ pose, cuts, insideRequiredAfterSetback, hypotheticalSupport }) =>
  ({ pose, totalCutCells: cuts.length, insideRequiredAfterSetback, hypotheticalFills: hypotheticalSupport.fills.length }))));
