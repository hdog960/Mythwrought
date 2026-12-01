// S71 source-derived surface candidate review, not a live generator policy.
// No rarity/occurrence decision, no terrain edits, no new save or world owner.
import {VoxelWorld,BLOCK,terrainHeight,baseBlock,WORLD_MAX_Y} from '../voxel.mjs';
import {loadExploration,mapStorageKey} from '../exploration-map.mjs';
import {createMobSourceRevision} from '../mobs/source-edit-epoch.mjs';
import {effectiveShrines} from '../age-of-ancients/complete-catalog.mjs';
import {knownLifecycle} from '../age-of-ancients/blessing-policy.mjs';
import {orientedCell} from './oriented-physical-statues.mjs';
const key=p=>p.join(','),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),plans=new Map(effectiveShrines.map(p=>[p.slug,p]));
const integer=x=>Number.isSafeInteger(x)&&Math.abs(x)<=1000000;
const exact=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(v=>Object.hasOwn(o,v));
const fail=reason=>Object.freeze({ok:false,reason});
const baseOwner=w=>Object.getPrototypeOf(w)===VoxelWorld.prototype&&w.generationProfile==null&&!w.pack3Runtime&&!w.manual14Layer&&!w.pack5Layer&&!w.stagedNonblockCollision&&!w.manual14Collision&&!w.pack5Collision;
function geometry(seed,q){
 if(!exact(q,['slug','x','z','turn'])||!integer(q.x)||!integer(q.z)||!Number.isInteger(q.turn)||q.turn<0||q.turn>3)return null;
 const plan=plans.get(q.slug);if(plan?.site!=='surface')return null;
 const minY=Math.min(...plan.cells.map(c=>c[1])),maxY=Math.max(...plan.cells.map(c=>c[1]));
 const h=terrainHeight(q.x,q.z,seed),origin=[q.x,h+1-minY,q.z];
 if(origin[1]+maxY>WORLD_MAX_Y)return null;
 const cells=plan.cells.map(([x,y,z,id])=>[...orientedCell([x,y,z],origin,q.turn),id]),statue=orientedCell(plan.statue,origin,q.turn);
 const points=[...cells.map(c=>c.slice(0,3)),statue,orientedCell(plan.entry,origin,q.turn),orientedCell(plan.equipment,origin,q.turn)];
 const bounds=[Math.min(...points.map(p=>p[0]))-1,h+1,Math.min(...points.map(p=>p[2]))-1,Math.max(...points.map(p=>p[0]))+1,Math.max(origin[1]+maxY,statue[1]+2),Math.max(...points.map(p=>p[2]))+1];
 // Conservative exact natural foundation and rectangular clear envelope.
 // First use original cheap surface source, then full landmark/district reads.
 for(let x=bounds[0];x<=bounds[3];x++)for(let z=bounds[2];z<=bounds[5];z++)
  if(terrainHeight(x,z,seed)!==h||baseBlock(x,h,z,seed)!==BLOCK.GRASS)return null;
 return {plan,origin,statue,cells,bounds,h};
}
export function surfaceCandidateGeometry(seed,q){try{const g=geometry(seed,q);return g?Object.freeze({origin:Object.freeze(g.origin),bounds:Object.freeze(g.bounds),cell:Object.freeze(g.statue)}):null;}catch{return null;}}
const overlaps=(a,b)=>a[0]<=b[3]&&a[3]>=b[0]&&a[2]<=b[5]&&a[5]>=b[2];
export function createNaturalShrineReview({world,worldKey,scope,storage,requests,isCurrent,verifyExploration,verifyProtectedClearance}={}){
 try{
  if(!world||!baseOwner(world)||!scope||typeof worldKey!=='string'||!Array.isArray(requests)||requests.length<1||requests.length>4||
     ![isCurrent,verifyExploration,verifyProtectedClearance].every(f=>typeof f==='function')||isCurrent()!==true)return fail('owner');
  const mapKey=mapStorageKey(world.seed),raw=storage.getItem(mapKey),map=loadExploration(storage,world.seed),revision=createMobSourceRevision(world),epoch=revision();
  // Missing history is not proof of an unexplored world. Explicit trusted
  // review authority must validate the complete existing map bytes.
  if(typeof raw!=='string'||map.readOnly||verifyExploration(Object.freeze({scope,seed:world.seed,raw}))!==true)return fail('exploration-authority');
  const copy=JSON.parse(JSON.stringify(requests)),regions=[],blocks=new Map(),placements=new Map();let sourceReads=0,closed=false;
  const live=()=>!closed&&baseOwner(world)&&isCurrent()===true&&revision()===epoch&&storage.getItem(mapKey)===raw;
  for(const q of copy){
   const g=geometry(world.seed,q);if(!g)return fail('natural-foundation');
   if(regions.some(r=>overlaps(r.bounds,g.bounds)))return fail('site-overlap');
   const identity=knownLifecycle.create(worldKey,q.slug,g.origin).identity, facts=Object.freeze({scope,seed:world.seed,identity,turn:q.turn,bounds:Object.freeze([...g.bounds]),terrainRevision:epoch});
   if(verifyProtectedClearance(facts)!==true)return fail('protected-clearance');
   for(const k of world.edits.keys()){const [x,,z]=k.split(',').map(Number);if(x>=g.bounds[0]&&x<=g.bounds[3]&&z>=g.bounds[2]&&z<=g.bounds[5])return fail('edited-region');}
   for(let x=g.bounds[0];x<=g.bounds[3];x++)for(let z=g.bounds[2];z<=g.bounds[5];z++){
    if(map.has(x,z))return fail('explored-region');
    if(world.get(x,g.h,z)!==BLOCK.GRASS||world.get(x,g.h-1,z)===BLOCK.AIR)return fail('source-support');
    sourceReads+=2;
    for(let y=g.bounds[1];y<=g.bounds[4];y++){sourceReads++;if(world.get(x,y,z)!==BLOCK.AIR)return fail('source-obstruction');}
   }
   for(const c of g.cells){const k=key(c.slice(0,3));if(blocks.has(k))return fail('cell-overlap');blocks.set(k,c[3]);}
   if(blocks.has(key(g.statue)))return fail('statue-obstruction');
   const placement=Object.freeze({identity,origin:Object.freeze([...g.origin]),cell:Object.freeze([...g.statue]),turn:q.turn});
   placements.set(identity,placement);regions.push(facts);
  }
  if(!live()||verifyExploration(Object.freeze({scope,seed:world.seed,raw}))!==true||regions.some(f=>verifyProtectedClearance(f)!==true)||!live())return fail('stale-review');
  const current=()=>{try{return live()&&verifyExploration(Object.freeze({scope,seed:world.seed,raw}))===true&&regions.every(f=>verifyProtectedClearance(f)===true)&&live();}catch{return false;}};
  const terrain=Object.freeze({seed:world.seed,base:world,get(x,y,z){if(!live())throw Error('stale natural review');return blocks.get(key([x,y,z]))??world.get(x,y,z);},rotationAt:(x,y,z)=>world.rotationAt(x,y,z)});
  return Object.freeze({ok:true,terrain,isCurrent:current,terrainRevision:()=>current()?epoch:-1,placements:Object.freeze([...placements.values()]),readPlacement:(id,snap)=>current()&&same(snap.scope,scope)&&placements.has(id)?{...placements.get(id),scope:snap.scope,revision:snap.revision,terrainRevision:epoch}:null,stats:()=>({cells:blocks.size,sites:placements.size,sourceReads,reviewOnly:true}),close(){closed=true;}});
 }catch{return fail('review-unavailable');}
}
