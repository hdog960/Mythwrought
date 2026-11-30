import {MobEngine,FIXED_STEP} from '../src/mobs/engine.mjs';
import {PopulationManager as OriginalPopulation} from '../src/mobs/ecology.mjs';
import {BehaviorController as OriginalBehavior} from '../src/mobs/behavior.mjs';
import {PopulationManager} from '../src/age-of-integration/continuity-ecology.mjs';
import {BehaviorController} from '../src/age-of-integration/continuity-behavior.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1500));};
const reject=fn=>{let denied=false;try{fn()}catch{denied=true;}eq(denied,true);};
const clone=x=>JSON.parse(JSON.stringify(x));let revision=1;
const world={revision:()=>revision,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'plains',light:8,dayPhase:'day'}),medium:()=> 'air'};
const make=()=>{const e=new MobEngine(world,179);e.spawn('goblin',[1,1,1]);e.spawn('zombie',[40,1,1]);return e;};
let a=make(),b=make(),c=make();const options={seed:179,species:['goblin'],spawnOnFirstVisit:true};const original=new OriginalPopulation(a,world,options),continuous=new PopulationManager(b,world,options);let restored=new PopulationManager(c,world,options);
const observer=[0,1,0],regions=[{cx:1,cz:0,section:0,feet:1},{cx:0,cz:1,section:0,feet:1}];
let births=0,attempts=0;
for(let i=0;i<40;i++){
 const x=original.advance(.5,observer,regions),y=continuous.advance(.5,observer,regions),z=restored.advance(.5,observer,regions);
 eq(y,x);eq(z,x);eq(a.checkpoint(),b.checkpoint());eq(c.checkpoint(),b.checkpoint());eq(restored.checkpoint(),continuous.checkpoint());births+=Number(Boolean(x.spawned));attempts+=x.evaluated;
 if([3,13,24].includes(i)){const s=restored.checkpoint(),bytes=JSON.stringify(s);c.dispose();c=MobEngine.fromCheckpoint(world,s.engine);restored=PopulationManager.fromCheckpoint(c,world,options,clone(s),raw=>raw===bytes);eq(restored.checkpoint(),s);}
}
const es=restored.checkpoint();eq(es.time,20);eq(es.regions.length,2);eq(es.cursor>0,true);eq(attempts>0,true);eq(a.all().some(m=>m.position[0]===40),false);
reject(()=>PopulationManager.fromCheckpoint(c,world,options,es,()=>false));reject(()=>PopulationManager.fromCheckpoint(c,world,{...options,seed:180},es,()=>true));reject(()=>PopulationManager.fromCheckpoint(c,world,options,{...es,regions:[...es.regions,es.regions[0]]},()=>true));reject(()=>PopulationManager.fromCheckpoint(c,world,options,{...es,next:0},()=>true));
revision++;reject(()=>PopulationManager.fromCheckpoint(c,world,options,es,()=>true));revision--;
a.dispose();b.dispose();c.dispose();
const aiEngine=()=>{const e=new MobEngine(world,179);e.spawn('goblin',[1,1,1]);e.spawn('horse',[3,1,3]);return e;};
a=aiEngine();b=aiEngine();c=aiEngine();const oa=new OriginalBehavior(a,world),ob=new BehaviorController(b,world);let oc=new BehaviorController(c,world);
const targets=[{id:'player',position:[4,1,1],height:1.7,alive:true,threatening:true},{id:'player',position:[12,1,1],height:1.7,alive:true,threatening:false}];
let attackA=[],attackB=[],attackC=[],nonemptyPaths=0,observedStates=new Set();
for(let i=0;i<150;i++){
 const target=targets[i<100?0:1],ctx=out=>({target,onAttack:(mob,t)=>out.push([i,mob.id,t.id])});
 eq(oa.advance(FIXED_STEP,ctx(attackA)),ob.advance(FIXED_STEP,ctx(attackB)));eq(oc.advance(FIXED_STEP,ctx(attackC)),1);
 eq(a.checkpoint(),b.checkpoint());eq(c.checkpoint(),b.checkpoint());eq(oc.checkpoint(),ob.checkpoint());eq(attackA,attackB);eq(attackC,attackB);
 const s=oc.checkpoint();nonemptyPaths+=Number(s.navigation.paths.length>0);for(const [,m] of s.memory)observedStates.add(m.state);
 if([15,39,80,119].includes(i)){const bytes=JSON.stringify(s);c.dispose();c=MobEngine.fromCheckpoint(world,s.engine);oc=BehaviorController.fromCheckpoint(c,world,clone(s),raw=>raw===bytes);eq(oc.checkpoint(),s);}
}
const bs=oc.checkpoint();eq(nonemptyPaths>0,true);eq(observedStates.size>2,true);eq(attackA.length>0,true);
reject(()=>BehaviorController.fromCheckpoint(c,world,bs,()=>false));reject(()=>BehaviorController.fromCheckpoint(c,world,{...bs,memory:[...bs.memory,bs.memory[0]]},()=>true));reject(()=>BehaviorController.fromCheckpoint(c,world,{...bs,navigation:{...bs.navigation,left:97}},()=>true));revision++;reject(()=>BehaviorController.fromCheckpoint(c,world,bs,()=>true));revision--;
a.dispose();b.dispose();c.dispose();
console.log('S55 continuity',n,births,attempts,nonemptyPaths,attackA.length,[...observedStates]);
