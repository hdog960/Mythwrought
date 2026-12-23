// One pending stable, its reviewed stall dividers and its own first road in an ordinary Village, within the stock 90 second
// lot limit. Detached: it writes only its new folder, and gives no approval, shelter grant or site grant.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {pins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {inspectRegionalStableShelter,openStandaloneStableShelter} from '../../src/civilization/icetrail-animal-shelter.mjs';
import {openOrdinaryDesertProduction} from '../../src/civilization/ordinary-desert-production.mjs';
import {originalRegionalStableShelters} from '../../src/civilization/original-stable-shelters.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {verifyOriginalStableShelter} from './original-stable-shelter.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {planInitialPrestigeFrontage} from './plan-initial-prestige-frontage.mjs';
import {createPrestigeLotBudget} from './prestige-lot-budget.mjs';
import {runSupervisedInitialPrestige} from './prestige-lot-supervisor.mjs';
import {inspectSavedVillageStage} from './village-plot-replay.mjs';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hash=value=>sha(JSON.stringify(value));
const root=new URL('../../',import.meta.url),column=([x,z])=>x+','+z;

// A legacy stable authors each two-cell stall divider as two unresolved cells, so the plain native audit refuses it.
// This names the one reviewed receipt that pairs them. The stock overlay checks every pair against the original again.
export const reviewedStables=Object.freeze({'r1:stable:enchanted-forest:medium:002':Object.freeze({
  receipt:'docs/developer-checkpoints/evidence/2026-12-15/business-forest-medium-stable-002-reviewed-divider-receipt.json',
  sha256:'dfd2d947439dfe8aaae1ee751fb5784cd79a1aeb38f024284d102220128736c2'})});

/** The exact frozen original with its reviewed fixtures, its stock contract and the pens that the game already registers. */
export async function openPendingStable(builder,{canonicalId,sourceVersion,placementContractSha256}){
  if(canonicalId==='r1:stable:desert:small:004'){
    const {openDuneshadeFourBaySource}=await import('./pending-duneshade-four-bay-source.mjs');
    return openDuneshadeFourBaySource(builder,{canonicalId,sourceVersion,placementContractSha256});
  }
  if(canonicalId==='r1:stable:enchanted-forest:medium:005'){
    const {openBrambleclaspSource}=await import('./pending-brambleclasp-source.mjs');
    return openBrambleclaspSource(builder,{canonicalId,sourceVersion,placementContractSha256});
  }
  const reviewed=reviewedStables[canonicalId];
  const policy=originalRegionalStableShelters.find(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion&&row.turns===0);
  assert(reviewed&&policy,'No reviewed dividers and registered pens for this exact stable');
  const receipt=await readFile(new URL(reviewed.receipt,root));
  assert.equal(sha(receipt),reviewed.sha256,'Changed divider receipt');
  const fixture=JSON.parse(receipt).reviewed.fixtureOverlays[canonicalId];
  const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(canonicalId);
  assert.equal(frozen.builderHead,pins.expectedBuilderHead);
  const {blueprint}=await readPinnedBlueprint(frozen.inherited,original);
  assert.deepEqual([original.version,hash(blueprint),fixture.sourceVersion],[sourceVersion,sourceVersion,sourceVersion]);
  const load=name=>import(pathToFileURL(resolve(builder,name)));
  const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
  const {planBuildingPlacement}=await load('src/building-pool/unified/placement.mjs');
  const placement=createHearthFixtureContract(blueprint,{sourceVersion,turns:0,
    maxFoundationCells:blueprint.placements.filter(cell=>cell.role==='foundation').length*4});
  assert.equal(hash(placement),placementContractSha256,'Different placement contract');
  const {category,biome,size}=frozen.inherited.get(canonicalId);
  const entry=Object.freeze({canonicalId,sourceVersion,category,biome,size,placement,settlements:Object.freeze(['village'])});
  const exact=(id,o)=>id===canonicalId&&o?.version===sourceVersion&&o.settlement==='village';
  return {policy,blueprint,fixture,
    mount(value){
      assert.equal(hash(value),sourceVersion);
      return buildReviewedHearthOverlay(value,sourceVersion,{fixtureOverlays:{[canonicalId]:fixture}},buildHearthsDoorSuccessor);
    },
    catalog:Object.freeze({get:id=>id===canonicalId?entry:null,loadBlueprint:async(id,o)=>exact(id,o)?blueprint:null,
      planPlacement:(id,o,ground)=>exact(id,o)&&o.turns===0?planBuildingPlacement(placement,{origin:o.origin,turns:0},ground):null})};
}

