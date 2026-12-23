import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {BODY_RADIUS} from '../../src/voxel.mjs';
import {groundShape} from '../../src/block-packs/pack-2/ground.mjs';
import {VILLAGE_ROAD_PAVING_ID as paverId} from '../../src/civilization/village-road.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
const pin=/^[a-f0-9]{64}$/,sha=x=>createHash('sha256').update(x).digest('hex');
const vector=(p,f=Number.isFinite)=>Array.isArray(p)&&p.length===3&&p.every(f),key=p=>p.join(',');
/** Reject foreign or malformed installed inputs before a browser process exists. */
export function verifyInstalledRouteInputs({pairBytes,expectedPairSha256,expectedStages,scope,plot,expectedRole,source,route,fixtures,paverClaims=[],routeSurface='unclassified'}){
 assert.match(expectedPairSha256,pin);assert.equal(sha(pairBytes),expectedPairSha256,'Foreign route input pair');
 const pair=JSON.parse(pairBytes);
 assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope),'Not one consecutive placement/paving pair');
 assert.deepEqual([sha(pair.placement),sha(pair.paving)],expectedStages,'Wrong installed stage order or pin');
 const staged=openVillagePlacementStage(pair.paving,scope).stage;
 assert.equal(staged.plots.filter(p=>JSON.stringify(p)===JSON.stringify(plot)).length,1,'Missing exact plot custody');
 assert.match(plot.sourceVersion,pin);assert.deepEqual([source.canonicalId,source.sourceVersion,source.role],[plot.canonicalId,plot.sourceVersion,expectedRole],'Foreign role/source');
 assert(Array.isArray(route)&&route.length>=2&&route.every(p=>vector(p)),'Bad installed waypoint');
 assert(route.every((p,i)=>!i||key(p)!==key(route[i-1])),'Duplicate consecutive waypoint');
 const expected=source.fixtureSignature;
 assert(Array.isArray(fixtures)&&fixtures.every(f=>vector(f.at,Number.isSafeInteger)&&Number.isSafeInteger(f.numericId)&&f.numericId>0&&Number.isInteger(f.orientation)&&f.orientation>=0&&f.orientation<=3),'Malformed fixture');
 assert.equal(new Set(fixtures.map(f=>key(f.at))).size,fixtures.length,'Duplicate fixture location');
 assert.deepEqual(fixtures,expected,'Wrong exact fixtures');
 const pavers=new Map();
 for(const row of staged.road){
   assert(vector(row.at,Number.isSafeInteger)&&row.state.id===paverId&&Number.isInteger(row.state.rotation)&&row.state.rotation>=0&&row.state.rotation<=3,'Invalid signed paver');
   assert(!pavers.has(key(row.at)));pavers.set(key(row.at),row);
 }
 function paverFeet([x,y,z]){
   assert(vector([x,y,z])&&Number.isSafeInteger(y),'Invalid integer nominal paver point');
   const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
   const row=pavers.get(key([ix,y-1,iz]));if(!row)return null;
   const top=groundShape(paverId,row.state.rotation).boxes.filter(a=>fx+BODY_RADIUS>a[0]&&fx-BODY_RADIUS<a[3]&&fz+BODY_RADIUS>a[2]&&fz-BODY_RADIUS<a[5]).map(a=>a[4]);
   assert(top.length,'Paver stance has no stock body support');return y-1+Math.max(...top);
 }
 for(const {nominal,mounted} of paverClaims){
   assert(vector(nominal)&&vector(mounted),'Malformed paver claim');
   const height=paverFeet(nominal);assert(Number.isFinite(height),'Paver claim is outside the signed road');
   assert.deepEqual(mounted,[nominal[0],height,nominal[2]],'Paver feet disagree with stock player collision');
 }
 assert(['unclassified','interior-non-paved'].includes(routeSurface),'Unknown installed route surface policy');
 if(routeSurface==='interior-non-paved')for(const [x,y,z] of route){
   const surface=Number.isSafeInteger(y)?y:Math.ceil(y);
   assert.equal(paverFeet([x,surface,z]),null,'Interior route point lands on signed paver; require explicit exterior custody');
 }
 const paverCenters=[...pavers.values()].map(({at:[x,y,z]})=>[x+.5,paverFeet([x+.5,y+1,z+.5]),z+.5]);
 return {scope,plot,role:expectedRole,routePoints:route.length,fixtureCount:fixtures.length,paverCenters,paverFeet};
}
