// One bounded native attempt, starting from an ordinary primary. Never writes catalog rows.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { materialWorkshops } from '../../src/civilization/original-material-workshops.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { LOT_DEADLINE_MS } from './prestige-lot-budget.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const audit = fileURLToPath(new URL('./audit-original-city-service-terrain.mjs', import.meta.url));
const generator = 'mythwrought-world-ascension-v120';


// Source/site exact one-edit exception: physical retained companion road replay, not edit-count substitution.
const exactNaturalCompanionRoadProof=Object.freeze({"proofSha256":"c5e2e1230e03b599afec11c2b317d8268dbe266772996a94497ef30404f71b94","source":{"id":"r3a:mining-workshop:mountain:small:1","version":"9826edaee3a8a949059ddf1dc601b97e11e4aa5bc0ac69f652ad31cd8720e4c4","contract":"2f9837673fe43889d54bf386c8a6756a3f289fde2e3b93eff32478d652be907a"},"scope":{"seed":354319,"generator":"mythwrought-world-ascension-v120","site":"civ:surface-v1:354319:101:131"},"plot":{"canonicalId":"r3a:mining-workshop:mountain:small:1","sourceVersion":"9826edaee3a8a949059ddf1dc601b97e11e4aa5bc0ac69f652ad31cd8720e4c4","origin":[78055,10,101078],"turns":0},"bankPin":"78a220482f83dfbbd5867745c8ca9c409869480f50629d79405afcdb385790f9","rolePin":"7701159c3f95069e321898d145b2a1bd8c252b8cf07b6ce4b3213fc907588f66","rawPlanPin":"df4551c89023935ebfd21f1f1ff4499e348f1454225e3e6833d4a20f8d09b907","pairPin":"d57509fce17592adf541113fc7cc9aaabf2b0d145eb1bb931ab16be8c8521b7f","nativePin":"3cdd31938a4408fecd6e91638ba7a983429690c91a88cc1b47e96e3c351bb2a9","placementPin":"d0afcdaae3b33d8cc8e9bb4c1052b1118bc4caa0391fc08b62cc86b4cb20e496","pavingPin":"90740b72920f14c1f1f34c3b78c50f9606de8a8fa6971815904a119224fc6dae","partitionPin":"b1e0e778fbb854d25e5d22255069063a455f4360153c9a1ca614892d5aca20ef","roadEdits":[{"at":[78067,9,101110],"prior":400,"state":{"id":71,"rotation":0}}],"roadLinks":[[[78067,10,101109],[78067,10,101110],[78067,10,101111],[78067,11,101112],[78067,12,101113]]],"actualStockRoadReplay":{"ok":true},"fullOwnerColumnsSha256":"9c15f6010ff219a56b7f24676ee742b5265cbd4cfa5bda4e19b6c325742b82c5","fullOwnerColumns":883,"actualApproach":{"kind":"candidate-only-stock-native-entrance-course","version":1,"scope":{"seed":354319,"generator":"mythwrought-world-ascension-v120","site":"civ:surface-v1:354319:101:131"},"classification":"village","plot":{"canonicalId":"r3a:mining-workshop:mountain:small:1","sourceVersion":"9826edaee3a8a949059ddf1dc601b97e11e4aa5bc0ac69f652ad31cd8720e4c4","origin":[78055,10,101078],"turns":0},"contractSha256":"2f9837673fe43889d54bf386c8a6756a3f289fde2e3b93eff32478d652be907a","placementSha256":"d0afcdaae3b33d8cc8e9bb4c1052b1118bc4caa0391fc08b62cc86b4cb20e496","mountedImageSha256":"ce3371d61b9d6acddedb40b579287c969908cd980566d649757cecbe77b0e7a5","walkedStage":"placement","winner":{"entrance":{"index":0,"at":[78067,12,101104],"facing":"south"},"offset":0.1,"roadStart":{"x":78067,"feet":10,"z":101109},"approachRoadEnd":{"x":78067,"feet":10,"z":101109},"course":[{"x":78067,"feet":10,"z":101109},{"x":78067.1,"feet":10,"z":101109},{"x":78067.1,"feet":10,"z":101108},{"x":78067.1,"feet":10,"z":101107},{"x":78067.1,"feet":10,"z":101106},{"x":78067.1,"feet":11,"z":101105},{"x":78067.1,"feet":11.5,"z":101104},{"x":78067,"feet":11.5,"z":101103}],"forward":{"ok":true,"frames":88,"reached":8,"reason":null},"reverse":{"ok":true,"frames":120,"reached":8,"reason":null}}}});
function exactNaturalCompanionRoad({nativeBytes,pairBytes,native,stage,scope,plot,work,placement,paving}){const p=exactNaturalCompanionRoadProof;return sha(nativeBytes)===p.nativePin&&sha(pairBytes)===p.pairPin&&sha(placement)===p.placementPin&&sha(paving)===p.pavingPin&&scope.seed===p.scope.seed&&scope.generator===p.scope.generator&&scope.site===p.scope.site&&Object.keys(scope).length===Object.keys(p.scope).length&&JSON.stringify(plot)===JSON.stringify(p.plot)&&work.canonicalId===p.source.id&&work.sourceVersion===p.source.version&&work.placementContractSha256===p.source.contract&&work.occupation==='mining-workshop'&&native.underlyingActualSha256===p.rawPlanPin&&native.actualRoleReceiptSha256===p.rolePin&&stage.road.length===1&&JSON.stringify(stage.road)===JSON.stringify(p.roadEdits)&&p.roadLinks.length===1&&p.roadLinks[0].length===5&&p.actualStockRoadReplay.ok===true&&p.fullOwnerColumns===883&&JSON.stringify(native.results[0].accepted.publicApproachCourse)===JSON.stringify({...p.actualApproach,companionPavingSha256:p.pavingPin});}
export function verifyMaterialWorkshopNative(nativeBytes, pairBytes) {
  const native = JSON.parse(nativeBytes), {placement, paving} = JSON.parse(pairBytes);
  const scope = villagePlacementStageScope(placement);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope), 'Expected the original placement and its own road');
  const {stage} = openVillagePlacementStage(paving, scope);
  assert.equal(stage.plots.length, 1);
  const [plot] = stage.plots;
  const work = materialWorkshops.find(r => r.canonicalId === plot.canonicalId && r.sourceVersion === plot.sourceVersion);
  assert.ok(work && allowsNewAlphaBuilding(work), 'Expected an exact Alpha material workshop');
  assert.deepEqual([native.builderHead, native.builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
  assert.deepEqual([native.seed, native.generator, native.site.id, native.site.biome, native.site.classification],
    [scope.seed, generator, scope.site, work.biome, work.classification]);
  assert.equal(scope.generator, generator);
  assert.ok(native.saveUnchanged === true && native.productionQualified === false && native.results.length === 1);
  assert.ok(native[work.classification + 'ModuleProbe'] === true && native.requestedTurn === 0 && (stage.road.length >= 2 || exactNaturalCompanionRoad({nativeBytes,pairBytes,native,stage,scope,plot,work,placement,paving})));
  const [row] = native.results;
  assert.deepEqual([row.canonicalId, row.sourceVersion, row.state], [work.canonicalId, work.sourceVersion, 'native-placement']);
  assert.equal(row.producerId, work.producerId);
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
  const work = materialWorkshops.find(r => r.canonicalId === id);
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
  const resultPins = verifyMaterialWorkshopNative(native, pair);
  await writeFile(join(out, 'pair.json'), pair, {flag:'wx'});
  console.log(JSON.stringify(resultPins));
}
