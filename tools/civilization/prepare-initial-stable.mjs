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
import {authoredBareRecessFacing} from '../../src/civilization/authored-bare-recess.mjs';
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import {housePositions} from '../../src/civilization/hearth-materializer.mjs';
import {inspectPrimarySettlementSite,matchesPrimarySettlementBiome,settlementClassAtRegion} from '../../src/civilization/site-discovery.mjs';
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
  if(canonicalId==='r1:stable:snow:medium:002'){
    const {openIcepathStable}=await import('./pending-icepath-stable-source.mjs');
    return openIcepathStable(builder,{canonicalId,sourceVersion,placementContractSha256});
  }
  if(canonicalId==='r1:stable:enchanted-forest:small:001'){
    const {openMossbridgeSource}=await import('./pending-mossbridge-source.mjs');
    return openMossbridgeSource(builder,{canonicalId,sourceVersion,placementContractSha256});
  }
  if(canonicalId==='r1:stable:desert:medium:002'){
    const {openSandwayStable}=await import('./pending-sandway-stable-source.mjs');
    return openSandwayStable(builder,{canonicalId,sourceVersion,placementContractSha256});
  }
  if(canonicalId==='r1:stable:desert:medium:001'){
    const {openOchreshadePairedStable}=await import('./pending-ochreshade-stable-source.mjs');
    return openOchreshadePairedStable(builder,{canonicalId,sourceVersion,placementContractSha256});
  }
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

// Placement stages store the turn and origin. Recover an authored side entrance
// before asking the stock house transform to check the exact portal cell.
function stableEntrance(overlay,plot){
  const directions=['north','east','south','west'], bare=authoredBareRecessFacing(overlay.original);
  assert(directions[plot.turns]);
  if(!bare)return {facing:directions[plot.turns]};
  const {width,depth}=overlay.original.footprint;
  const [x,y,z]=overlay.original.portals.find(p=>p.from==='outside').at;
  const [u,v]=orientFoundationContact(x,z,width,depth,plot.turns);
  return {facing:directions[(directions.indexOf(bare.facing)+plot.turns)%4],
    at:[plot.origin[0]+u,plot.origin[1]+y,plot.origin[2]+v]};
}

/** Compare the authored certified local cells through the same stock Hearth transform as actual placement. */
export function verifiedStablePenColumns({overlay,plot,certified,expected}){
 const {at}=housePositions(overlay,{...plot,entrances:[stableEntrance(overlay,plot)]});
 const rotated=certified.map(r=>{const [x,,z]=at(r.at);return column([x-plot.origin[0],z-plot.origin[2]]);}).sort();
 assert.deepEqual(rotated,expected.map(column).sort(),'Incomplete or wrong-turn authored pen');
 return true;
}
/** The whole shelter on the real staged ground: every registered floor and roof cell, and a cow's walk into each pen and back. */
export async function inspectStagedStable({blueprint,policy,mount,explicitPolicy:sourcePolicy},{paving,scope},onCheck=()=>{}){
  onCheck('verify-stable-plot-identity');
  const {stage:{plots}}=openVillagePlacementStage(paving,scope),[plot]=plots;
  assert(plots.length===1&&plot.canonicalId===policy.canonicalId&&plot.sourceVersion===policy.sourceVersion&&plot.turns===policy.turns);
  onCheck('verify-stable-saved-world');
  return inspectSavedVillageStage(paving,world=>{
    const explicitPolicy=sourcePolicy===true||policy.canonicalId==='r1:stable:desert:small:004'&&policy.sourceVersion==='0cbaafe910ea32b4c6bda36abae6166f21fdfb1cf45a2d1d7a61cdaecdb1f1e1'||policy.canonicalId==='r1:stable:desert:medium:001'&&policy.sourceVersion==='586794cc6570ca112d5a1cd1ca4cd78d9271b694dfa5fae8f025d3316875d81d';
    onCheck('verify-stable-stock-shelter-owner');
    const stockShelter=explicitPolicy?openStandaloneStableShelter(world,plot,()=>true,policy):inspectRegionalStableShelter(world,plots);
    assert(stockShelter,'The stock shelter owner does not find every floor and roof cell');
    onCheck('verify-stable-native-animal-route');
    const overlay=mount(blueprint);
    const shelter=verifyOriginalStableShelter(world,blueprint,{...plot,entrances:[stableEntrance(overlay,plot)]},overlay,explicitPolicy?policy:undefined);
    onCheck('verify-stable-complete-pen-coverage');
    assert(shelter.liveCoverage&&shelter.pens.length===policy.penNames.length);
    const pens=policy.penNames.map((name,i)=>{
      const {stance,certified}=shelter.pens.find(pen=>pen.room===name);
      verifiedStablePenColumns({overlay,plot,certified,expected:policy.columnsByPen[i]});
      return {name,columns:certified.length,stance};
    });
    return {animal:shelter.animal,pens,columns:pens.reduce((sum,pen)=>sum+pen.columns,0)};
  },{allowCompactPack1:true});
}

