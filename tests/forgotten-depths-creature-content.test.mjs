import test from 'node:test';
import assert from 'node:assert/strict';
import {FD_SPECIES} from '../src/forgotten-depths/encounters.mjs';
import {dungeonModelAuthors,creatureHazard} from '../src/forgotten-depths/creature-content.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function modelExercise(m,report){
 const authors=m.dungeonModelAuthors(m.FD_SPECIES),signatures=new Set();
 for(const [id,author] of Object.entries(authors)){
  const spec=m.FD_SPECIES.find(s=>s.id===id),parts=[];author((...p)=>parts.push(p));
  check(parts.length>8&&parts.length<=64,"part count");
  // Actual corner coordinates are bounded without assuming a renderer.
  for(const [x,y,z,w,h,d,color,joint,tilt,taper] of parts){check(/^[a-f0-9]{6}$/.test(color)&&[x,y,z,w,h,d,tilt,taper].every(Number.isFinite)&&[w,h,d].every(n=>n>0),"part validity");for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){const scale=b>0?taper:1,u=a*w*scale*.5,v=b*h*.5,px=x+u*Math.cos(tilt)-v*Math.sin(tilt),py=y+u*Math.sin(tilt)+v*Math.cos(tilt),pz=z+c*d*scale*.5;check(py>=-1e-6&&py<=spec.height+1e-6&&Math.hypot(px,pz)<=spec.radius+1e-6,"model envelope "+id+" "+[px,py,pz]);}}
  signatures.add(JSON.stringify(parts.map(p=>p.slice(0,6))));report.parts+=parts.length;report.models++;
 }
 check(signatures.size===14,"distinct geometry");
 for(const name of ["forgotten-knight","crypt-stalker","cursed-scholar","hollow-sentinel","soulbound-guardian","dungeon-mimic","bone-construct","abyssal-warden","ancient-executioner","spectral-archer","grave-crawler","rune-wraith","ironbound-construct","drowned-revenant"]){const spec=m.FD_SPECIES.find(s=>s.id==="fd-species:"+name);for(const facing of [[1,0],[-1,0],[0,1],[0,-1]]){const obs={speciesId:spec.id,ability:spec.ability,actorId:"fixture",actionId:"fixture-strike",tick:10,phase:"strike",revision:"r",origin:[0,-70,0],facing},rev=()=>"r",result=m.creatureHazard(spec,obs,()=>0,rev);check(result?.cells.length>0,"strike cells");check(!m.creatureHazard(spec,obs,()=>4,rev),"cover");check(!m.creatureHazard(spec,obs,()=>undefined,rev),"unknown");check(!m.creatureHazard(spec,{...obs,phase:"warning"},()=>0,rev),"warning");check(!m.creatureHazard(spec,obs,()=>0,()=>"changed"),"stale");report.strikes++;report.denials+=4;}}
}
test('fourteen unique creature box models fit declared envelopes and fourteen owner-strike geometries respect cover',()=>{const report={models:0,parts:0,strikes:0,denials:0};modelExercise({FD_SPECIES,dungeonModelAuthors,creatureHazard},report);assert.equal(report.models,14);assert.equal(report.strikes,56);assert.equal(report.denials,224);});
