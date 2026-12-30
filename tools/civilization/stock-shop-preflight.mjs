import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {generalStoreSources,prepareReviewedGeneralStore,readPreparedGeneralStore} from '../../src/civilization/original-general-store.mjs';
import {shopLotScreen,shopHillPoseScreen,checkMountedShopSeats,planShiftAside} from './workday-observer.mjs';
import {inspectVillageWorkplaces} from '../../src/civilization/desert-village-workplaces.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),issued=new WeakMap();
function registered(source){const rows=generalStoreSources.filter(x=>x.canonicalId===source?.canonicalId);if(!rows.length)return null;const role=rows.find(x=>x.sourceVersion===source.sourceVersion);assert(role,'Unknown reviewed shop version');return role;}
// Matches native's general-store observer path; its separate butcher/bakery
// workload uses distinct native qualification and is not changed by this tool.
export function registeredShopNeedsStockPreflight(source){const r=registered(source);return Boolean(r&&r.category!=='butcher'&&r.category!=='bakery');}
// Scoped developer refusal mechanism, not placement/owner/role authority.
export async function prepareStockShopPreflight({source,contract,blueprint}) {
  const r=registered(source);assert(r&&registeredShopNeedsStockPreflight(source),'Not a registered ordinary shop observer source');
  assert.equal(hash(blueprint),r.payloadSha256??r.sourceVersion,'Changed original bytes');
  assert.deepEqual([source.placementSha256,hash(contract),contract.canonicalId,contract.sourceVersion],[r.placementSha256,r.placementSha256,r.canonicalId,r.sourceVersion],'Changed stock contract');
  assert.deepEqual([source.biome,source.settlement??'village'],[r.biome,r.settlement??'village'],'Changed source class/biome');
  // Clone input once: later caller mutation cannot silently change the witness.
  const bp=structuredClone(blueprint),c=structuredClone(contract);
  const actual=await prepareReviewedGeneralStore(bp,r.sourceVersion),role=readPreparedGeneralStore(bp,r.sourceVersion)?.role;
  assert(actual&&!actual.authority&&role&&role.canonicalId===r.canonicalId&&role.sourceVersion===r.sourceVersion&&role.placementSha256===r.placementSha256);
  const screen=shopHillPoseScreen(c,shopLotScreen(bp,c));assert.equal(typeof screen,'function');
  const bound=pose=>{assert(Array.isArray(pose.origin)&&pose.origin.length===3&&pose.origin.every(Number.isSafeInteger)&&c.orientations.includes(pose.turns));return screen(pose);};
  const verifyDryMounted=(world,plot,door)=>{
    assert.deepEqual([plot.canonicalId,plot.sourceVersion],[r.canonicalId,r.sourceVersion]);assert(!bound(plot),'Stock pre-mount route residency refused');
    const at=tradePlacementTransform({extents:{x:c.dimensions[0],z:c.dimensions[2]}},plot);assert.deepEqual(door,at(c.entrances[0].at),'Changed authored entrance');
    const [mounted]=inspectVillageWorkplaces(world,[plot],[role]);assert(mounted?.publicCell&&mounted.route.length===role.route.length,'Exact mounted worker path absent');
    checkMountedShopSeats(world,mounted,role,door);const aside=planShiftAside(world,bp,plot,door);assert(aside?.ranked?.length,'No actual stock observer aside');return Object.freeze({authority:false,stockSeatScreen:true,workerRoute:mounted.route.length,aside});
  };
  const token=Object.freeze({source:r.canonicalId,version:r.sourceVersion,contract:r.placementSha256,screenPose:bound,verifyDryMounted});issued.set(token,{source:token.source,version:token.version,contract:token.contract});return token;
}
// Separate from native rankOrdinaryHillParcels. Every registered shop in the
// developer batch is required to have the exact issued source-bound screen.
export function bindStockShopPreflights(rows,tokens=[]){
  assert(Array.isArray(tokens),'Invalid stock preflight tokens');const map=new Map();for(const p of tokens){assert(issued.has(p)&&!map.has(p.source),'Unissued or duplicate stock shop preflight');map.set(p.source,p);}
  const required=rows.filter(({source})=>registeredShopNeedsStockPreflight(source));assert.equal(map.size,required.length,'Missing or extra exact stock shop preflight');
  for(const {source:s,contract:c}of required){const p=map.get(s.canonicalId),r=registered(s);assert.deepEqual([s.biome,s.settlement??'village'],[r.biome,r.settlement??'village'],'Changed stock preflight class/biome');assert(p&&p.version===s.sourceVersion&&p.contract===s.placementSha256&&p.contract===hash(c),'Changed stock preflight binding');}
  return map;
}
// Narrow nomination only; never inject an unranked pose or skip stock gates.
export function exactReviewedPoseFilter(preflight,selected){assert(issued.has(preflight),'Unissued stock preflight');assert(selected&&Array.isArray(selected.origin)&&selected.origin.length===3&&selected.origin.every(Number.isSafeInteger)&&Number.isSafeInteger(selected.turns));assert(!preflight.screenPose(selected),'Selected dry pose failed stock observer residency');return pose=>pose.turns!==selected.turns||!pose.origin.every((v,i)=>v===selected.origin[i])?{reason:'not-reviewed-exact-pose'}:preflight.screenPose(pose);}