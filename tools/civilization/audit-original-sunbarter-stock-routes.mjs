import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { verifyAuthoredServiceWorkday } from './original-service-workday.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Pass a new report path');
const started = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const version = '13aaea4fa2acf070720c84cdbad9f95ea3ecc95bbdf93cfc126329a8179875e2';
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const stageFile = 'original-sunbarter-v1276-city-current-stalls-native.stage.json.gz';
const priorFile = 'original-sunbarter-v1276-city-current-stalls-native.json';
const [packed, priorRaw, sourcePacked] = await Promise.all([
  readFile(new URL(stageFile, evidence)), readFile(new URL(priorFile, evidence)),
  readFile(new URL('../../assets/civilization/seed32231-v55-desert-city/' + version + '.json.gz', import.meta.url)),
]);
const stage = gunzipSync(packed).toString(), geometry = gunzipSync(sourcePacked);
const source = JSON.parse(geometry), prior = JSON.parse(priorRaw);
const scope = villagePlacementStageScope(stage);
const { plots } = openVillagePlacementStage(stage, scope).stage;
const [plot] = plots;
const key = prior.rows[0].results[0];
assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns, sha(geometry), sha(stage), sha(priorRaw)],
  [source.id, version, 1, version, 'e4abb4dabd7e6bd3245b4599b71c0ee679a027e31a66de47dd3df9c8be5796b3',
    '7dc8a8d0fbe0c64a4507f6749f335873a721096bc055d040b268bf2a77adb40e']);
const first = key.tested[0].stalls;
assert.deepEqual(first.map(row => row.verifiedMovementTicks), [[348, 346], [412, 412]]);
const contractOf = row => ({ name: row.visitor.name, canonicalId: plot.canonicalId, sourceVersion: version,
  turns: plot.turns, extents: source.extents, floor: row.visitor.floor, publicCell: row.visitor.cell,
  route: row.localRoute, fixtures: row.fixtures });

const observed = await inspectSavedVillageStage(stage, world => {
  const firstStockCompatibility = first.map(row => {
    const contract = contractOf(row);
    const eligible = route => inspectVillageWorkplaces(world, plots, [{ ...contract, route }]).length === 1;
    const refusedEdges = contract.route.slice(1).flatMap((point, i) =>
      eligible([contract.route[i], point]) ? [] : [[contract.route[i], point]]);
    return { name: contract.name, allGroundedStances: contract.route.every(point => eligible([point])),
      refusedEdges, completeRoute: eligible(contract.route) };
  });
  assert.deepEqual(firstStockCompatibility.map(row => [row.allGroundedStances, row.refusedEdges.length, row.completeRoute]),
    [[true, 2, false], [true, 4, false]]);
  const stalls = verifyAuthoredServiceWorkday(world, source, plot, { marketStalls: true });
  assert.deepEqual(stalls.map(row => row.visitor?.name), first.map(row => row.visitor.name));
  const live = inspectVillageWorkplaces(world, plots, stalls.map(contractOf));
  assert.deepEqual(live.map(row => row.contract.name), first.map(row => row.visitor.name));
  return { firstStockCompatibility, stalls, currentStockCompatibility: live.map(({ contract, route, publicCell }) =>
    ({ name: contract.name, worldStops: route, publicCell })) };
}, { allowCompactPack1: true });

await writeFile(output, JSON.stringify({ scope, plot, stageFile, stageSha256: sha(stage), stageGzipSha256: sha(packed),
  priorFile, priorReportSha256: sha(priorRaw), nativeFixtureOnly: true, stockBrowserRun: false,
  elapsedMilliseconds: Math.round(performance.now() - started), ...observed }, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ elapsedMilliseconds: Math.round(performance.now() - started),
  verified: observed.stalls.map(row => ({ name: row.visitor.name, ticks: row.verifiedMovementTicks, steps: row.localRoute.length })) }));