/** The whole shelter on the real staged ground: every registered floor and roof cell, and a cow's walk into each pen and back. */
export async function inspectStagedStable({blueprint,policy,mount},{paving,scope}){
  const {stage:{plots}}=openVillagePlacementStage(paving,scope),[plot]=plots;
  assert(plots.length===1&&plot.canonicalId===policy.canonicalId&&plot.sourceVersion===policy.sourceVersion&&plot.turns===policy.turns);
  return inspectSavedVillageStage(paving,world=>{
    const stockShelter=policy.canonicalId==='r1:stable:desert:small:004'&&policy.sourceVersion==='0cbaafe910ea32b4c6bda36abae6166f21fdfb1cf45a2d1d7a61cdaecdb1f1e1'?openStandaloneStableShelter(world,plot,()=>true,policy):inspectRegionalStableShelter(world,plots);
    assert(stockShelter,'The stock shelter owner does not find every floor and roof cell');
    const shelter=verifyOriginalStableShelter(world,blueprint,{...plot,entrances:[{facing:'north'}]},mount(blueprint),policy.canonicalId==='r1:stable:desert:small:004'?policy:undefined);
    assert(shelter.liveCoverage&&shelter.pens.length===policy.penNames.length);
    const pens=policy.penNames.map((name,i)=>{
      const {stance,certified}=shelter.pens.find(pen=>pen.room===name);
      assert.deepEqual(certified.map(({at:[x,,z]})=>column([x,z])).sort(),policy.columnsByPen[i].map(column).sort(),'Incomplete pen '+name);
      return {name,columns:certified.length,stance};
    });
    return {animal:shelter.animal,pens,columns:pens.reduce((sum,pen)=>sum+pen.columns,0)};
  },{allowCompactPack1:true});
}

async function run(){
  const start=performance.now(),phase=name=>process.send({phase:name}),budget=Number(process.env.MW_PRESTIGE_WORKER_BUDGET_MS);
  const [file,pin,output,builder,...extra]=process.argv.slice(2);
  assert(builder&&!extra.length&&budget>0,'REQUEST.json REQUEST_SHA256 NEW_FOLDER BUILDER');
  phase('verify-input-and-catalog');
  const bytes=await readFile(file);
  assert.equal(sha(bytes),pin);
  const {seed,before,beforeSha256,site,siteSha256,source,bounds}=JSON.parse(bytes);
  assert.deepEqual([hash(before),hash(site)],[beforeSha256,siteSha256]);
  assert.deepEqual(Object.keys(before).sort(),['base','manual14','pack2','pack3','pack5','profile']);
  const assets=new URL('assets/civilization/',root);
  const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const base=stock.catalog.get(source.canonicalId);
  assert(site.classification==='village'&&stock.acceptsSite(site)&&stock.allowsNewAlphaBuilding(source));
  assert(base&&!base.sourceVersion&&!base.settlements.length,'Already offered');
  phase('verify-frozen-source');
  const stable=await openPendingStable(builder,source);
  phase('open-and-mount-world');
  const storage=draftVillagePlacementStorage(seed,before),{world,source:bank}=openM2World(storage,planM2WorldChoice(String(seed)));
  assert(bank==='primary'&&world.seed===seed);
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const {pair,...summary}=await planInitialPrestigeFrontage({world,storage,site,siteSha256,source,catalog:stable.catalog,beforeSha256,bounds,
    stageVillageHill:true,onPhase:phase,lotBudget:createPrestigeLotBudget(()=>performance.now(),start+budget),buildHearthsDoorSuccessor:stable.mount});
  phase('verify-and-seal-detached-result');
  assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
  await mkdir(output);
  if(pair){
    assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));
    assert.equal(sha(pair.planBytes),summary.planSha256);
    summary.shelter=await inspectStagedStable(stable,pair);
    const data=JSON.stringify(pair)+'\n';
    await writeFile(join(output,'pair.json'),data,{flag:'wx'});
    Object.assign(summary,{pairSha256:sha(data),proposal:pair.proposal});
  }
  Object.assign(summary,{inputSha256:pin,beforeSha256,siteSha256,source,...(stable.sourceBindingSha256?{sourceBindingSha256:stable.sourceBindingSha256}:{dividerReceiptSha256:reviewedStables[source.canonicalId].sha256}),
    fixtureSha256:hash(stable.fixture),milliseconds:Math.round(performance.now()-start),authority:'detached-only',admitted:false});
  await writeFile(join(output,'summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(summary));
  if(!summary.ok)process.exitCode=1;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  if(process.send)await run();
  else{
    const result=await runSupervisedInitialPrestige(process.argv.slice(2),{file:fileURLToPath(import.meta.url),dispatchStart:0,
      onPhase:stage=>process.stderr.write(JSON.stringify({prestigeLotPhase:stage})+'\n')});
    process.stderr.write(result.stderr??'');
    process.stdout.write(result.stdout??JSON.stringify({ok:false,state:result.state,timing:result.timing})+'\n');
    process.exitCode=result.code;
  }
}
