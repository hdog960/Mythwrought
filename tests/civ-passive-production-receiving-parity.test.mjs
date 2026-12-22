import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fixtureOverlays} from '../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import {openOrdinaryDesertProduction,createOrdinaryHearthReceiving} from '../src/civilization/ordinary-desert-production.mjs';
import {readProductionResidenceCatalog} from '../src/civilization/desert-village-residents.mjs';
import {describePendingReceivingParity,stagePassiveReceivingParity,verifyExactMountedReceiving,receivingExpectation,verifyProductionReceivingDecision,verifyReceivingScope} from '../tools/civilization/passive-production-receiving-parity.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const assets=new URL('../assets/civilization/',import.meta.url);
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async url=>new Response(fs.readFileSync(new URL(new URL(url).pathname.slice(1),assets)))});
const residences=await readProductionResidenceCatalog(),catalog=stock.catalog;
const evidence=new URL('../docs/developer-checkpoints/evidence/2026-12-22/briarwatch-forest-towns-260/',import.meta.url);
const entry=JSON.parse(fs.readFileSync(new URL('entry.unsigned.json',evidence))),id=entry.canonicalId;
const [site1,site2]=[1,2].map(i=>JSON.parse(fs.readFileSync(new URL('site'+i+'.unsigned.json',evidence))));
const sites=[site1,site2],original=await catalog.loadBlueprint(id,{settlement:'town',version:entry.sourceVersion});
const doors=fixtureOverlays[id].pairedDoors,expected={original,staticPlacements:original.placements,doors};
const source={canonicalId:id,sourceVersion:entry.sourceVersion,placementContractSha256:hash(entry.placement)};
const originalFixtures=structuredClone(fixtureOverlays);
test('actual #260 current stock production parity matches both retained exact role, class and turn',async()=>{
 assert.equal(hash(doors),'c73cdb3d980f5dc1116f532cc400b7ae4c4e4c1b44be2bf0817aa02852d7518f');
 assert(stock.qualifiedVersions>=260);
 assert(verifyExactMountedReceiving(expected,stock.buildHearthsDoorSuccessor(original)));
 const r=await stagePassiveReceivingParity({catalog,residences,plans:[{entry,sites,mounted:expected}]});
 assert.deepEqual(r.changed,[]);assert.deepEqual(r.fixtures,fixtureOverlays);assert.equal(r.verified[0].doorSha256,hash(doors));
});
test('past zero-overlay actual receiver is rejected, early exact registration reported, staged registry repaired once',async()=>{
 const missing=structuredClone(fixtureOverlays);delete missing[id];
 const old=createOrdinaryHearthReceiving(catalog,residences,missing).build(original);
 assert.equal(old.doors.length,0);
 assert.throws(()=>verifyExactMountedReceiving(expected,old),/Actual staged/);
 const early=describePendingReceivingParity({source,mounted:expected,installed:old});
 assert.equal(early.state,'receiving-registration-required');assert.deepEqual(early.requiredRegistration,fixtureOverlays[id]);
 const staged=await stagePassiveReceivingParity({catalog,residences,fixtures:missing,plans:[{entry,sites,mounted:expected}]});
 assert.deepEqual(staged.changed,[id]);assert.deepEqual(staged.fixtures,fixtureOverlays);
 assert(verifyExactMountedReceiving(expected,createOrdinaryHearthReceiving(catalog,residences,staged.fixtures).build(original)));
 assert.deepEqual(fixtureOverlays,originalFixtures);
});
test('wrong existing paired state/source or reviewed site turn/role must refuse, never silently replace prior rows',async()=>{
 const wrong=structuredClone(fixtureOverlays);wrong[id].pairedDoors[0].initialOpen=false;
 await assert.rejects(stagePassiveReceivingParity({catalog,residences,fixtures:wrong,plans:[{entry,sites,mounted:expected}]}),/Missing or mismatching/);
 const badSource=structuredClone(fixtureOverlays);badSource[id].sourceVersion='f'.repeat(64);
 await assert.rejects(stagePassiveReceivingParity({catalog,residences,fixtures:badSource,plans:[{entry,sites,mounted:expected}]}),/Conflicting paired service doors/);
 await assert.rejects(stagePassiveReceivingParity({catalog,residences,plans:[{entry,sites:[{...site1,scope:{...site1.scope,turns:0}},site2],mounted:expected}]}),/scope|role|turn/);
 await assert.rejects(stagePassiveReceivingParity({catalog,residences,plans:[{entry,sites:[{...site1,subject:{...site1.subject,role:'lighthouse-signal'}},site2],mounted:expected}]}),/scope|role|turn/);
});
test('genuine deliberate authored-open greenhouse remains empty; no forced new door or fixture',async()=>{
 const g=catalog.get('r1:greenhouse:temperate:small:001'),b=await catalog.loadBlueprint(g.canonicalId,{settlement:'village',version:g.sourceVersion});
 assert(b.portals.every(p=>p.opening==='two-high-authored-opening'));assert(!b.placements.some(p=>p.role==='door'));
 const expected={original:b,staticPlacements:b.placements,doors:[]},actual=stock.buildHearthsDoorSuccessor(b);
 const status=describePendingReceivingParity({source:{canonicalId:b.id,sourceVersion:g.sourceVersion},mounted:expected,installed:actual});
 assert.equal(status.state,'receiving-parity-current');assert(!status.requiredRegistration);assert(verifyExactMountedReceiving(expected,actual));
 const fake={...actual,doors};assert.throws(()=>verifyExactMountedReceiving(expected,fake),/Actual staged/);
});

test('production seal guard detects dropped registry after packaging, with actual catalog and exact tagged decision',async()=>{
 const row={...entry,placementContractSha256:hash(entry.placement),productionReceivingParity:receivingExpectation(entry,expected)};
 const decisionBytes=Buffer.from(JSON.stringify({entries:[row]})),approval={admissions:[{canonicalId:id,receipts:{approval:'sha256:'+sha(decisionBytes)+'#'+id}}]};
 assert.deepEqual(await verifyProductionReceivingDecision({decisionBytes,approval,stock}),{verified:[id]});
 const lost=structuredClone(fixtureOverlays);delete lost[id];
 const broken={catalog,buildHearthsDoorSuccessor:createOrdinaryHearthReceiving(catalog,residences,lost).build};
 await assert.rejects(verifyProductionReceivingDecision({decisionBytes,approval,stock:broken}),/lost.mismatched/);
});

test('scope gate honors all actual witnessed turns in a source-bound multi-turn contract; does not impose zero',()=>{const multi={...entry,placement:{...entry.placement,orientations:[0,1,2,3]}},pin=hash(multi.placement);const reviewed=[{...site1,subject:{...site1.subject,placementContractSha256:pin},scope:{...site1.scope,turns:3}},{...site2,subject:{...site2.subject,placementContractSha256:pin},scope:{...site2.scope,turns:2}}];assert.deepEqual(verifyReceivingScope(multi,reviewed),[3,2]);});
