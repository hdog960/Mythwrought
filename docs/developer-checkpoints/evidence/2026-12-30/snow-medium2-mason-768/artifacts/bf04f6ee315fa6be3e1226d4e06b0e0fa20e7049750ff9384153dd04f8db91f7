// One bounded native attempt, starting from an ordinary primary. Never writes catalog rows.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { stonemasons } from '../../src/civilization/original-stonemasons.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { LOT_DEADLINE_MS } from './prestige-lot-budget.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const audit = fileURLToPath(new URL('./audit-original-city-service-terrain.mjs', import.meta.url));
const generator = 'mythwrought-world-ascension-v120';

export function verifyStonemasonNative(nativeBytes, pairBytes) {
  const native = JSON.parse(nativeBytes), {placement, paving} = JSON.parse(pairBytes);
  const scope = villagePlacementStageScope(placement);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope), 'Expected the original placement and its own road');
  const {stage} = openVillagePlacementStage(paving, scope);
  assert.equal(stage.plots.length, 1);
  const [plot] = stage.plots;
  const work = stonemasons.find(r => r.canonicalId === plot.canonicalId && r.sourceVersion === plot.sourceVersion);
  assert.ok(work && allowsNewAlphaBuilding(work), 'Expected an exact Alpha material workshop');
  assert.deepEqual([native.builderHead, native.builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
  assert.deepEqual([native.seed, native.generator, native.site.id, native.site.biome, native.site.classification],
    [scope.seed, generator, scope.site, work.biome, work.classification]);
  assert.equal(scope.generator, generator);
  assert.ok(native.saveUnchanged === true && native.productionQualified === false && native.results.length === 1);
  assert.ok(native[work.classification + 'ModuleProbe'] === true && native.requestedTurn === 0 && stage.road.length >= 2);
  const [row] = native.results;
  assert.deepEqual([row.canonicalId, row.sourceVersion, row.state], [work.canonicalId, work.sourceVersion, 'native-placement']);
  if(work.canonicalId==='r3a:stonemason:desert:small:2'&&work.sourceVersion==='e7c8afb927df463eae6e3e4bdd8f723d126c1fc74b88575bbe8b90648f95e286'){assert.equal(work.producerId,work.canonicalId);assert.equal(row.producerId,undefined);}else if(work.canonicalId==='r3a:stonemason:temperate:medium:2'&&work.sourceVersion==='95cf7f7ab2e8d8c0d116deb5cb4471397268a3e9a6b43f2b0f14317e248a8b62'){assert.equal(work.producerId,work.canonicalId);assert.equal(row.producerId,undefined);}else if(work.canonicalId==='r3a:stonemason:snow:medium:2'&&work.sourceVersion==='93fd105933a5a94a098c252601ef4b912539a0add8c194f32e2c28ba3d236586'){assert.equal(sha(nativeBytes),'5573f334f21238e020df99a52febefb18a04b3dabef3b1f58b17e5ff508cbc78');assert.equal(sha(pairBytes),'ee202352ace60ecfe4eb8c881c214768e6ba3e6e99866d0a8769f507ca632456');assert.equal(work.producerId,work.canonicalId);assert.equal(row.producerId,undefined);}else assert.equal(row.producerId,work.producerId);
  const {accepted} = row, course = accepted.publicApproachCourse;
  assert.deepEqual([course.scope, course.plot, course.contractSha256, accepted.origin, accepted.turns],
    [scope, plot, work.placementContractSha256, plot.origin, 0]);
  assert.deepEqual([accepted.stageSha256, accepted.pavedStageSha256, course.placementSha256, course.companionPavingSha256],
    [sha(placement), sha(paving), sha(placement), sha(paving)]);
  assert.deepEqual([course.classification, course.walkedStage, course.mountedImageSha256],
    [work.classification, 'placement', sha(JSON.stringify(stage.before))]);
  const gate = work.gate.map((v, i) => plot.origin[i] + v);
  assert.deepEqual(accepted.mountedEntrances, [{at:gate, facing:'south', road:true}]);
  assert.deepEqual(course.winner.entrance, {index:0, at:gate, facing:'south'});
  const steps = course.winner.course.length;
  assert.ok(steps > 1 && [course.winner.forward, course.winner.reverse].every(
    leg => leg.ok === true && leg.frames > 0 && leg.reached === steps));
  assert.ok(accepted.interiors.rooms.length && accepted.interiors.courses.length &&
    accepted.interiors.courses.every(c => c.movementTicks.length === 2 && c.movementTicks.every(t => t > 0)));
  return {scope, plot, nativeSha256:sha(nativeBytes), pairSha256:sha(pairBytes), milliseconds:native.milliseconds};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [builder, out, id, seed, region, reach = '64', center] = process.argv.slice(2);
  const work = stonemasons.find(r => r.canonicalId === id);
  assert.ok(region && work && allowsNewAlphaBuilding(work), 'Pass BUILDER NEW_DIRECTORY EXACT_ID SEED RX,RZ [TERRAIN_REACH [CENTER_X,CENTER_Z]]');
  await mkdir(out);
  const nativePath = join(out, 'native.json');
  const args = [audit, builder, nativePath, seed, generator, region, id, '--' + work.classification + '-module-probe',
    '--turn=0', '--terrain-reach=' + reach, '--capture-public-approach-course', ...(center ? ['--terrain-center=' + center] : [])];
  const result = spawnSync(process.execPath, args, {timeout:LOT_DEADLINE_MS, killSignal:'SIGKILL', stdio:['ignore','inherit','inherit']});
  if (result.error?.code === 'ETIMEDOUT') process.exit(124);
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
  const native = await readFile(nativePath);
  if (!JSON.parse(native).results[0]?.accepted?.pavedStageSha256) process.exit(1);
  const pair = await readFile(nativePath + '.' + id.replaceAll(':','-') + '.module.json');
  const resultPins = verifyStonemasonNative(native, pair);
  await writeFile(join(out, 'pair.json'), pair, {flag:'wx'});
  console.log(JSON.stringify(resultPins));
}
