import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {createOrdinaryHearthReceiving} from '../../src/civilization/ordinary-desert-production.mjs';
import {readProductionResidenceCatalog} from '../../src/civilization/desert-village-residents.mjs';
import {fixtureOverlays as stockFixtures} from '../../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import {checkAuthoredUpperRoute} from './pending-prestige-source.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const same=(a,b)=>hash(a)===hash(b);
const slice=x=>({original:x.original,staticPlacements:x.staticPlacements,doors:x.doors});
export function requiresPassiveReceivingParity(entry){return entry?.role==='passive-public-access'&&/^r1:lighthouse:/.test(entry.canonicalId);}
/** Only authenticated actual frozen mount shapes, never candidate-authored overrides. */
export function describePendingReceivingParity({source,mounted,installed}){
 assert(mounted&&installed&&source.canonicalId===mounted.original.id&&hash(mounted.original)===source.sourceVersion);
 assert(same(installed.original,mounted.original));
 const expected=slice(mounted),actual=slice(installed),equal=same(expected,actual);
 const result={state:equal?'receiving-parity-current':'receiving-registration-required',source,expectedDoorSha256:hash(expected.doors),installedDoorSha256:hash(actual.doors),expectedOverlaySha256:hash(expected),installedOverlaySha256:hash(actual),doorCount:expected.doors.length,authority:false};
 if(equal)return result;
 // Exact paired source with unchanged static geometry may be registered without inventing any optional fixture.
 // An intentional empty opening is never populated; altered variant/static geometry needs its own actual reviewed registration.
 if(expected.doors.length>0&&same(expected.staticPlacements,mounted.original.placements)&&same(actual.staticPlacements,expected.staticPlacements))
   result.requiredRegistration={sourceVersion:source.sourceVersion,overrides:[],pairedDoors:structuredClone(expected.doors)};
 else if(source.canonicalId==='r1:lighthouse:desert:small:001'&&source.sourceVersion==='e6a6c7352ab3ed5a0b696c709d25b415e5574449e5631e11dab664a39b2efbdc'&&source.placementContractSha256==='07432867354abb7db80225ef270367068a1e8e2ab3b61d38d838b05251fd7903'&&expected.doors.length===0&&actual.doors.length===0){
   const row=actual.staticPlacements[1612],replacement=expected.staticPlacements[1612],patched=structuredClone(actual.staticPlacements);
   assert(row.asset==='pack5:080'&&row.at.join()==='18,1,10'&&row.orientation==='north'&&row.variant===undefined&&same(replacement,{...row,variant:'hearth-running-bond'}),'Dunespire exact approved fixture differs');
   patched[1612]={...row,variant:'hearth-running-bond'};assert(same(patched,expected.staticPlacements),'Dunespire receiver changed another cell');
   result.requiredRegistration={sourceVersion:source.sourceVersion,overrides:[[1612,{variant:'hearth-running-bond'}]]};
 }else result.state='receiving-mismatch-requires-exact-registration';
 return result;
}
export function receivingExpectation(entry,mounted){
 return {canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,classes:[...entry.classes],turns:[...entry.placement.orientations],doorSha256:hash(mounted.doors),overlaySha256:hash(slice(mounted))};
}
export function verifyExactMountedReceiving(expected,actual){assert.deepEqual(slice(actual),slice(expected),'Actual staged production receiving overlay differs: '+expected.original.id);return true;}
export function verifyReceivingScope(entry,sites){
 const contractPin=hash(entry.placement),turns=new Set();
 assert(sites.length>0,'Missing reviewed receiving sites');
 for(const site of sites){
  assert(site.subject?.canonicalId===entry.canonicalId&&site.subject.sourceVersion===entry.sourceVersion&&site.subject.role===entry.role&&
   site.subject.placementContractSha256===contractPin&&site.scope.biome===entry.biome&&entry.classes.includes(site.scope.classification),'Receiving parity site/source/role/class/contract mismatch');
  const turn=site.scope.turns;assert([0,1,2,3].includes(turn),'Invalid witnessed quarter-turn');
  // This gate does not choose turn zero or impose a new angle cap. It compares the exact owner-reviewed
  // source-bound contract in both receipts and the staged row. All of its proven quarter-turns are supported.
  assert(entry.placement.orientations.includes(turn),'Staged source contract excludes the actual witnessed quarter-turn: '+turn+'; retain the correct per-turn stock contract');turns.add(turn);
 }return [...turns];
}
/** Final guard runs against the exact staged production catalog and real production receiver factory.
 * No world, no receipt issuance. Missing frozen paired registration becomes a real staged registry row,
 * never a temporary reviewer-only overlay. All previous fixture rows remain byte-semantically identical.
 */
