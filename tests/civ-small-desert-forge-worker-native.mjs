import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages,openVillagePlacementStage,villageCohortPlacementOutcome,
  villagePlacementReceiptReference,villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';
import { desertBlacksmithStockPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { inspectOriginalBlacksmithWorkplace,openPlacedDesertSmallBlacksmithWorker } from '../src/civilization/original-blacksmith-workplace.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { openPinnedBuilderSources,readPinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

// node tests/civ-small-desert-forge-worker-native.mjs <pinned-builder> <new-report.json>
const [builder,output]=process.argv.slice(2);
assert.ok(builder&&output);
const folder=new URL('../docs/developer-checkpoints/evidence/2026-12-14/',import.meta.url);
const fixture=JSON.parse(await readFile(new URL('original-desert-small-blacksmith-copperfold-town-stock-fixture.json',folder)));
const {scope}=fixture;
const archive=await readFile(new URL('original-desert-small-blacksmith-copperfold-town-stock-pair.json.gz',folder));
const {placement,paving}=JSON.parse(gunzipSync(archive));
const sha=value=>createHash('sha256').update(value).digest('hex');
const placementSha256=sha(placement);
assert.equal(placementSha256,fixture.observations[0].exactStageSha256);
assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
const {stage}=openVillagePlacementStage(paving,scope);
const [plot]=stage.plots;
const {sources,inherited}=await openPinnedBuilderSources(builder);
const pinned=sources.get(plot.canonicalId);
assert.equal(pinned.version,plot.sourceVersion);
const {blueprint}=await readPinnedBlueprint(inherited,pinned);
const reference=villagePlacementReceiptReference(scope,placementSha256,'placement');
const {source,claim}=villagePlacementReceiptRoute(reference);
const outcome=villageCohortPlacementOutcome(reference,placement);
assert.ok(outcome);
// Model delivery of the exact private stage's receipt. The production worker
// registry, receipt verification, grounded route and workday persistence run as-is.
const receipts={scope,placementSha256,placement:{request:{source,evidence:reference},claim,outcome,revision:1}};
const raw=new Map(),storage={getItem:key=>raw.get(key)??null,setItem:(key,value)=>raw.set(key,value),removeItem:key=>raw.delete(key)};
const {indexedDB,databases}=nativeJournalDatabases();
let loads=0;
const catalog={inspectBlueprint(id,version){
  assert.deepEqual([id,version],[plot.canonicalId,plot.sourceVersion]);
  loads++;
  return blueprint;
},loadBlueprint(){throw Error('A receipt-bound Small worker cannot request a production offer');}};
const host=world=>({getWorld:()=>world,storage,indexedDB,isCurrent:()=>true});
let assignment,route,progress;
await inspectSavedVillageStage(paving,async world=>{
  assignment=await openPlacedDesertSmallBlacksmithWorker(host(world),receipts,[plot],catalog);
  assert.ok(assignment?.isCurrent()&&assignment.isRegistered());
  assert.equal(assignment.id,scope.site+':blacksmith');
  assert.equal(assignment.placementRevision,1);
  assert.equal(assignment.registrationRevision,1);
  assert.equal(assignment.servesAtWorkplace,undefined);
  const course=inspectOriginalBlacksmithWorkplace(world,blueprint,plot);
  assert.deepEqual(course.route,fixture.observations[0].workday.route);
  route=course.route;
  const first=assignment.createWorkday();
  assert.deepEqual([first.start,first.goal,first.intent,first.completedCycles],
    [route[0],route[1],'walk-to-anvil',0]);
  progress={shift:0,waypoint:1,wait:0,position:route[1],completedCycles:0};
  assert.equal(assignment.saveWorkday(progress),true);
  const blocked=await openPlacedDesertSmallBlacksmithWorker(host(world),
    {...receipts,placementSha256:'a'.repeat(64)},[plot],catalog);
  assert.equal(blocked,null);
  const moved=await openPlacedDesertSmallBlacksmithWorker(host(world),receipts,
    [{...plot,origin:[plot.origin[0]+1,...plot.origin.slice(1)]}],catalog);
  assert.equal(moved,null);
  assert.equal(await openPlacedDesertSmallBlacksmithWorker(host(world),receipts,[{...plot,turns:1}],catalog),null);
},{allowCompactPack1:true});
await inspectSavedVillageStage(paving,async world=>{
  const reopened=await openPlacedDesertSmallBlacksmithWorker(host(world),receipts,[plot],catalog);
  assert.deepEqual([reopened.id,reopened.registrationRevision,reopened.placementRevision],
    [assignment.id,assignment.registrationRevision,assignment.placementRevision]);
  const workday=reopened.createWorkday();
  assert.ok(workday.restored);
  assert.deepEqual(workday.snapshot(workday.start),progress);
  const [x,feet,z]=route[0],under=[Math.floor(x),Math.floor(feet),Math.floor(z)];
  assert.equal(world.manual14Layer.remove(under),true);
  assert.equal(reopened.isCurrent(),false);
  assert.equal(reopened.isRegistered(),true);
},{allowCompactPack1:true});
assert.equal(loads,2);
assert.equal(desertBlacksmithStockPolicy(plot.canonicalId),'adventure:ad6:desert-blacksmith-small-workday-v1');
assert.equal(databases.size,1);
await writeFile(output,JSON.stringify({scope,plot,placementSha256,pavingSha256:sha(paving),
  worker:assignment.id,registrationRevision:assignment.registrationRevision,placementRevision:assignment.placementRevision,
  routePositions:route.length,exactWorkdayRecovered:true,interruptedRouteStandsDown:true,replacedReceiptsOrWrongPoseRefused:true,
  commerceRegistered:false,databaseCount:databases.size,scopeOfExecution:'Native authentic geometry and worker contract with modeled IndexedDB requests'},null,2)+'\n',{flag:'wx'});

