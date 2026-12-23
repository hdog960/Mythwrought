import assert from 'node:assert/strict';
import{createHash}from'node:crypto';
import{readFile}from'node:fs/promises';
import{resolve}from'node:path';
import{pathToFileURL}from'node:url';
import{openPinnedBuilderSources,readPinnedBlueprint,readPinnedHearthDoors}from'./pinned-builder-sources.mjs';
import{buildReviewedHearthOverlay}from'../../src/civilization/reviewed-hearth-overlay.mjs';
import{buildHearthsDoorSuccessor}from'../../assets/civilization/seed42/catalog-runtime.mjs';
import{createOrdinaryHearthReceiving,openOrdinaryDesertProduction}from'../../src/civilization/ordinary-desert-production.mjs';
import{readProductionResidenceCatalog}from'../../src/civilization/desert-village-residents.mjs';
import{originalRegionalStableShelters}from'../../src/civilization/original-stable-shelters.mjs';
import{fixtureOverlays as stockFixtures}from'../../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import{describePendingReceivingParity,verifyExactMountedReceiving}from'./passive-production-receiving-parity.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const ochreshadeSource=Object.freeze({canonicalId:'r1:stable:desert:medium:001',sourceVersion:'586794cc6570ca112d5a1cd1ca4cd78d9271b694dfa5fae8f025d3316875d81d',placementContractSha256:'efe223fab96000faa1338516134e6c76413477625db5bd5987746a7f9b4ba16e'});
const expectedDoorSha='ae976e62fb0a073c2d4d4b97cad5de99f32c08a321371fd9e7cd797531ab1e78';
const foldingThresholds=new Set(['21,1,1','17,1,8','5,1,14','13,1,14']);
/** Explicitly approved exact source fixture change; raw eight authored door rows remain pinned. */
export function approvedOchreshadeFoldingDoors(source,rawDoors){
 assert.deepEqual(source,ochreshadeSource);assert.equal(hash(rawDoors),expectedDoorSha);
 const doors=rawDoors.map(door=>foldingThresholds.has(door.portalAt.join())?{...door,openOffset:0,variant:'folding-livestock'}:door);
 assert.equal(doors.filter(d=>d.variant==='folding-livestock').length,4);return doors;
}
/** General exact authored stable pen derivation; data for a specific authenticated source supplies the names, never category guesses. */
export function deriveAuthoredSolidRoofPens(blueprint,source,{penNames,aisle,penCounts,entrance}){
 assert.equal(hash(blueprint),source.sourceVersion);assert.equal(blueprint.id,source.canonicalId);assert(blueprint.category==='stable');assert(penNames.length>0&&penNames.length===penCounts.length&&new Set(penNames).size===penNames.length);
 const walkable=new Set(blueprint.walkable.map(p=>p.join())),cells=new Map(blueprint.placements.map(p=>[p.at.join(),p])),roofs=new Map(blueprint.placements.filter(p=>p.role==='roof').map(p=>[[p.at[0],p.at[2]].join(),p]));
 const p=blueprint.portals.filter(p=>p.from==='outside');assert(p.length===1&&p[0].passable);assert.deepEqual(p[0].at,entrance);
 const room=blueprint.rooms.find(r=>r.id===aisle);assert(room);
 const traversablePortal=(a,b)=>blueprint.portals.find(p=>p.passable&&(p.from===a&&p.to===b||p.from===b&&p.to===a));
 const fromRoom=p[0].to;assert(fromRoom===aisle||traversablePortal(fromRoom,aisle),'authored arrival must connect to pen aisle');
 const start=entrance.join();assert(walkable.has(start));const reached=new Set([start]),q=[start];while(q.length){const[x,y,z]=q.shift().split(',').map(Number);for(const next of [[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]]){const k=next.join();if(walkable.has(k)&&!reached.has(k)){reached.add(k);q.push(k)}}}
 const columnsByPen=penNames.map((name,i)=>{const r=blueprint.rooms.find(room=>room.id===name);assert(r&&traversablePortal(aisle,name),'missing original pen or pen passage');
  const points=blueprint.walkable.filter(p=>p[1]===1&&p.every((n,k)=>n>=r.min[k]&&n<r.max[k]));
  assert.equal(points.length,penCounts[i]);return points.map(([x,y,z])=>{assert(reached.has([x,y,z].join()),'source route not reachable');
   const floor=cells.get([x,0,z].join()),roof=roofs.get([x,z].join());assert(floor?.asset==='live:stone'&&floor.occupancy?.kind==='full-cell'&&roof?.asset==='live:wood'&&roof.occupancy?.kind==='full-cell'&&roof.at[1]>=3,'source floor/roof discrepancy');
   return[x,z,roof.at[1]];
  }).sort(([x,z],[a,b])=>x-a||z-b);
 });
 assert(new Set(columnsByPen.flat().map(([x,z])=>[x,z].join())).size===penCounts.reduce((a,b)=>a+b,0));
 return{canonicalId:blueprint.id,label:blueprint.title,sourceVersion:source.sourceVersion,turns:0,floor:3,roofAsset:'live:wood',linkedPenAisle:aisle,penNames,columnsByPen,columns:columnsByPen.flat()};
}
/** Authenticate exact receiving draft by the real production factory in a source-local staged view, without changing stock or granting placement. */
export async function preflightPairedStableReceiving({source,blueprint,mounted,entry,production,frozenOriginal,rawDoors,policy,mode=true}){
 assert.deepEqual([frozenOriginal.canonicalId,frozenOriginal.version],[source.canonicalId,source.sourceVersion]);
 assert.equal(hash(rawDoors),frozenOriginal.pairedDoorOverlay.version);assert.deepEqual(mounted.doors,approvedOchreshadeFoldingDoors(source,rawDoors));assert.equal(mounted.doors.length,frozenOriginal.pairedDoorOverlay.doorCount);assert.deepEqual(mounted.staticPlacements,blueprint.placements);
 const prior=structuredClone(stockFixtures),residences=await readProductionResidenceCatalog(),registered=production.catalog.get(entry.canonicalId);
 // An already registered source is inspected through the actual stock receiver,
 // never through a pretend pending row or by manufacturing another admission.
 if(mode==='registered-readonly'){
  assert.deepEqual([registered?.canonicalId,registered?.sourceVersion,registered?.settlements,hash(registered?.placement)],[entry.canonicalId,entry.sourceVersion,['village'],source.placementContractSha256]);
  const roles=originalRegionalStableShelters.filter(p=>p.canonicalId===entry.canonicalId&&p.sourceVersion===entry.sourceVersion&&p.turns===1);
  assert.deepEqual(roles,[policy]);assert.equal(hash(policy),'af74f5f76866e2881f0fbb9af5789533ca945d91896ea2a23e002af57cb1c031');
  const registration=prior[entry.canonicalId];assert.equal(hash(registration),'cbd9ec76aad74fb756d65fc9145e9ea8e48a6f694a9d2ce5d18a4c03a5d0578e');
  const actual=createOrdinaryHearthReceiving(production.catalog,residences,prior).build(blueprint);
  const parity=describePendingReceivingParity({source,mounted,installed:actual});assert.equal(parity.state,'receiving-parity-current');assert.equal(parity.authority,false);verifyExactMountedReceiving(mounted,actual);
  assert.deepEqual(stockFixtures,prior);
  return{registration,registrationSha256:hash(registration),registered:parity,stagedDoorSha256:hash(actual.doors),stagedOverlaySha256:hash(actual),authority:false,pending:false};
 }
 assert.equal(mode,true);assert(registered&&!registered.sourceVersion&&!registered.settlements.length,'Already registered; use explicit read-only receiving inspection, not another admission');
 const catalog=Object.freeze({get:id=>id===entry.canonicalId?entry:production.catalog.get(id)});
 const actualPrior=createOrdinaryHearthReceiving(catalog,residences,prior).build(blueprint);
 const parity=describePendingReceivingParity({source,mounted,installed:actualPrior});
 assert.equal(parity.state,'receiving-registration-required');assert(parity.requiredRegistration&&!Object.hasOwn(prior,entry.canonicalId));assert.equal(parity.authority,false);
 const next={...prior,[entry.canonicalId]:structuredClone(parity.requiredRegistration)},actual=createOrdinaryHearthReceiving(catalog,residences,next).build(blueprint);
 verifyExactMountedReceiving(mounted,actual);
 for(const[id,v]of Object.entries(prior))assert.deepEqual(next[id],v);
 assert.deepEqual(stockFixtures,prior);
 return{registration:next[entry.canonicalId],registrationSha256:hash(next[entry.canonicalId]),unregistered:parity,stagedDoorSha256:hash(actual.doors),stagedOverlaySha256:hash(actual),authority:false};
}
export async function openOchreshadePairedStable(builder,source=ochreshadeSource,{verifyReceiving=true}={}){
 assert([true,false,'registered-readonly'].includes(verifyReceiving),'invalid receiving mode');
 assert.deepEqual(source,ochreshadeSource);
 const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(source.canonicalId);assert.equal(frozen.builderHead,'adcdef7351e4c18a0129c50624cad4f7889e828b');
 assert.equal(original.sourceBlob,'70ee6848874379ae227cd5dbc53166873664c128');assert.equal(original.version,source.sourceVersion);
 const {blueprint}=await readPinnedBlueprint(frozen.inherited,original);const inspected=await frozen.inherited.inspectPlacementSource(source.canonicalId,source.sourceVersion),historicalFixture=inspected.fixture;assert.deepEqual(inspected.blueprint,blueprint);assert(historicalFixture);assert.equal(blueprint.architecturalIdentity.program,'An offset windbreak links a shaded arrival hall, two stalls, a tack house, an open exercise yard, and separate wash and fodder rooms.');
 assert(!blueprint.placements.some(p=>p.asset.startsWith('pack5:')));assert(!Object.hasOwn(blueprint,'workers')&&!Object.hasOwn(blueprint,'jobs'));
 const load=name=>import(pathToFileURL(resolve(builder,name))),rawDoors=await readPinnedHearthDoors(original,blueprint,load);
 assert.equal(hash(rawDoors),expectedDoorSha);assert.equal(rawDoors.length,8);
 for(const door of rawDoors){const portal=blueprint.portals.find(p=>p.at.join()===door.portalAt.join());assert(portal&&portal.passable&&door.initialOpen&&door.asset==='pack2:020');assert.deepEqual([door.from,door.to],[portal.from,portal.to]);assert.deepEqual(door.cells,[portal.at,[portal.at[0],portal.at[1]+1,portal.at[2]]]);}
 const doors=approvedOchreshadeFoldingDoors(source,rawDoors);
 const sourcePolicy=deriveAuthoredSolidRoofPens(blueprint,source,{penNames:['quiet-stall','rest-stall'],aisle:'west-aisle',penCounts:[33,38],entrance:[21,1,1]});
 // Cross-check independently authored historical turn-1 Town shelter policy shape (the old live gate remains site-specific).
 const rotated=sourcePolicy.columnsByPen.map(rows=>rows.map(([x,z,y])=>[blueprint.footprint.depth-1-z,x,y]).sort((a,b)=>a.join().localeCompare(b.join())));
 const old=(first,last,gaps)=>[15,14,13,12,11].flatMap(x=>Array.from({length:last-first+1},(_,i)=>first+i).filter(z=>x!==13||!gaps.includes(z)).map(z=>[x,z,x>=14?6:5])).sort((a,b)=>a.join().localeCompare(b.join()));
 assert.deepEqual(rotated,[old(2,8,[4,7]),old(10,17,[12,15])]);
 const policy={...sourcePolicy,turns:1,columnsByPen:rotated,columns:rotated.flat()};
 const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs'),{planBuildingPlacement}=await load('src/building-pool/unified/placement.mjs');
 const prior=historicalFixture.testedSite;assert.equal(prior.turns,1);const placement=createHearthFixtureContract(blueprint,{sourceVersion:source.sourceVersion,turns:prior.turns,maxFoundationCells:historicalFixture.placement.maxFoundationCells});assert.deepEqual(placement,historicalFixture.placement);assert.equal(hash(placement),source.placementContractSha256);const witness=await readFile(resolve(builder,'docs/building-pool/unified',prior.evidence));assert.equal(createHash('sha256').update(witness).digest('hex'),prior.evidenceSha256);const selected=JSON.parse(witness).rows.filter(r=>r.canonicalId===source.canonicalId&&r.version===source.sourceVersion);assert.equal(selected.length,1);const r=selected[0];assert.deepEqual([r.origin,r.turns,r.contactColumns,r.entrances??[r.entrance],r.replay.snapshotSha256??r.replay.snapshotDigest],[prior.origin,prior.turns,placement.foundations.length,prior.entrances,prior.snapshotSha256]);
 const entry=Object.freeze({canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,category:'stable',biome:'desert',size:'medium',placement,settlements:Object.freeze(['village'])});
 const review={doorOverlays:{[source.canonicalId]:doors}},mount=value=>{assert.equal(hash(value),source.sourceVersion);return buildReviewedHearthOverlay(value,source.sourceVersion,review,buildHearthsDoorSuccessor)},mounted=mount(blueprint);assert.equal(hash(mounted),'aef1cc7c4eb08f8691d45cae628d73c50eb5d1a0edbf4c3d71e88207d28f8195');
 const rootAssets=new URL('../../assets/civilization/',import.meta.url),production=verifyReceiving?await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),rootAssets)))}):null;
 const receiving=verifyReceiving?await preflightPairedStableReceiving({source,blueprint,mounted,entry,production,frozenOriginal:original,rawDoors,policy,mode:verifyReceiving}):null;
 const exact=(id,o)=>id===source.canonicalId&&o?.version===source.sourceVersion&&o.settlement==='village';
 return {source,policy,sourcePolicy,blueprint,rawDoors,fixture:null,historicalWitness:{evidence:prior.evidence,sha256:prior.evidenceSha256,snapshot:prior.snapshotSha256,turns:prior.turns},mounted,mount,receiving,sourceBindingSha256:hash({source,policy,doors}),overlaySha256:hash(mounted),historicalTurn1PolicySha256:hash(rotated),catalog:Object.freeze({get:id=>id===source.canonicalId?entry:null,loadBlueprint:async(id,o)=>exact(id,o)?blueprint:null,planPlacement:(id,o,ground)=>exact(id,o)&&o.turns===1?planBuildingPlacement(placement,{origin:o.origin,turns:1},ground):null})};
}