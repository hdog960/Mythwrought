// HB6 S11: isolated next support cohort and exact producer AABB audit.
import {getHearthsSession05Houses} from './session05-houses.mjs';
import {getHearthsSession06Buildings} from './session06-buildings.mjs';
import {buildHearthsSupportSuccessor,getHearthsSupportSuccessors} from './session09-support.mjs';
import {getHearthsSession10SupportSuccessors} from './session10-support.mjs';
import {hearthsDoorBoxes,hearthsDoorCrossingSweep} from './session08-door-successors.mjs';
import {resolvePack2BuilderAsset} from '../../builder-assets/pack2.mjs';
import {pack4BuilderPlacement} from '../../block-packs/pack-4/builder-handoff.mjs';
import {getResidentialFurniture,RESIDENTIAL_VARIANTS} from '../../block-packs/pack-5/residential-furnishings.mjs';
import {orientedParts} from '../../block-packs/pack-5/fixture.mjs';
import {BODY_RADIUS,BODY_HEIGHT} from '../../voxel.mjs';
const key=p=>p.join(',');
const shift=(b,p)=>b.map((v,i)=>v+p[i%3]);
const overlaps=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
const rotations={north:0,east:1,south:2,west:3};
function translated(box,at){
 const b=box.bounds??box;
 if(!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite)||![0,1,2].every(i=>b[i]>=0&&b[i]<b[i+3]&&b[i+3]<=1))throw Error('Invalid original producer box');
 return shift(b,at);
}
export function getHearthsSession11SupportCohort(){return [...getHearthsSession05Houses(),...getHearthsSession06Buildings()].map(buildHearthsSupportSuccessor);}
export function getHearthsSession11SupportSuccessors(){return getHearthsSession11SupportCohort().filter(s=>s.piers.length);}
export function auditHearthsPierFixtureClearance(s){
 const originalKeys=new Set(s.original.placements.map(p=>key(p.at)));
 const additions=s.staticPlacements.filter(p=>!originalKeys.has(key(p.at)));
 const expected=new Set(s.piers.flatMap(([x,z])=>[1,2,3].map(y=>key([x,y,z]))));
 if(additions.length!==expected.size||additions.some(p=>!expected.has(key(p.at))||p.asset!=='pack2:013'))throw Error('Unexpected pier geometry '+s.id);
 const boxes=additions.flatMap(p=>resolvePack2BuilderAsset(p.asset,p.orientation).shape.boxes.map(b=>translated(b,p.at)));
 if(boxes.length!==additions.length||boxes.some((b,i)=>key(b)!==key(shift([0,0,0,1,1,1],additions[i].at))))throw Error('Non-full oak producer');
 const fixtures=[],doorBoxes=[],sweeps=[];
 let pack4=0,pack5=0,partCount=0,unresolvedVariant=0;
 for(const p of s.staticPlacements){
  if(p.asset.startsWith('pack4:')){
   const a=pack4BuilderPlacement(p).physical;
   fixtures.push({asset:p.asset,at:p.at,collision:a.collision.map(b=>translated(b,p.at)),visible:a.visible.map(b=>translated(b,p.at))});pack4++;
  }else if(p.asset.startsWith('pack5:')&&p.role==='furnishing'){
   if(!Object.hasOwn(rotations,p.orientation))throw Error('Unknown fixture orientation');
   // A missing authored variant is NOT silently resolved. Check every legal
   // original variant conservatively and report unresolved selection separately.
   const variants=p.variant?[p.variant]:RESIDENTIAL_VARIANTS[p.asset];
   if(!variants?.length)throw Error('Unknown fixture variants');
   if(!p.variant)unresolvedVariant++;
   for(const variant of variants){
    for(const q of orientedParts(getResidentialFurniture(p.asset,variant),rotations[p.orientation])){
     const cell=q.cell.map((v,i)=>v+p.at[i]);
     fixtures.push({asset:p.asset,variant,at:cell,collision:q.collisionBoxes.map(b=>translated(b,cell)),visible:q.boxes.map(b=>translated(b,cell))});partCount++;
    }
   }
   pack5++;
  }
 }
 for(const d of s.doors){doorBoxes.push(...hearthsDoorBoxes(d,true),...hearthsDoorBoxes(d,false));sweeps.push(hearthsDoorCrossingSweep(d));}
 const collisions=[],counts={pierCells:additions.length,pierBoxes:boxes.length,pack4,pack5,partCount,unresolvedVariant,collisionComparisons:0,visibleComparisons:0,doorComparisons:0,sweepComparisons:0,adjacentBodyComparisons:0};
 for(const a of boxes){
  for(const f of fixtures)for(const [kind,list] of [['collision',f.collision],['visible',f.visible]])for(const b of list){counts[kind+'Comparisons']++;if(overlaps(a,b))collisions.push({kind,at:f.at,asset:f.asset,variant:f.variant,pier:a,box:b});}
  for(const b of doorBoxes){counts.doorComparisons++;if(overlaps(a,b))collisions.push({kind:'door',pier:a,box:b});}
  for(const b of sweeps){counts.sweepComparisons++;if(overlaps(a,b))collisions.push({kind:'sweep',pier:a,box:b});}
  // Adjacent retained floor positions only; full body at cell center, not
  // arbitrary off-center sweeps, continuous hinges or live host simulation.
  for(const [x,y,z] of s.effective.walkable){if(x+1<a[0]||x>a[3]||z+1<a[2]||z>a[5])continue;
   const b=[x+.5-BODY_RADIUS,y,z+.5-BODY_RADIUS,x+.5+BODY_RADIUS,y+BODY_HEIGHT,z+.5+BODY_RADIUS];counts.adjacentBodyComparisons++;if(overlaps(a,b))collisions.push({kind:'body',pier:a,box:b});
  }
 }
 return {id:s.id,counts,collisions,scope:'isolated-producer-aabb-not-live',quotaDelta:0};
}
export function getHearthsSession11AffectedPierAudits(){
 return [...getHearthsSupportSuccessors().filter(s=>s.piers.length),...getHearthsSession10SupportSuccessors(),...getHearthsSession11SupportSuccessors()].map(auditHearthsPierFixtureClearance);
}
