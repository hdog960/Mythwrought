import assert from 'node:assert/strict';
import {MobEngine as Original,FIXED_STEP} from '../src/mobs/engine.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {PopulationManager} from '../src/age-of-integration/continuity-ecology.mjs';
import {BehaviorController} from '../src/age-of-integration/continuity-behavior.mjs';
import {encodeSimulationContinuity} from '../src/age-of-integration/continuity-envelope.mjs';
import {restoreDetachedSimulation} from '../src/age-of-integration/continuity-detached.mjs';
let n=0;const eq=(a,b)=>{n++;assert.deepEqual(a,b);};const reject=f=>{n++;assert.throws(f,TypeError);};
let rev=1;
const world={revision:()=>rev,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.001,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'forest',light:.5,dayPhase:'day'}),medium:p=>p[0]>7&&p[0]<15&&p[1]<5?'water':'air'};
const setup=Class=>{const e=new Class(world,179);for(const [id,p] of [['moonmoth',[1,2,1]],['mossback',[9,2,1]],['horse',[18,1,1]]])assert.ok(e.spawn(id,p));return e;};
const a=setup(Original),b=setup(MobEngine);let c=setup(MobEngine);
const command=(m,i)=>m.species.id==='moonmoth'?{direction:[.1,.1],mode:'fly',vertical:i<50?.2:-.15}:m.species.id==='mossback'?{direction:[.05,0],mode:'swim',vertical:i<40?.1:-.1}:{direction:[.05,0],jump:i===0||i===40};
let restores=0,steps=0,mode=new Set();
for(let i=0;i<120;i++){
 const dt=[.011,.017,.027,.049][i%4],f=m=>command(m,i);
 const x=a.advance(dt,f);eq(b.advance(dt,f),x);eq(c.advance(dt,f),x);steps+=x;
 eq(b.all(),a.all());eq(c.all(),a.all());eq(c.privateCheckpoint(),b.privateCheckpoint());
 for(const m of c.all())mode.add(m.motionMode);
 if([2,11,29,58,87,111].includes(i)){
   const s=c.privateCheckpoint(),raw=JSON.stringify(s);c.dispose();c=MobEngine.fromPrivateCheckpoint(world,s,v=>v===raw);
   eq(c.privateCheckpoint(),s);restores++;
 }
 if(i%17===16){const e=a.drainEvents();eq(b.drainEvents(),e);eq(c.drainEvents(),e);}
}
eq(mode.has('fly'),true);eq(mode.has('swim'),true);eq(restores,6);eq(steps>0,true);
const s=c.privateCheckpoint();
reject(()=>MobEngine.fromPrivateCheckpoint(world,s,()=>false));reject(()=>MobEngine.fromPrivateCheckpoint(world,{...s,fraction:FIXED_STEP},()=>true));
reject(()=>MobEngine.fromPrivateCheckpoint(world,{...s,motion:[...s.motion,s.motion[0]]},()=>true));
reject(()=>MobEngine.fromPrivateCheckpoint(world,{...s,events:[{type:'unknown',id:s.motion[0][0]}]},()=>true));
rev++;reject(()=>MobEngine.fromPrivateCheckpoint(world,s,()=>true));rev--;
const options={seed:179,species:['goblin'],spawnOnFirstVisit:true},eco=new PopulationManager(c,world,options),ai=new BehaviorController(c,world);
const scope={worldId:'s57-fixture',sourceCommit:'656eb024426a1519a4162828d41a31660fb955b0',sequence:1,worldRevision:rev};
const raw=encodeSimulationContinuity(scope,eco.checkpoint(),ai.checkpoint()),p=c.privateCheckpoint(),praw=JSON.stringify(p);
const witnesses={envelope:v=>v===raw,engine:v=>v===praw};
const detached=restoreDetachedSimulation(world,scope,raw,p,options,witnesses);
eq(detached.engine.privateCheckpoint(),p);eq(detached.ecology.checkpoint(),eco.checkpoint());eq(detached.behavior.checkpoint(),ai.checkpoint());
reject(()=>restoreDetachedSimulation(world,{...scope,sequence:2},raw,p,options,witnesses));
reject(()=>restoreDetachedSimulation(world,scope,raw,p,{...options,seed:180},witnesses));
eq(c.privateCheckpoint(),p);detached.engine.dispose();a.dispose();b.dispose();c.dispose();
console.log('S57 engine/detached native',JSON.stringify({assertions:n,restores,steps,modes:[...mode]}));
