// Archived paired-door theater orientation: exact frozen source, rederived turns,
// controlled stone bench only. Never a site receipt, placement or admission.
import test from 'node:test';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import { BLOCK } from '../src/voxel.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { placeVillageTrade, tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { prepareVillageRoad, paveVillageRoad } from '../src/civilization/village-road.mjs';
import { openPendingTheater, theaterInputs, surveyPairedTheater, verifyMountedTheater, hasArchivedAdjacentTheaterLeaves,
  archivedTheaterTurnContracts, theaterTurnBasisLabel } from '../tools/civilization/paired-theater-frontage.mjs';

const id='r2:theater:mountain:small:02';
const version='11302f61e276761a697faf6740fc2dd886874df056531d187fb175b5af8c9119';
const archivedPin='a1bb0f0493b81251917ff7fd501e9cb89be67ec7f777007e96751797ac05fe79';
const hash=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex');
const site0={classification:'village',biome:'mountain'};

async function pending(){
  const {openOrdinaryDesertProduction}=await import('../src/civilization/ordinary-desert-production.mjs');
  const {openPendingPrestigeSources}=await import('../tools/civilization/pending-prestige-source.mjs');
  const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL('../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
  if(!stock.catalog.get(id)?.sourceVersion)return (await openPendingPrestigeSources(process.env.BUILDER,stock)).inspect(id);
  // After actual admission the pending-source API intentionally refuses this id.
  // Keep the historical constructor controls runnable without reopening the catalog.
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs');
  const frozen=await openPinnedBuilderSources(process.env.BUILDER);
  const {fixture,blueprint}=await frozen.inherited.inspectPlacementSource(id,version);
  const {createTradeFixtureContract}=await import(pathToFileURL(resolve(process.env.BUILDER,'tools/building-pool/fixture-placement-contracts.mjs')));
  const fixed={canonicalId:id,sourceVersion:version,placementContractSha256:hash(fixture.placement)};
  const {turnContracts,refusedTurns}=archivedTheaterTurnContracts(blueprint,fixture,createTradeFixtureContract);
  return {alreadyAdmitted:true,report:{initialRequest:{source:fixed},rotatingRequest:{source:{...fixed,turnContracts}},turnContracts,refusedTurns}};
}

test('archived Cragwick: fixed request unchanged, opt-in rotating basis rederived from frozen source',{skip:!process.env.BUILDER},async()=>{
  const {report,alreadyAdmitted}=await pending();
  const fixed=report.initialRequest.source, rotating=report.rotatingRequest.source;
  // The running turn-0 request is byte-identical: no turn basis, same archived pin.
  assert.deepEqual(fixed,{canonicalId:id,sourceVersion:version,placementContractSha256:archivedPin,...Object.fromEntries(
    Object.entries(fixed).filter(([k])=>!['canonicalId','sourceVersion','placementContractSha256'].includes(k)))});
  assert.equal(fixed.turnContracts,undefined);
  if(!alreadyAdmitted){assert.equal(report.intrinsic.siteProofTransferred,false);assert.equal(report.grantsPlacementAuthority,false);}
  assert.deepEqual(rotating,{...fixed,turnContracts:report.turnContracts});
  assert.deepEqual(report.turnContracts.map(r=>r.turns),[0,1,2,3]);
  assert.deepEqual(report.refusedTurns,[]);
  assert.equal(report.turnContracts[0].placementContractSha256,archivedPin);
  const h=await openPendingTheater(process.env.BUILDER,rotating);
  assert.equal(h.turns,undefined,'a rotating handle carries no archived tested turn as a pose');
  assert.equal(h.archivedTurns,0);
  assert.equal(h.turnBasisSha256,hash(report.turnContracts));
  assert.equal(theaterTurnBasisLabel(h),'archived-paired-trade-constructor');
  const input=theaterInputs(h,rotating,site0);
  assert.equal(input.placements.length,4);
  assert.equal(input.expectedNavigation,673);
  assert.equal(input.targets.length,5);
  for(const [i,p] of input.placements.entries()){
    assert.deepEqual(p.orientations,[i]);
    assert.equal(hash(p),report.turnContracts[i].placementContractSha256);
    assert.equal(p.foundations.length,904);
    assert.equal(p.maxFoundationCells,input.placement.maxFoundationCells,'archived budget never widened');
    assert(hasArchivedAdjacentTheaterLeaves(input.blueprint,p));
  }
  // The passive ticket reader keeps both spectator routes and binds the whole basis.
  const {inspectOrdinaryPassiveTheaterSource}=await import('../tools/civilization/ordinary-theater-admission-ticket.mjs');
  const seen=await inspectOrdinaryPassiveTheaterSource(process.env.BUILDER,{producer:'frozen-builder',source:rotating,site:site0});
  assert.deepEqual(seen.turns,report.turnContracts);
  assert.equal(seen.placement.entrances.length,2);
  assert.equal((await inspectOrdinaryPassiveTheaterSource(process.env.BUILDER,{producer:'frozen-builder',source:fixed,site:site0})).turns.length,1);
  // Fixed and rotating handles never cross.
  assert.throws(()=>theaterInputs(h,fixed,site0),/foreign/);
  const fh=await openPendingTheater(process.env.BUILDER,fixed);
  assert.equal(fh.turns,0);
  assert.throws(()=>theaterInputs(fh,rotating,site0),/foreign/);
  // Any changed, dropped, reordered or widened basis is refused before a world opens.
  const bad=[
    report.turnContracts.map((r,i)=>i===1?{...r,placementContractSha256:hash({...input.placements[1],maxFoundationCells:3001})}:r),
    report.turnContracts.slice(0,3),
    [report.turnContracts[1],report.turnContracts[0],...report.turnContracts.slice(2)],
    [...report.turnContracts,report.turnContracts[3]],
  ];
  for(const turnContracts of bad)
    await assert.rejects(openPendingTheater(process.env.BUILDER,{...fixed,turnContracts}),/changed archived theater orientation basis/);
  await assert.rejects(openPendingTheater(process.env.BUILDER,{...rotating,placementContractSha256:report.turnContracts[1].placementContractSha256}));
});

test('archived turn helper refuses a moved leaf or a changed archived contract',{skip:!process.env.BUILDER},async()=>{
  const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs');
  const frozen=await openPinnedBuilderSources(process.env.BUILDER);
  const {fixture,blueprint}=await frozen.inherited.inspectPlacementSource(id,version);
  const {createTradeFixtureContract}=await import(pathToFileURL(resolve(process.env.BUILDER,'tools/building-pool/fixture-placement-contracts.mjs')));
  assert.equal(archivedTheaterTurnContracts(blueprint,fixture,createTradeFixtureContract).turnContracts.length,4);
  const doors=blueprint.openings.filter(o=>o.type==='entrance'),rest=blueprint.openings.filter(o=>o.type!=='entrance');
  assert.throws(()=>archivedTheaterTurnContracts({...blueprint,openings:[...rest,doors[0],{...doors[1],x:doors[1].x+2}]},fixture,createTradeFixtureContract));
  assert.throws(()=>archivedTheaterTurnContracts(blueprint,{...fixture,placement:{...fixture.placement,foundations:fixture.placement.foundations.slice(1)}},createTradeFixtureContract),/changed archived theater foundations/);
  assert.throws(()=>archivedTheaterTurnContracts(blueprint,fixture,()=>{throw new Error('no constructor');}));
});

for(const turns of [0,1,2,3]) test('archived Cragwick mounted at turn '+turns+': both leaves, shared road, all targets',{skip:!process.env.BUILDER},async t=>{
  const {report}=await pending();
  const source=report.rotatingRequest.source;
  const h=await openPendingTheater(process.env.BUILDER,source);
  const site={...site0};
  const input=theaterInputs(h,source,site),{blueprint}=input;
  const contract=input.placements[turns];
  const origin=[-545,17,112],[w,,d]=contract.dimensions,[x,y,z]=origin;
  site.center=[x+Math.floor((turns%2?d:w)/2),y,z+Math.floor((turns%2?w:d)/2)];
  const base=new FourRegionWorld(179,fourRegionProfile(179,'mythwrought-world-ascension-v1'));
  const orient=tradePlacementTransform(blueprint,{origin,turns});
  const below=new Set(contract.foundations.map(([a,b])=>orient([a,0,b]).join(',')));
  base.naturalAndLandmarkBlock=(a,hh,b)=>hh<y-Number(below.has([a,y,b].join(',')))?BLOCK.STONE:BLOCK.AIR;
  base.environmentWaterState=()=>null;
  const world=new Pack2LiveWorld(base),bank=new Map();
  const layers=mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},{includePack3:true,allowCompactPack1:true});
  const metrics={checks:0,columns:0,bearingRequests:0};
  const {candidate,road,placement}=surveyPairedTheater({input,site,world,metrics,reservedAt:()=>false,
    bounds:{radius:1,maxChecks:1,targetScores:1,maxColumns:8192,exactOrigin:origin,exactTurns:turns}});
  assert(candidate,JSON.stringify(metrics));
  assert.equal(placement,contract);
  assert.deepEqual([candidate.plan.origin,candidate.plan.turns],[origin,turns]);
  const facing=['north','east','south','west'][turns];
  const doors=contract.entrances.map(e=>orient(e.at));
  assert.deepEqual(candidate.plan.entrances,doors.map(at=>({at,facing,road:true})));
  placeVillageTrade(world,layers,blueprint,candidate,orient);
  const paving=prepareVillageRoad(world,{site,routes:[road.route],retainNaturalApproaches:true,reserved:()=>false});
  assert(paving?.isCurrent()&&paveVillageRoad(world,paving.cells));
  const walks=verifyMountedTheater(world,{...input,placement},candidate,road.route);
  assert.equal(walks.length,2);
  assert(walks.every((w,i)=>w.entrance.index===i&&w.forward.ok&&w.reverse.ok));
  assert.deepEqual(walks[0].roadStart,walks[1].roadStart);
  // A closed second leaf, or a missing support, still refuses at every turn.
  const [px,py,pz]=doors[1];
  const panel=world.getPack2State(px,py,pz);
  assert(world.updatePack2State(px,py,pz,{...panel,open:false}));
  assert.throws(()=>verifyMountedTheater(world,{...input,placement},candidate,road.route),/door/);
  assert(world.updatePack2State(px,py,pz,panel));
  const foot=candidate.plan.foundation[0];
  assert(world.set(foot.x,foot.fromY,foot.z,BLOCK.AIR));
  assert.throws(()=>verifyMountedTheater(world,{...input,placement},candidate,road.route),/support/);
  t.diagnostic(JSON.stringify({turns,pin:hash(contract),doors,road:road.route,walks:walks.map(w=>[w.forward.ok,w.reverse.ok]),poses:metrics.poses}));
});

test('nonzero archived source keeps its authenticated tested orientation first, without losing other turns',{skip:!process.env.BUILDER},async()=>{
 const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs');
 const frozen=await openPinnedBuilderSources(process.env.BUILDER);
 const {createTradeFixtureContract}=await import(pathToFileURL(resolve(process.env.BUILDER,'tools/building-pool/fixture-placement-contracts.mjs')));
 for(const id of ['r2:theater:snow:medium:02','r2:theater:enchanted-forest:medium:02']) {
  const original=frozen.sources.get(id),{fixture,blueprint}=await frozen.inherited.inspectPlacementSource(id,original.version);
  assert.equal(fixture.testedSite.turns,1);
  const {turnContracts,placements}=archivedTheaterTurnContracts(blueprint,fixture,createTradeFixtureContract);
  assert.deepEqual(placements[0],fixture.placement);
  assert.deepEqual(turnContracts.map(t=>t.turns),[1,0,2,3]);
  assert.equal(turnContracts[0].placementContractSha256,hash(fixture.placement));
 }
});
