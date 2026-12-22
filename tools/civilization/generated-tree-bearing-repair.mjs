// Authenticate the exact aggregate source closure again on the undisputed BEFORE
// image. The original proposal provides contact coordinates, not permission.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {planGeneratedTreeClearance} from '../../src/civilization/prestige-generated-trees.mjs';
import {planSnowTreeClearance} from '../../src/civilization/prestige-snow-bearing.mjs';
import {settlementFootingContacts} from '../../src/civilization/settlement-footing-fills.mjs';
import {orientFoundationContact} from '../../src/civilization/settlement-foundation-centers.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {discoverProceduralSettlementSite,settlementRegionContains,settlementBiomeAt,settlementCellProtected} from '../../src/civilization/site-discovery.mjs';
import {BLOCK,worldKey} from '../../src/voxel.mjs';
import {draftVillagePlacementStorage} from '../../src/civilization/placement-save-repair.mjs';
import {PHYSICAL_MAX_Y} from '../../src/world-height.mjs';
import {maxPrestigeBrushEdits} from '../../src/civilization/prestige-hill-brush.mjs';
import {claimedColumns} from './plan-initial-prestige-frontage.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const edits=i=>new Map(JSON.parse(i.base[0]).edits.map(([x,y,z,id])=>[worldKey(x,y,z),id]));
const xyz=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger);
const xz=(x,z)=>x+','+z;
export function checkGeneratedTreeBearing(plan,proposal,placed,paved,contract,expectedBiome,original){
 const snow=plan.snowTrees!==undefined,forest=plan.forestTrees!==undefined,mountain=plan.mountainTrees!==undefined;
 if(!snow&&!forest&&!mountain)return {ok:true,absent:true};
 assert(Number(snow)+Number(forest)+Number(mountain)===1&&!plan.temperateTree,'mixed terrain-tree records');
 const field=snow?'snowTreeContacts':mountain?'mountainTreeContacts':'forestTreeContacts';
 const record=snow?plan.snowTrees:mountain?plan.mountainTrees:plan.forestTrees;
 const probes=proposal?.[field];assert(Array.isArray(probes)&&probes.length&&probes.every(xyz),'missing original tree contacts');
 assert.deepEqual(proposal.scope,plan.scope);assert.deepEqual(proposal.pose,plan.pose);assert.deepEqual(proposal.original,plan.original);assert.equal(proposal.beforeSha256,plan.beforeSha256);
 assert.equal(hash(placed.before),plan.beforeSha256);assert.deepEqual(paved.before,placed.staged);
 const {seed,generator,site:siteId}=plan.scope;const parts=siteId.split(':');assert.equal(parts.length,5);const [ss,rx,rz]=parts.slice(2).map(Number);assert.equal(ss,seed);
 const storage=draftVillagePlacementStorage(seed,placed.before),{world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
 assert(source==='primary'&&world.seed===seed&&world.base.generationProfile.generator===generator);
 mountSettlementConstruction(world,storage,{includePack3:Object.hasOwn(placed.before,'pack3'),allowCompactPack1:true});
 const site=discoverProceduralSettlementSite(world,rx,rz);assert(site?.id===siteId&&site.biome===expectedBiome&&site.biome===(snow?'snow':mountain?'mountain':'enchanted-forest'));
 const [ox,oy,oz]=plan.pose.origin,[w0,h,d0]=contract.dimensions,[w,d]=plan.pose.turns%2?[d0,w0]:[w0,d0];
 const contact=new Set([...settlementFootingContacts(contract,plan.pose),...(plan.approaches??[]).flat().map(([x,,z])=>[x,z]),...(plan.road?.route??[]).map(([x,,z])=>[x,z])].map(([x,z])=>xz(x,z)));
 const volume=([x,y,z])=>x>=ox&&x<ox+w&&z>=oz&&z<oz+d&&y>=oy&&y<oy+h;
 assert(probes.every(([x,y,z])=>contact.has(xz(x,z))||volume([x,y,z])),'tree probe outside original building or route');
 const owners=new Map(),waters=new Map();
 const water=(x,z)=>{const k=xz(x,z);if(!waters.has(k)){let wet=!settlementRegionContains(rx,rz,x,z);for(let y=0;y<=PHYSICAL_MAX_Y&&!wet;y++){const id=world.get(x,y,z);wet=!Number.isSafeInteger(id)||id===76||world.getPack2State(x,y,z)?.id===76;}waters.set(k,wet);}return waters.get(k);};
 const reservedAt=(x,y,z)=>{if(!settlementRegionContains(rx,rz,x,z)||settlementBiomeAt(x,z,seed)!==site.biome||world.edits.has(worldKey(x,y,z))||world.base.edits.has(worldKey(x,y,z))||world.getPack2State(x,y,z)!==null||settlementCellProtected(world,x,y,z))return true;
 const k=xz(x,z);if(!owners.has(k)){const claim=claimedColumns(world.base,x,z,x,z,world,undefined,undefined,forest);owners.set(k,!claim||claim.has(k));}if(owners.get(k))return true;
 for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++)if(water(a,b))return true;return false;};
 const regenerated=snow?planSnowTreeClearance(world,site,{probes,reservedAt}):planGeneratedTreeClearance(world,{probes,reservedAt,biome:site.biome});assert(regenerated.ok&&regenerated.cells.length,'source closure cannot regenerate: '+regenerated.reason);
 assert.deepEqual(record,{...(snow?{kind:'snow-tree-bearing-v1',groups:regenerated.groups}:{kind:mountain?'generated-mountain-conifer-v1':'generated-forest-tree-v1',trees:regenerated.trees}),cells:regenerated.cells.map(({at,material})=>[...at,material])},'whole source tree record differs');
 const before=edits(placed.before),staged=edits(placed.staged),final=edits(paved.staged),declared=new Set(),cuts=new Set((plan.cuts??[]).map(c=>worldKey(...c.at))),fill=new Set();
 for(const r of [...(plan.foundation??[]),...(plan.approachFill??[]),...(plan.derivedApproachFill??[]),...(plan.recessLanding?.rows??[])])for(let y=r.fromY;y<r.toYExclusive;y++)fill.add(worldKey(r.x,y,r.z));
 for(const row of plan.caveBearing?.columns??[])for(const at of row.cells)fill.add(worldKey(...at.slice(0,3)));
 // Mounting an authored full-cell wood block onto an identical natural trunk
 // block legitimately serializes no base edit. Authenticate the exact source
 // and occupied cell rather than mistaking the material match for a live tree.
 const sameAuthoredWood=new Set();
 if(original!==undefined){
  assert.equal(original.id,contract.canonicalId);assert.equal(hash(original),contract.sourceVersion);
  assert.deepEqual(plan.original,{canonicalId:original.id,sourceVersion:contract.sourceVersion});
  for(const c of original.placements){
   if(c.asset!=='live:wood'||c.occupancy?.kind!=='full-cell'||!xyz(c.at))continue;
   const [u,v]=orientFoundationContact(c.at[0],c.at[2],w0,d0,plan.pose.turns);
   sameAuthoredWood.add(worldKey(u+ox,c.at[1]+oy,v+oz));
  }
 }
 for(const [x,y,z,id] of record.cells){const k=worldKey(x,y,z);assert(!declared.has(k)&&!before.has(k)&&world.get(x,y,z)===id,'duplicate or edited source tree');declared.add(k);
 if(id===BLOCK.WOOD&&sameAuthoredWood.has(k)&&!staged.has(k)&&!final.has(k))continue;
 assert(staged.has(k)&&staged.get(k)!==id,'tree remained in stage');assert(final.get(k)===staged.get(k),'paving changed source removal');
 assert(staged.get(k)===BLOCK.AIR||fill.has(k)&&staged.get(k)===BLOCK.STONE||volume([x,y,z]),'unrelated source tree replacement');}
 assert(declared.size+cuts.size+fill.size+(plan.road?.cells?.length??0)<=maxPrestigeBrushEdits,'combined tree terrain budget');
 for(const [k,id] of before){assert(staged.get(k)===id&&final.get(k)===id,'prior edit changed');}
 // No unexplained cut outside exact blueprint volume or declared terrain/road.
 for(const [k,id] of staged){if(before.get(k)===id||declared.has(k)||cuts.has(k)||fill.has(k))continue;const at=k.split(',').map(Number);assert(id!==BLOCK.AIR||volume(at),'undeclared air edit');}
 return {ok:true,groups:snow?record.groups.length:record.trees.length,cells:declared.size};
}
