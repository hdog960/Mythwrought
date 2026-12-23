import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const duneshadeFourBaySource=Object.freeze({canonicalId:'r1:stable:desert:small:004',sourceVersion:'0cbaafe910ea32b4c6bda36abae6166f21fdfb1cf45a2d1d7a61cdaecdb1f1e1',placementContractSha256:'94f532088c763736b6b26acc1d150193beeffc549aa363311bd5f269a0dd7d39'});
const penNames=['west-front-empty-pen','west-rear-empty-pen','east-front-empty-pen','east-rear-empty-pen'],aisle='central-handling-aisle';
export function deriveEmptyFourBayPolicy(blueprint){
 assert.equal(hash(blueprint),duneshadeFourBaySource.sourceVersion);
 assert.equal(blueprint.architecturalIdentity.animals,0);
 assert.equal(blueprint.architecturalIdentity.animalSpawn,false);
 assert(!blueprint.placements.some(p=>p.asset.startsWith('pack5:')));
 const walkable=new Set(blueprint.walkable.map(p=>p.join())),cells=new Map(blueprint.placements.map(p=>[p.at.join(),p])),inside=(p,r)=>p.every((v,i)=>v>=r.min[i]&&v<r.max[i]);
 const roofColumns=new Map(blueprint.placements.filter(p=>p.role==='roof').map(p=>[[p.at[0],p.at[2]].join(),p]));
 const columnsByPen=penNames.map(name=>{
  const room=blueprint.rooms.find(r=>r.id===name);assert(room);
  const link=blueprint.portals.find(p=>p.from===aisle&&p.to===name);assert(link?.passable&&link.opening==='empty-stall-bay');
  const rows=blueprint.walkable.filter(p=>p[1]===1&&inside(p,room)).flatMap(([x,y,z])=>{
   const floor=cells.get([x,0,z].join()),roof=roofColumns.get([x,z].join());
   return floor?.asset==='live:stone'&&floor.occupancy.kind==='full-cell'&&roof?.asset==='live:wood'&&roof.occupancy.kind==='full-cell'&&roof.at[1]>=3?[[x,z,roof.at[1]]]:[];
  }).sort(([x,z],[a,b])=>x-a||z-b);
  assert.equal(rows.length,28);return rows;
 });
 const exterior=blueprint.portals.filter(p=>p.from==='outside');assert.deepEqual(exterior,[{from:'outside',to:aisle,at:[9,1,1],passable:true,opening:'two-high-physical-opening'}]);
 // This is only static source connectivity, not animal physics; real grounded cows and doors must still pass stock native inspection.
 const start='9,1,1';assert(walkable.has(start));
 const seen=new Set([start]),todo=[start];while(todo.length){const [x,y,z]=todo.shift().split(',').map(Number);for(const p of [[x+1,y,z],[x-1,y,z],[x,y,z+1],[x,y,z-1]]){const k=p.join();if(walkable.has(k)&&!seen.has(k)){seen.add(k);todo.push(k);}}}
 const reachableByPen=columnsByPen.map(rows=>rows.filter(([x,z])=>seen.has([x,1,z].join())).length);assert.deepEqual(reachableByPen,[28,28,28,28]);
 return {canonicalId:blueprint.id,label:blueprint.title,sourceVersion:duneshadeFourBaySource.sourceVersion,turns:0,floor:3,roofAsset:'live:wood',linkedPenAisle:aisle,penNames,columns:columnsByPen.flat(),columnsByPen};
}
export async function openDuneshadeFourBaySource(builder,source=duneshadeFourBaySource){
 assert.deepEqual(source,duneshadeFourBaySource);
 const frozen=await openPinnedBuilderSources(builder),original=frozen.sources.get(source.canonicalId);
 assert.equal(frozen.builderHead,'adcdef7351e4c18a0129c50624cad4f7889e828b');
 assert.equal(original.version,source.sourceVersion);
 const {blueprint}=await readPinnedBlueprint(frozen.inherited,original);
 const policy=deriveEmptyFourBayPolicy(blueprint),load=name=>import(pathToFileURL(resolve(builder,name)));
 const {createHearthFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs'),{planBuildingPlacement}=await load('src/building-pool/unified/placement.mjs');
 const placement=createHearthFixtureContract(blueprint,{sourceVersion:source.sourceVersion,turns:0,maxFoundationCells:blueprint.placements.filter(p=>p.role==='foundation').length*4});
 assert.equal(hash(placement),source.placementContractSha256);
 const overlay=buildReviewedHearthOverlay(blueprint,source.sourceVersion,{},buildHearthsDoorSuccessor);
 const entry=Object.freeze({canonicalId:source.canonicalId,sourceVersion:source.sourceVersion,category:'stable',biome:'desert',size:'small',placement,settlements:Object.freeze(['village'])});
 const exact=(id,o)=>id===source.canonicalId&&o?.version===source.sourceVersion&&o.settlement==='village';
 // Detached prospective source. Never grants site, worker, shelter activation or admission.
 return {policy,blueprint,fixture:null,sourceBindingSha256:hash({source,policy}),overlaySha256:hash(overlay),mount(value){assert.equal(hash(value),source.sourceVersion);return buildReviewedHearthOverlay(value,source.sourceVersion,{},buildHearthsDoorSuccessor);},catalog:Object.freeze({get:id=>id===source.canonicalId?entry:null,loadBlueprint:async(id,o)=>exact(id,o)?blueprint:null,planPlacement:(id,o,ground)=>exact(id,o)&&o.turns===0?planBuildingPlacement(placement,{origin:o.origin,turns:0},ground):null})};
}