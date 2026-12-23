import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isOpenRecess,openRecessPlacement} from './open-hearth-recess.mjs';
import {pins} from '../../assets/civilization/ordinary-desert-production/catalog-pins.mjs';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {originalRegionalStableShelters} from '../../src/civilization/original-stable-shelters.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const brambleclaspSource=Object.freeze({canonicalId:'r1:stable:enchanted-forest:medium:005',sourceVersion:'a4856d0aa4c958f408acb35e7649c102dfcf94566c63a69699aa98caad3a2044',placementContractSha256:'e3775756bb3a4cffcdc4673da1090406ed5775fa66823ff6745ef273dc524b70'});
/** Authenticated existing mixed-roof policy grouped by actual authored rooms. No new shelter permission. */
export function groupBrambleclaspPolicy(blueprint,policy){
 assert.equal(hash(blueprint),brambleclaspSource.sourceVersion);
 assert.deepEqual([policy.canonicalId,policy.sourceVersion,policy.turns,policy.floor],[brambleclaspSource.canonicalId,brambleclaspSource.sourceVersion,0,3]);
 assert.equal(policy.columns.length,347);assert.equal(new Set(policy.columns.map(([x,z])=>x+','+z)).size,347);
 const cells=new Map(blueprint.placements.map(p=>[p.at.join(),p])),walkable=new Set(blueprint.walkable.map(p=>p.join()));
 const groups=policy.penNames.map(()=>[]);
 for(const row of policy.columns){
  const[x,z,y,asset,yaw]=row;assert.equal(cells.get([x,0,z].join())?.asset,'live:stone');
  const roof=cells.get([x,y,z].join());assert.equal(roof?.role,'roof');assert.equal(roof.asset,asset);
  assert.equal(['north','east','south','west'].indexOf(roof.orientation==='none'?'north':roof.orientation),yaw);
  assert(walkable.has([x,1,z].join())&&y>=3);
  const rooms=blueprint.rooms.filter(r=>policy.penNames.includes(r.id)&&[x,1,z].every((v,i)=>v>=r.min[i]&&v<r.max[i]));
  assert.equal(rooms.length,1);groups[policy.penNames.indexOf(rooms[0].id)].push(row);
 }
 assert.deepEqual(groups.map(g=>g.length),[88,128,70,61]);
 return {...policy,columnsByPen:groups};
}
export async function openBrambleclaspSource(builder,source){
 assert.deepEqual(source,brambleclaspSource);
 const {canonicalId,sourceVersion,placementContractSha256}=source;
 const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(canonicalId);
 assert.equal(frozen.builderHead,pins.expectedBuilderHead);assert.equal(original.version,sourceVersion);
 const {blueprint}=await readPinnedBlueprint(frozen.inherited,original);
 assert.equal(hash(blueprint),sourceVersion);
 const registered=originalRegionalStableShelters.find(p=>p.canonicalId===canonicalId&&p.sourceVersion===sourceVersion);
 const policy=groupBrambleclaspPolicy(blueprint,registered);
 assert(!blueprint.placements.some(p=>p.asset.startsWith('pack5:')),'Changed source fixture requirements');
 const load=name=>import(pathToFileURL(resolve(builder,name)));
 const {planBuildingPlacement,createPlacementContract}=await load('src/building-pool/unified/placement.mjs');
 assert(isOpenRecess(blueprint));
 const placement=openRecessPlacement(blueprint,sourceVersion,createPlacementContract);
 assert.equal(hash(placement),placementContractSha256);
 const {category,biome,size}=frozen.inherited.get(canonicalId);
 assert.deepEqual([category,biome,size],['stable','enchanted-forest','medium']);
 const entry=Object.freeze({canonicalId,sourceVersion,category,biome,size,placement,settlements:Object.freeze(['village'])});
 const exact=(id,o)=>id===canonicalId&&o?.version===sourceVersion&&o.settlement==='village';
 return {policy,blueprint,fixture:null,sourceBindingSha256:hash({source,policy}),
  mount(value){assert.equal(hash(value),sourceVersion);return buildReviewedHearthOverlay(value,sourceVersion,{},buildHearthsDoorSuccessor);},
  catalog:Object.freeze({get:id=>id===canonicalId?entry:null,loadBlueprint:async(id,o)=>exact(id,o)?blueprint:null,
   planPlacement:(id,o,ground)=>exact(id,o)&&o.turns===0?planBuildingPlacement(placement,{origin:o.origin,turns:0},ground):null})};
}
