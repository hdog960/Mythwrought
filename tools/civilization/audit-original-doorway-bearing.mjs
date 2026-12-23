import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, ...extra] = process.argv.slice(2);
assert.ok(builder && output && !extra.length, 'Pass PINNED_BUILDER and a new OUTPUT path');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const sourceId = 'r1:house:desert:small:010';
const evidenceFile = 'original-builder-doorway-compatibility-inputs.json.gz';
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, builderTree, inherited, sources }, { createHearthFixtureContract }, { planBuildingPlacement }, evidence] =
  await Promise.all([openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
    load('src/building-pool/unified/placement.mjs'), readFile(new URL(
      '../../docs/developer-checkpoints/evidence/2026-12-14/' + evidenceFile, import.meta.url))]);
const inputs = JSON.parse(gunzipSync(evidence));
assert.deepEqual([inputs.builderHead, inputs.builderTree], [builderHead, builderTree]);
const source = sources.get(sourceId);
const opening = inputs.results.find(row => row.canonicalId === sourceId && row.sourceVersion === source.version);
const { blueprint } = await readPinnedBlueprint(inherited, source);
const [doorX, doorY, doorZ] = opening.portal.at;
assert.ok(blueprint.portals.some(portal => JSON.stringify(portal) === JSON.stringify(opening.portal)));
const localStance = [doorX, doorY, doorZ + 1];
const localFloor = [doorX, doorY - 1, doorZ + 1];
const sameCell = (a, b) => a.every((value, axis) => value === b[axis]);
assert.equal(localFloor[1], 0);
assert.ok(!blueprint.placements.some(({ at }) => sameCell(at, localFloor)));
assert.ok(!blueprint.walkable.some(at => sameCell(at, localStance)));
const contract = createHearthFixtureContract(blueprint, { sourceVersion: source.version, turns: 0,
  maxFoundationCells: blueprint.placements.filter(row => row.role === 'foundation').length * 4 });

const storageValues = new Map();
const storage = { get length() { return storageValues.size; }, key: index => [...storageValues.keys()][index] ?? null,
  getItem: key => storageValues.get(key) ?? null, setItem: (key, value) => storageValues.set(key, String(value)),
  removeItem: key => storageValues.delete(key) };
const seed = 1467945716, generator = 'mythwrought-world-ascension-v120', region = [-1, -1];
const { world } = await createMountainV8CandidateWorld(String(seed), { confirmed: true, storage, generator,
  factory: { databases: async () => [], open() { throw Error('Natural bearing assessment cannot open a save database'); } },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true });
const before = JSON.stringify([world.save(), world.pack2Snapshot(), [...storageValues]]);
const site = discoverProceduralSettlementSite(world, ...region);
assert.ok(site?.classification === 'village' && site.biome === 'desert');
const { candidate, attempts, refusals } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, {
  centers: [[-465, 9, -406]], radius: 26, stride: 2, supportApproach: true, detourApproach: true });
assert.ok(candidate, 'No exact native exterior and foundation candidate found in the bounded survey');
const { origin, turns, bounds, entrances, foundation } = candidate.plan;
assert.equal(turns, 0);
const floor = localFloor.map((value, axis) => value + origin[axis]);
const [x, y, z] = floor;
const bearing = readSettlementPlotBearing(world, x, z, site.biome);
let highest = -Infinity;
for (let wz = bounds.min[2]; wz < bounds.max[2]; wz++) for (let wx = bounds.min[0]; wx < bounds.max[0]; wx++) {
  const column = readSettlementPlotBearing(world, wx, wz, site.biome);
  assert.ok(column && !column.water);
  highest = Math.max(highest, column.topY);
}
const footing = foundation.find(row => row.x === x && row.z === z && row.fromY <= y && y < row.toYExclusive) ?? null;
const observedBlock = world.get(...floor);
assert.equal(y, highest + 1);
assert.ok(bearing.topY < y);
assert.equal(observedBlock, BLOCK.AIR);
assert.equal(footing, null);
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot(), [...storageValues]]), before);
const report = { scope: 'Read-only natural bearing and exterior placement plan for one exact original doorway footprint',
  builderHead, builderTree, source: { canonicalId: sourceId, version: source.version, sourcePath: source.sourcePath,
    sourceBlob: source.sourceBlob, footprint: blueprint.footprint },
  inheritedOpening: { file: evidenceFile, sha256: sha(evidence), portal: opening.portal, localStance, localFloor },
  seed, generator, region, site, attempts, refusals, plan: { origin, turns, bounds, entrances, approaches: candidate.approaches },
  receivingFloor: { at: floor, bearing, highest, observedBlock, footing }, archiveReads: 1, saveUnchanged: true,
  state: 'natural-receiving-floor-absent', productionQualified: false, milliseconds: Math.round(performance.now() - started) };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ sourceId, seed, origin, receivingFloor: report.receivingFloor, milliseconds: report.milliseconds }));