/** A failed post-placement assertion is separately retained for the owner, never an eligible pair. */
export async function sealStableNativeResult({pair,summary,output,before,verifyBefore,inspect,phase=()=>{}}){
  await mkdir(output);
  let check='verify-stable-before-banks';
  const onCheck=name=>{check=name;phase(name);};
  try{
    onCheck(check);assert.deepEqual(verifyBefore(),before);
    if(pair){
      onCheck('verify-stable-consecutive-stage-chain');assert(consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope));
      onCheck('verify-stable-plan-digest');assert.equal(sha(pair.planBytes),summary.planSha256);
      summary.shelter=await inspect(pair,onCheck);
      const data=JSON.stringify(pair)+'\n';
      await writeFile(join(output,'pair.json'),data,{flag:'wx'});
      Object.assign(summary,{pairSha256:sha(data),proposal:pair.proposal});
    }
  }catch(error){
    // Keep failed materializer bytes only as a pinned diagnostic; NEVER an accepted pair.
    // No raw stack, message or save appears in the emitted summary.
    if(error.code!=='ERR_ASSERTION')throw error;
    const reasons=[['The stock shelter owner does not find every floor and roof cell','stock-shelter-owner-incomplete'],['No reversible native cow route to the original covered pen','no-reversible-cow-pen-route'],['No grounded livestock stance inside the original aisle','no-grounded-cow-aisle'],['No reached authored passage to the original covered pen','unreached-authored-pen-portal'],['The native pen does not meet the live shelter contract','live-shelter-contract-mismatch'],['Incomplete or wrong-turn authored pen','wrong-turn-or-incomplete-pen']];
    const reason=reasons.find(([message])=>error.message.startsWith(message))?.[1]??'assertion-refused';
    Object.assign(summary,{ok:false,state:'stable-final-verification-refused',diagnosticFailure:{check,reason,code:error.code}});
    if(pair){const data=JSON.stringify({schema:'mythwrought.stable-failed-stage-diagnostic.v1',authority:false,admitted:false,check,materializerResult:pair})+'\n';if(Buffer.byteLength(data)<=8*1024*1024){await writeFile(join(output,'failed-stage-candidate.json'),data,{flag:'wx'});summary.diagnosticFailedPairSha256=sha(data);}}
  }
}

async function run(){
  const start=performance.now(),phase=name=>process.send({phase:name}),budget=Number(process.env.MW_PRESTIGE_WORKER_BUDGET_MS);
  const [file,pin,output,builder,...extra]=process.argv.slice(2);
  assert(builder&&!extra.length&&budget>0,'REQUEST.json REQUEST_SHA256 NEW_FOLDER BUILDER');
  phase('verify-input-and-catalog');
  const bytes=await readFile(file);
  assert.equal(sha(bytes),pin);
  const request=JSON.parse(bytes);
  const {seed,before,beforeSha256,source,bounds}=request;
  let {site,siteSha256}=request;
  const prospect=request.schema==='mythwrought.sandway-stock-prospect.v1';
  assert.equal(hash(before),beforeSha256);
  if(prospect){
    assert.equal(source.canonicalId,'r1:stable:desert:medium:002');assert.equal(site,undefined);assert.equal(siteSha256,undefined);
    assert.equal(request.baseline,'ca9ad7d00081864eb95ed57f7f8fbb1e95a3dc75');
    assert.equal(sha(await readFile(new URL('assets/civilization/ordinary-desert-production/production-approvals.json.gz',root))),request.approvalPin);
    assert(request.region.length===2&&request.region.every(Number.isSafeInteger));
    assert.equal(request.siteId,'civ:surface-v1:'+ [seed,...request.region].join(':'));
    assert.equal(settlementClassAtRegion(seed,...request.region),'village');
    assert(matchesPrimarySettlementBiome(seed,...request.region,'desert'));
  }else assert.equal(hash(site),siteSha256);
  assert.deepEqual(Object.keys(before).sort(),['base','manual14','pack2','pack3','pack5','profile']);
  const assets=new URL('assets/civilization/',root);
  const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const base=stock.catalog.get(source.canonicalId);
  assert(stock.allowsNewAlphaBuilding(source));
  assert(base&&!base.sourceVersion&&!base.settlements.length,'Already offered');
  phase('verify-frozen-source');
  const stable=await openPendingStable(builder,source);
  if(prospect) assert.equal(stable.sourceBindingSha256,request.sourceBindingSha256);
  phase('open-and-mount-world');
  const storage=draftVillagePlacementStorage(seed,before),{world,source:bank}=openM2World(storage,planM2WorldChoice(String(seed)));
  assert(bank==='primary'&&world.seed===seed);
  if(prospect){
    phase('inspect-stock-primary-desert-village');
    const actual=inspectPrimarySettlementSite(world,...request.region);
    if(!actual.site){await mkdir(output);const refused={ok:false,state:'stock-primary-desert-village-refused',refusal:actual.refusal,siteId:request.siteId,inputSha256:pin,authority:'detached-only',admitted:false};await writeFile(join(output,'summary.json'),JSON.stringify(refused,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(refused));process.exitCode=1;return;}
    site=actual.site;assert.equal(site.id,request.siteId);assert.equal(site.biome,'desert');siteSha256=hash(site);
  }
  assert(site.classification==='village'&&stock.acceptsSite(site));
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const {pair,...summary}=await planInitialPrestigeFrontage({world,storage,site,siteSha256,source,catalog:stable.catalog,beforeSha256,bounds,
    stageVillageHill:true,onPhase:phase,lotBudget:createPrestigeLotBudget(()=>performance.now(),start+budget),buildHearthsDoorSuccessor:stable.mount});
  phase('verify-and-seal-detached-result');
  await sealStableNativeResult({pair,summary,output,before,verifyBefore:()=>readVillagePlacementSave(storage,seed,{includePack3:true}),inspect:(p,onCheck)=>inspectStagedStable(stable,p,onCheck),phase});
  if(prospect) await writeFile(join(output,'stock-descriptor.json'),JSON.stringify({site,siteSha256,inputSha256:pin})+'\n',{flag:'wx'});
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
