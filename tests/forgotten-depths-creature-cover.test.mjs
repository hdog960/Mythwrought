import test from 'node:test';
import assert from 'node:assert/strict';
import {FD_SPECIES} from '../src/forgotten-depths/encounters.mjs';
import {creatureHazard} from '../src/forgotten-depths/creature-content.mjs';
// Independent closed-square line intersection (not the production grid traversal).
function crosses(origin,target,block){
 if(target[1]!==block[1]||block[0]===origin[0]&&block[2]===origin[2])return false;
 let lo=0,hi=1;
 for(const i of [0,2]){const d=target[i]-origin[i],a=block[i]-.5-origin[i],b=block[i]+.5-origin[i];if(d===0){if(a>0||b<0)return false;}else{lo=Math.max(lo,Math.min(a/d,b/d));hi=Math.min(hi,Math.max(a/d,b/d));if(lo>hi+1e-10)return false;}}
 return true;
}
function exercise(species,hazard,legacy){
 const report={patterns:0,openCells:0,scenarios:0,removed:0,legacyLeaks:0,retained:0,invalid:0,upperCells:0},ck=(x,msg)=>{if(!x)throw Error(msg)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 for(const spec of species)for(const facing of [[1,0],[-1,0],[0,1],[0,-1]]){
  const obs={speciesId:spec.id,ability:spec.ability,actorId:"fixture",actionId:"fixture-strike",tick:10,phase:"strike",revision:"r",origin:[0,-70,0],facing},rev=()=>"r",empty=hazard(spec,obs,()=>0,rev),cells=empty.cells;
  ck(cells.length>0,"empty pattern");if(legacy)ck(eq(empty,legacy(spec,obs,()=>0,rev)),"empty pattern changed");report.patterns++;report.openCells+=cells.length;
  const blockers=new Map();
  for(const p of cells)for(let x=Math.min(0,p[0]);x<=Math.max(0,p[0]);x++)for(let z=Math.min(0,p[2]);z<=Math.max(0,p[2]);z++){const q=[x,p[1],z];if(crosses(obs.origin,p,q))blockers.set(q.join(","),q);}
  for(const block of blockers.values())for(const material of [4,undefined]){
   const read=(...p)=>eq(p,block)?material:0,got=hazard(spec,obs,read,rev)?.cells??[],old=legacy?.(spec,obs,read,rev)?.cells??[];
   ck(got.every(p=>cells.some(q=>eq(q,p))&&!crosses(obs.origin,p,block)),"blocked path emitted "+spec.id);
   if(legacy){const expected=old.filter(p=>!crosses(obs.origin,p,block));ck(eq(expected,got),"unrelated behavior changed");report.legacyLeaks+=old.length-expected.length;}
   report.removed+=cells.length-got.length;report.retained+=got.length;report.scenarios++;
  }
  for(const bad of [{...obs,facing:[...facing,0]},{...obs,origin:[0,257,0]},{...obs,origin:[0,-211,0]},{...obs,origin:[Number.MAX_SAFE_INTEGER,-70,0]}]){ck(!hazard(spec,bad,()=>0,rev),"invalid input");report.invalid++;}
  const high=hazard(spec,{...obs,origin:[0,256,0]},()=>0,rev)?.cells??[];ck(high.every(p=>p[1]<=256),"upper bound");report.upperCells+=high.length;
 }
 return report;
}
test('creature hazard paths respect solid and unknown corner cover without exceeding physical height',()=>{const r=exercise(FD_SPECIES,creatureHazard,null);assert.deepEqual(r,{"patterns":80,"openCells":804,"scenarios":2168,"removed":6560,"legacyLeaks":0,"retained":30600,"invalid":320,"upperCells":448});});