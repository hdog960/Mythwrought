import test from 'node:test';
import assert from 'node:assert/strict';
import {constructPhysicalGalleryCohort,constructRetainedRoofGalleryCohort,measureGalleryCutUnion,GALLERY_CONSTRUCTION_LIMITS}
 from '../src/living-underworld/physical-gallery-construction.mjs';
import {auditProposedChunkCarveDelta} from '../src/living-underworld/chunk-carve-projection.mjs';
test('sparse changed faces agree with original full halo projection across chunk ownership',()=>{
 const cuts=new Set(['15,-16,0','16,-16,0','16,-15,0']);
 const air=new Set(['14,-16,0','16,-15,-1']);
 const naturalAt=(x,y,z)=>air.has(x+','+y+','+z)?0:3;
 const exact=measureGalleryCutUnion(cuts,naturalAt);
 for(const row of exact.rows){
  const full=auditProposedChunkCarveDelta({origin:{x:row.origin[0],y:row.origin[1],z:row.origin[2]},
   isSolidAt:(x,y,z)=>naturalAt(x,y,z)!==0,
   candidateAirAt:(x,y,z)=>cuts.has(x+','+y+','+z)});
  assert.equal(row.exposedFaceDelta,full.exposedFaceDelta);
  assert.equal(row.ownedCarves,full.newlyCarvedSolidCells);
 }
 assert.equal(exact.ownedCarves,3);
 assert.throws(()=>measureGalleryCutUnion(new Set(['14,-16,0']),naturalAt),/OLD_AIR/);
});
test('actual fresh seed179 plains galleries are physically excavated and walked under ONE cumulative cap',()=>{
 const r=constructPhysicalGalleryCohort(179,[{rx:-9,rz:0}]);
 console.log(JSON.stringify({...r,budget:{...r.budget,rows:undefined}}));
 assert.equal(r.requestedGalleries,16);
 assert.ok(r.physicallyBuiltGalleries>0);
 assert.equal(r.walkedGalleries,r.physicallyBuiltGalleries);
 assert.equal(r.actualPhysicalEdits,r.budget.ownedCarves);
 assert.equal(r.actualPhysicalEdits,r.rows.reduce((n,g)=>n+g.addedCuts,0));
 assert.ok(r.budget.ok);
 assert.ok(r.budget.ownedCarves<=10000&&r.budget.faceGrowth<=3500);
 assert.ok(r.budget.maxChunkFaces<=1200);
 assert.ok(r.originalRoleCalls.naturalAt<=40000);
 assert.equal(r.oldAuthoredCellsChanged,0);
 assert.equal(r.historicalSaveWrites,0);
 assert.ok(r.allBuiltFootprintReadbackPassed);
 assert.ok(r.noSupportPlacements);
 assert.equal(r.releaseApproved,false);
 assert.ok(r.completeCohort||r.refused.length>0);
});
test('construction accepts no existing world, duplicate region or overlarge cohort',()=>{
 assert.throws(()=>constructPhysicalGalleryCohort(179,[{rx:0,rz:0},{rx:0,rz:0}]),TypeError);
 assert.throws(()=>constructPhysicalGalleryCohort(179,{seed:179,edits:new Map()}),TypeError);
 assert.throws(()=>constructPhysicalGalleryCohort(179,Array.from({length:6},(_,rx)=>({rx,rz:0}))),TypeError);
 assert.equal(GALLERY_CONSTRUCTION_LIMITS.ownedCarves,10000);
 assert.equal(GALLERY_CONSTRUCTION_LIMITS.faceGrowth,3500);
});

test('three complete gallery approaches share one unraised excavation and resident budget',()=>{
 const sites=[{rx:-9,rz:-6,index:21},{rx:-3,rz:-9,index:6},{rx:-6,rz:3,index:4}];
 const fourth={rx:-9,rz:-6,index:30};
 const exact=constructRetainedRoofGalleryCohort(179,sites);
 assert.equal(exact.completeCohort,true);
 assert.equal(exact.physicallyBuiltGalleries,3);
 assert.equal(exact.walkedGalleries,3);
 assert.deepEqual(exact.rows.map(row=>row.stations),[103,103,112]);
 assert.deepEqual(exact.rows.map(row=>row.retainedRoofCells),[303,303,333]);
 assert.equal(exact.actualPhysicalEdits,1923);
 assert.equal(exact.budget.faceGrowth,3412);
 assert.ok(exact.budget.maxChunkFaces<=GALLERY_CONSTRUCTION_LIMITS.perChunkFaceGrowth);
 assert.ok(exact.originalRoleCalls.naturalAt<=GALLERY_CONSTRUCTION_LIMITS.originalNaturalReads);
 assert.ok(exact.rows.every(row=>row.forward.ok&&row.reverse.ok));
 assert.equal(exact.historicalSaveWrites,0);
 const broader=constructRetainedRoofGalleryCohort(179,[...sites,fourth]);
 assert.equal(broader.completeCohort,false);
 assert.equal(broader.physicallyBuiltGalleries,3);
 assert.deepEqual(broader.rows,exact.rows);
 assert.deepEqual(broader.budget,exact.budget);
 assert.equal(broader.refused[0]?.reason,'CUMULATIVE_FACE_OR_CARVE_BUDGET');
 assert.ok(broader.refused[0].requestedFaceGrowth>GALLERY_CONSTRUCTION_LIMITS.faceGrowth);
 console.log('LIVING UNDERWORLD RETAINED-ROOF GALLERIES '+JSON.stringify({
  cuts:exact.actualPhysicalEdits,retainedFloorCells:exact.retainedFloorCells,sourceChecks:exact.sourceChecks,
  sourceReads:exact.originalRoleCalls.naturalAt,budget:{...exact.budget,rows:undefined},
  galleries:exact.rows.map(({rx,rz,index,stations,retainedRoofCells,forward,reverse})=>
   ({rx,rz,index,stations,retainedRoofCells,forward:forward.ok,reverse:reverse.ok})),refused:broader.refused[0]
 }));
});
