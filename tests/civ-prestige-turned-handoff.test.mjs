// Launcher and review geometry at real turns. Real originals, published evidence and real recorded sites. No browser, no writes.
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
import {draftVillagePlacementStorage} from '../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {physicalRegionAt} from '../src/world-height.mjs';
import {checkGeneratedTreeBearing} from '../tools/civilization/generated-tree-bearing-repair.mjs';
import {planInitialPrestigeFrontage} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
import {inspectInstalledPrestigeEvidence} from '../tools/civilization/prepublish-prestige.mjs';
import {checkTurnedStage,lighthouseSignalText,orientPrestigeOriginal,selectNativeTurnProof} from '../tools/civilization/prestige-pose.mjs';
import {selectPrestigeOwnerRoute} from '../tools/civilization/select-prestige-owner-route.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'), hash=value=>sha(JSON.stringify(value));
const evidence=new URL('../docs/developer-checkpoints/evidence/',import.meta.url), folder=new URL('2026-12-22/mountain-lighthouse002-catalog/',evidence);
const request=async site=>JSON.parse(await readFile(new URL('2026-12-20/glowglass-catalog/'+site+'/request.json',evidence)));
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
  fetcher:async path=>new Response(await readFile(new URL('../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
const center=([x,y,z])=>[x+.5,y,z+.5], turnedHouse='r1:house:enchanted-forest:small:010';
async function load(id){
  const {sourceVersion,placement}=stock.catalog.get(id), original=await stock.catalog.loadBlueprint(id,{version:sourceVersion,settlement:'village'});
  return {original,sourceVersion,contract:placement,mounted:stock.buildHearthsDoorSuccessor(original)};
}
async function plan(site,exactOrigin,orientations){
  const {seed,before,site:place}=await request(site), entry=stock.catalog.get(turnedHouse);
  const storage=draftVillagePlacementStorage(seed,before),{world}=openM2World(storage,planM2WorldChoice(String(seed)));
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  // `orientations` changes what the contract claims. The stock catalog still places only the turns it really proves.
  const placement=orientations?{...entry.placement,orientations}:entry.placement;
  const catalog={...stock.catalog,get:id=>id===turnedHouse?{...entry,placement}:stock.catalog.get(id)};
  return planInitialPrestigeFrontage({world,storage,site:place,siteSha256:hash(place),catalog,beforeSha256:hash(before),
    source:{canonicalId:turnedHouse,sourceVersion:entry.sourceVersion,placementContractSha256:hash(placement)},
    bounds:{radius:48,maxColumns:12000,targetScores:50,maxChecks:50,exactOrigin},buildHearthsDoorSuccessor:stock.buildHearthsDoorSuccessor});
}

test('approved turned originals have the stock planner\'s door and footprint, and nothing else is accepted',async()=>{
  const origin=[-1141,20,269];
  for(const [canonicalId,turns] of [['r1:house:desert:small:016',1],['r1:house:desert:medium:011',2],['r1:house:desert:small:015',3]]){
    const {original,sourceVersion,contract}=await load(canonicalId), plot={canonicalId,sourceVersion,origin,turns};
    const {threshold,globalAt,lip,facesDoor,orientation}=orientPrestigeOriginal(original,plot,contract);
    const planned=stock.catalog.planPlacement(canonicalId,{origin,turns,version:sourceVersion,settlement:'village'},{isClear:()=>true,
      canUseEntrance:()=>true,canConnectRoad:()=>true,surfaceAt:()=>({topY:origin[1]-1,bearing:true,kind:contract.surfaceKinds[0]})});
    assert.deepEqual(threshold,{at:planned.entrances[0].at,facing:planned.entrances[0].facing});
    const {min,max}=orientation.footprint;
    assert.ok(original.placements.every(({at})=>{const [x,,z]=globalAt(at);return x>=min[0]&&x<max[0]&&z>=min[1]&&z<max[1];}));
    const [x,y,z]=center(threshold.at), [dx,dz]=[lip[0]-threshold.at[0],lip[1]-threshold.at[2]];
    assert.deepEqual([8,-60,0].map(n=>facesDoor([x+n*dx,y,z+n*dz])),[true,false,false]);
    assert.throws(()=>orientPrestigeOriginal(original,plot),/needs its placement contract/);
    assert.throws(()=>orientPrestigeOriginal(original,{...plot,turns:(turns+1)%4},contract),/is not allowed/);
    assert.throws(()=>orientPrestigeOriginal(original,{...plot,sourceVersion:sha('other')},contract),/Different contract source/);
    assert.throws(()=>orientPrestigeOriginal(original,plot,{...contract,entrances:[{...contract.entrances[0],at:[1,1,1]}]}),/Different authored entrance/);
  }
});

test('the published Mountain lighthouse runs keep their geometry and their own launcher',async t=>{
  const read=name=>readFileSync(new URL(name,folder)), artifact=digest=>{const b=read('artifacts/'+digest);assert.equal(sha(b),digest);return b;};
  const entry=JSON.parse(read('entry.unsigned.json')), {sites}=JSON.parse(read('mountain-lighthouse-owner-index-1506.json'));
  const {original,contract,mounted}=await load(entry.canonicalId), seen=new Set();
  const current=sha(readFileSync(new URL('civ-prestige-initial-road-browser.mjs',import.meta.url)));
  for(const {file,launch} of sites){
    const receipt=JSON.parse(read(file)), report=JSON.parse(artifact(receipt.evidence.gameplay.artifactSha256)), launcher=JSON.parse(artifact(launch)).launcherSha256;
    const {globalAt,pointAt,threshold}=orientPrestigeOriginal(original,report.plot,contract), {stairs,upperWalk}=original.architecturalIdentity.upperRoute;
    const {at,facing}=report.mounted.walk.entrance, climb=stairs.map(s=>s.landing).concat(upperWalk.slice(1)).map(p=>pointAt(center(p)));
    assert.deepEqual([threshold,mounted.doors[0].cells.map(globalAt),climb],[{at,facing},report.beacon.cells,report.route.slice(-climb.length)]);
    const inspect=(receipt,change=b=>b,used=new Set())=>inspectInstalledPrestigeEvidence(receipt,digest=>
      digest===receipt.evidence.gameplay.artifactSha256?change(artifact(digest)):artifact(digest),entry,mounted,launch,used,launcher);
    // A run is bound to the launcher that made it. With that launcher in place it must still pass. Otherwise custody refuses.
    if(current===launcher)assert.equal(inspect(receipt,undefined,seen).report.ok,true);
    else assert.throws(()=>inspect(receipt),error=>error.actual===launcher&&error.expected===current);
    t.diagnostic(file+(current===launcher?' accepted with its own launcher':' needs the launcher that made it'));
    assert.throws(()=>inspect({...receipt,scope:{...receipt.scope,turns:3}}),/not in the reviewed contract/);
    assert.throws(()=>inspect(receipt,b=>JSON.stringify({...JSON.parse(b),orientation:{turns:0}})),/installed orientation/);
  }
});

test('a real turn-three stage holds exactly its authored doors, fixtures and cleared trees',async t=>{
  const {original,contract,mounted}=await load(turnedHouse), {pair}=await plan('site-1',[-1203,12,1937]);
  const planned=JSON.parse(pair.planBytes), [placed,paved]=[pair.placement,pair.paving].map(b=>openVillagePlacementStage(b,pair.scope).stage);
  const {globalAt}=orientPrestigeOriginal(original,placed.plots[0],contract);
  assert.deepEqual([planned.pose.turns,mounted.doors.length],[3,8]);
  for(const {staged} of [placed,paved]){
    checkTurnedStage(staged,mounted,globalAt,3);
    // The right cells with every door and bed left facing its authored side.
    assert.throws(()=>checkTurnedStage(staged,mounted,globalAt,0),/different mounted door/);
    // One door the original does not have, copied from a real one into open ground.
    const bank=JSON.parse(staged.pack2[0]), [[x,y,z,...door]]=bank.cells.filter(c=>c[3]===67);
    bank.cells.push([x-40,y,z,...door]);
    assert.throws(()=>checkTurnedStage({...staged,pack2:[JSON.stringify(bank)]},mounted,globalAt,3),/unauthored door/);
    assert.throws(()=>checkTurnedStage(staged,{...mounted,doors:mounted.doors.slice(1)},globalAt,3),/unauthored door/);
  }
  const trees=checkGeneratedTreeBearing(planned,pair.proposal,placed,paved,contract,'enchanted-forest',original);
  assert.ok(trees.cells>0);
  // The owner route observes exactly the sections the launcher waits for, from stops it accepts as authored floor.
  const route=selectPrestigeOwnerRoute(original,planned.pose);
  assert.deepEqual(route.ownerKeys,[...new Set(original.placements.map(({at})=>physicalRegionAt(...globalAt(at)).key))].sort());
  assert.ok(route.suggestedStops.every(stop=>original.walkable.some(at=>at.every((n,i)=>n===Math.floor(stop[i])))));
  t.diagnostic(JSON.stringify({trees:trees.groups,treeCells:trees.cells,stops:route.suggestedStops.length}));
});


test('a site turn requires exactly its independently certified native snapshot',()=>{
 const digest=sha('native'),canonicalId='r1:house:desert:small:016',sourceVersion=sha('geometry'),producer={blob:'abc',path:'source.mjs'};
 const base={canonicalId,sourceVersion,producer,state:'native-compatible',turns:0,nativeSnapshot:digest,placement:{orientations:[0]},
  fixtureOverrides:[],nativeAccess:{walkableCellsChecked:1}};
 const variant={...base,turns:3,placement:{orientations:[3]},rooms:[{}],nativeAccess:{walkableCellsChecked:4,exteriorWalks:[{frames:8}]}};
 const report={scopeMode:'--selected-houses',results:[{...base,residentialTurns:[variant]}]};
 const req={canonicalId,sourceVersion,contract:variant.placement,turns:3};
 assert.equal(selectNativeTurnProof(report,req),variant);
 assert.equal(selectNativeTurnProof(report,{...req,turns:1}),null);
 assert.equal(selectNativeTurnProof({...report,results:[{...base,residentialTurns:[variant,variant]}]},req),null);
 assert.equal(selectNativeTurnProof({...report,results:[{...base,residentialTurns:[{...variant,producer:{path:'foreign'}}]}]},req),null);
 assert.equal(selectNativeTurnProof({...report,results:[{...base,residentialTurns:[{...variant,nativeAccess:{walkableCellsChecked:4,exteriorWalks:[{frames:0}]}}]}]},req),null);
 assert.equal(selectNativeTurnProof({...report,results:[base]},req),null);
 assert.equal(selectNativeTurnProof({...report,results:[base]},{...req,turns:0,contract:base.placement}),base);
});
test('signal display geometry uses the coordinates of the turned mounted lens',()=>{
 assert.deepEqual([[0,60],[-60,0],[0,-60],[60,0]].map(([dx,dz])=>lighthouseSignalText('Name',[5,30,5],[5+dx,9,5+dz])),
 ['000','090','180','270'].map(bearing=>'Name lighthouse · '+bearing+'° · 60 blocks'));
});