export async function stagePassiveReceivingParity({catalog,plans,fixtures=stockFixtures,residences}){
 if(!plans.length)return {fixtures,changed:[],verified:[]};
 residences??=await readProductionResidenceCatalog();
 const next=structuredClone(fixtures),changed=[],verified=[];
 for(const {entry,sites,mounted} of plans){
   const {canonicalId:id,sourceVersion,placement,role,classes,biome}=entry;
   assert(role==='passive-public-access','Receiving parity role mismatch');const witnessedTurns=verifyReceivingScope(entry,sites);
   assert.equal(hash(mounted.original),sourceVersion);assert.equal(mounted.original.id,id);
   const row=catalog.get(id);
   assert(row&&row.sourceVersion===sourceVersion&&same(row.placement,placement)&&same(row.settlements,classes)&&row.biome===biome,'Staged source/class/turn contract mismatch');
   for(const classification of classes)assert(catalog.query({biome,settlement:classification,category:row.category}).includes(row),'Staged catalog cannot select reviewed source/class');
   const blueprint=await catalog.loadBlueprint(id,{settlement:classes[0],version:sourceVersion});
   assert(blueprint&&same(blueprint,mounted.original),'Staged actual source payload differs');
   let receiver=createOrdinaryHearthReceiving(catalog,residences,next),actual=receiver.build(blueprint);
   const status=describePendingReceivingParity({source:{canonicalId:id,sourceVersion,placementContractSha256:hash(placement)},mounted,installed:actual});
   if(status.state!=='receiving-parity-current'){
     assert(status.requiredRegistration&&!Object.hasOwn(next,id),'Missing or mismatching exact production receiving registration: '+id);
     next[id]=status.requiredRegistration;changed.push(id);
     receiver=createOrdinaryHearthReceiving(catalog,residences,next);actual=receiver.build(blueprint);
   }
   verifyExactMountedReceiving(mounted,actual);
   if(row.category==='lighthouse')for(const turns of witnessedTurns)checkAuthoredUpperRoute(blueprint,actual,turns);
   verified.push(receivingExpectation(entry,actual));
 }
 // Do not allow the receiver to overwrite or remove any prior registered fixture.
 for(const [id,prior] of Object.entries(fixtures))assert.deepEqual(next[id],prior,'Existing production receiving fixture changed');
 return {fixtures:next,changed,verified};
}

/** Called during staging seal packaging: verify actual production files, not the writer's proposed overlay. */
export async function verifyStagedProductionReceivingDecision(root){
 const area=resolve(root,'assets/civilization/ordinary-desert-production'),raw=await readFile(resolve(area,'decision.json')),decision=JSON.parse(raw);
 const entries=decision.entries?.filter(x=>x.productionReceivingParity)??[];if(!entries.length)return {verified:[]};
 const approval=JSON.parse(gunzipSync(await readFile(resolve(area,'production-approvals.json.gz'))));
 const {openOrdinaryDesertProduction}=await import(pathToFileURL(resolve(root,'src/civilization/ordinary-desert-production.mjs')));
 const assets=pathToFileURL(resolve(root,'assets/civilization')+'/');
 const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
 return verifyProductionReceivingDecision({decisionBytes:raw,approval,stock});
}
export async function verifyProductionReceivingDecision({decisionBytes:raw,approval,stock}){
 const decision=JSON.parse(raw),entries=decision.entries?.filter(x=>x.productionReceivingParity)??[],verified=[];
 for(const e of entries){const expected=e.productionReceivingParity,id=e.canonicalId,row=stock.catalog.get(id),approved=approval.admissions.find(x=>x.canonicalId===id);
  assert(approved?.receipts?.approval==='sha256:'+createHash('sha256').update(raw).digest('hex')+'#'+id,'Staged receiving decision not bound to production approval');
  assert(e.role==='passive-public-access'&&row?.sourceVersion===e.sourceVersion&&same(row.settlements,e.classes)&&hash(row.placement)===e.placementContractSha256,'Staged receiving source/class/turn mismatch');
  const b=await stock.catalog.loadBlueprint(id,{settlement:e.classes[0],version:e.sourceVersion}),actual=stock.buildHearthsDoorSuccessor(b);
  const observed=receivingExpectation({...e,placement:row.placement},actual);assert.deepEqual(observed,expected,'Staged commit lost/mismatched actual production receiving fixture: '+id);verified.push(id);
 }return {verified};
}
