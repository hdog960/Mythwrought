import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {trapCatalog,initialTrapState,advanceTrap} from '../src/forgotten-depths/traps.mjs';
function check(v,msg){if(!v)throw Error(msg);}
function scenario(spec){
 const p=spec.trigger.find(c=>spec.path.some(q=>q[0]===c[0]&&q[2]===c[2]))??spec.trigger[0],body=[p[0]+.2,p[1],p[2]+.2,p[0]+.8,p[1]+1.78,p[2]+.8],clear=()=>0,obs=(tick,body,readCell=clear,disarmed=false)=>({tick,body,readCell,disarmed});
 let s=advanceTrap(spec,initialTrapState(),obs(0,body));check(s.state.phase==="warning"&&s.exposure.length===0&&s.cues[0]==="warning","warning");
 const a=advanceTrap(spec,s.state,obs(spec.timing.warning,body));check(a.state.phase==="active"&&a.exposure.length>0,"activation");
 const shield=advanceTrap(spec,s.state,obs(spec.timing.warning,body,()=>3));check(shield.exposure.length===0,"shield");
 const unknown=advanceTrap(spec,s.state,obs(spec.timing.warning,body,()=>undefined));check(unknown.exposure.length===0,"unknown");
 const bridge=advanceTrap(spec,initialTrapState(),obs(0,[body[0],body[1]+2,body[2],body[3],body[4]+2,body[5]]));check(bridge.state.phase==="ready","bridge");
 const d=advanceTrap(spec,s.state,obs(1,body,clear,true));check(d.state.phase==="disarmed"&&!d.exposure.length,"disarm");
 const c=advanceTrap(spec,a.state,obs(spec.timing.warning+spec.timing.active,null));check(c.state.phase==="cooldown","cooldown");
 const ready=advanceTrap(spec,c.state,obs(c.state.until,null));check(ready.state.phase==="ready","reset");
 return true;
}
test('mechanical traps warn, expose, cool down and permit construction counterplay',()=>{const families=new Set();let count=0;for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){const c=candidateForRegion(seed,rx,rz);if(!c)continue;const b=buildDungeonGeometry(c,buildGraph(c)),f=furnishDungeon(b);for(const spec of trapCatalog(b,f)){assert.ok(scenario(spec));families.add(spec.family);count++;}}assert.equal(families.size,3);assert.ok(count>0);});
