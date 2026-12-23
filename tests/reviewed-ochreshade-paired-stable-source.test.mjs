import test from 'node:test';import assert from'node:assert/strict';import{createHash}from'node:crypto';import{openOchreshadePairedStable,ochreshadeSource,deriveAuthoredSolidRoofPens,preflightPairedStableReceiving}from'../tools/civilization/pending-ochreshade-stable-source.mjs';import{openPinnedBuilderSources}from'../tools/civilization/pinned-builder-sources.mjs';
const builder=process.env.BUILDER,hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
test('Ochreshade preserves exact frozen turn1, the two historically verified pen geometries and all eight stock paired doors in actual staged receiver (source only)',{skip:!builder},async()=>{
 const s=await openOchreshadePairedStable(builder),entry=s.catalog.get(ochreshadeSource.canonicalId);
 assert.deepEqual(entry.placement.orientations,[1]);assert.equal(hash(entry.placement),ochreshadeSource.placementContractSha256);
 assert.deepEqual(s.policy.columnsByPen.map(p=>p.length),[33,38]);assert.deepEqual(s.sourcePolicy.penNames,['quiet-stall','rest-stall']);assert.equal(s.policy.turns,1);
 assert.equal(s.historicalTurn1PolicySha256,'ad13cbad95d2a37ddb72092b3ce54d436dd310cb1f7d2c7c0bb00998026f72c1');
 assert.equal(s.sourceBindingSha256,'5a26f88e1727610542db5ee607d4ae6f0e2e315709f922242c65e876da48156f');
 assert.equal(s.receiving.registrationSha256,'25383a9dc1e0f0448f488b8d595e17c76f91c6038e26f53b53c3072fd81d7547');assert.deepEqual(s.receiving.registration.overrides,[]);
 assert.equal(s.receiving.stagedDoorSha256,'ae976e62fb0a073c2d4d4b97cad5de99f32c08a321371fd9e7cd797531ab1e78');assert.equal(s.receiving.stagedOverlaySha256,s.overlaySha256);assert.equal(s.receiving.authority,false);
 assert.equal(s.catalog.planPlacement(entry.canonicalId,{settlement:'village',version:entry.sourceVersion,turns:0},{}),null);
 assert.equal(await s.catalog.loadBlueprint(entry.canonicalId,{settlement:'town',version:entry.sourceVersion}),null);
 const f=await openPinnedBuilderSources(builder),original=f.sources.get(entry.canonicalId),changed=structuredClone(s.mounted);changed.doors[0].initialOpen=false;
 await assert.rejects(()=>preflightPairedStableReceiving({source:s.source,blueprint:s.blueprint,mounted:changed,entry,production:null,frozenOriginal:original}));
 const missingDoor=structuredClone(s.mounted);missingDoor.doors.pop();await assert.rejects(()=>preflightPairedStableReceiving({source:s.source,blueprint:s.blueprint,mounted:missingDoor,entry,production:null,frozenOriginal:original}));
 const foreign=structuredClone(s.blueprint);foreign.rooms=foreign.rooms.filter(r=>r.id!=='quiet-stall');assert.throws(()=>deriveAuthoredSolidRoofPens(foreign,ochreshadeSource,{penNames:['quiet-stall','rest-stall'],aisle:'west-aisle',penCounts:[33,38],entrance:[21,1,1]}));
});
