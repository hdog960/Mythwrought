import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {trapCatalog,initialTrapState,advanceTrap} from '../src/forgotten-depths/traps.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function hazardExercise(m,spec){
 const p=spec.trigger.find(c=>spec.path.some(q=>q[0]===c[0]&&q[2]===c[2]))??spec.trigger[0],body=[p[0]+.2,p[1],p[2]+.2,p[0]+.8,p[1]+1.78,p[2]+.8],clear=()=>0,obs=(tick,body,readCell=clear,disarmed=false)=>({tick,body,readCell,disarmed});
 const s=m.advanceTrap(spec,m.initialTrapState(),obs(0,body));check(s.state.phase==="warning"&&s.exposure.length===0,"warning");
 let elapsed=0;if(spec.family==="crushing-ceiling")elapsed=24;if(spec.family==="rolling-stone")elapsed=6*Math.abs(p[spec.axis==="x"?0:2]-spec.path[0][spec.axis==="x"?0:2]);if(spec.family==="toxic-mist")elapsed=40;if(spec.family==="falling-rubble")elapsed=16+4*Math.abs(p[spec.axis==="x"?0:2]-spec.path[0][spec.axis==="x"?0:2]);
 if(spec.family==="crushing-wall")elapsed=6*Math.abs(p[spec.axis==="x"?0:2]-spec.path[0][spec.axis==="x"?0:2]);if(spec.family==="freezing-vent")elapsed=36;
 if(spec.family==="magical-pulse")elapsed=16;
 if(spec.family==="spectral-projectiles"){const axis=spec.axis==="x"?0:2,cross=axis===0?2:0;elapsed=(p[axis]-spec.path[0][axis])*5+(p[cross]-spec.path[0][cross])*4;}
 const t=spec.timing.warning+elapsed,a=m.advanceTrap(spec,s.state,obs(t,body));check(a.state.phase==="active"&&a.exposure.length>0,"activation "+spec.family);
 check(m.advanceTrap(spec,s.state,obs(t,body,()=>3)).exposure.length===0,"shield");check(m.advanceTrap(spec,s.state,obs(t,body,()=>undefined)).exposure.length===0,"unknown");
 check(m.advanceTrap(spec,m.initialTrapState(),obs(0,[body[0],body[1]+2,body[2],body[3],body[4]+2,body[5]])).state.phase==="ready","bridge avoids trigger");
 check(m.advanceTrap(spec,s.state,obs(1,body,clear,true)).state.phase==="disarmed","disarm");
 const c=m.advanceTrap(spec,a.state,obs(spec.timing.warning+spec.timing.active,null));check(c.state.phase==="cooldown","cooldown");check(m.advanceTrap(spec,c.state,obs(c.state.until,null)).state.phase==="ready","reset");
 if(["crushing-ceiling","rolling-stone","toxic-mist","falling-rubble","crushing-wall","freezing-vent"].includes(spec.family))check(m.advanceTrap(spec,s.state,obs(spec.timing.warning,body)).exposure.length===0,"premature exposure "+spec.family);
 if(spec.family==="cursed-tiles")check(m.advanceTrap(spec,s.state,obs(spec.timing.warning+8,body)).exposure.length===0,"alternating safe tiles");
 if(spec.family==="magical-pulse")check(m.advanceTrap(spec,s.state,obs(spec.timing.warning,body)).exposure.length===0,"expanding wave warning");
 if(spec.family==="electric-arc")check(m.advanceTrap(spec,s.state,obs(spec.timing.warning+6,body)).exposure.length===0,"arc pulse gap");
 if(["crushing-wall","freezing-vent","electric-arc","spectral-projectiles"].includes(spec.family)){const axis=spec.axis==="x"?0:2,wall=spec.path[0][axis];check(m.advanceTrap(spec,s.state,obs(t,body,(...q)=>q[axis]===wall?4:0)).exposure.length===0,"source-side shielding");}
 if(spec.family==="flame-vent")check(m.advanceTrap(spec,s.state,obs(spec.timing.warning+7,body)).exposure.length===0,"flame pulse gap");
 if(spec.family==="toxic-mist"){const axis=spec.axis==="x"?0:2,wall=spec.path[0][axis]+1;check(m.advanceTrap(spec,s.state,obs(t,body,(...q)=>q[axis]===wall?4:0)).exposure.length===0,"gas divider");}
 return true;
}
test('fourteen timed traps including staggered spectral projectile lanes retain warning and counterplay',()=>{const m={advanceTrap,initialTrapState},families=new Set();for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b);for(const spec of trapCatalog(b,f)){assert.ok(hazardExercise(m,spec));families.add(spec.family);}}assert.equal(families.size,14);});
