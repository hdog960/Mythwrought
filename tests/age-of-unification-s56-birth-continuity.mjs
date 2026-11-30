import {MobEngine} from '../src/mobs/engine.mjs';
import {PopulationManager as OriginalPopulation} from '../src/mobs/ecology.mjs';
import {PopulationManager} from '../src/age-of-integration/continuity-ecology.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]).slice(0,1200));};
const copy=x=>JSON.parse(JSON.stringify(x));
const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'forest',light:.5,dayPhase:'day'}),medium:()=> 'air'};
const setup=()=>{const e=new MobEngine(world,179);const horse=e.spawn('horse',[40,1,1]);const unowned=e.spawn('zombie',[41,1,1]);const bonded=e.spawn('glownewt',[42,1,1]);eq(e.protectIdentity(bonded),true);return {e,horse,unowned,bonded};};
let a=setup(),b=setup(),c=setup();
const opts={seed:179,species:['goblin'],spawnOnFirstVisit:true,isProtected:m=>m.id===a.horse};
const original=new OriginalPopulation(a.e,world,opts),continuous=new PopulationManager(b.e,world,opts);let restored=new PopulationManager(c.e,world,opts);
const observer=[0,1,0],regions=[{cx:0,cz:0,section:0,feet:1}];
let births=[],removed=null,removedAt=null,replenished=null,attempts=0,restores=0;
for(let i=0;i<100;i++){
  const x=original.advance(.5,observer,regions),y=continuous.advance(.5,observer,regions),z=restored.advance(.5,observer,regions);
  eq(y,x);eq(z,x);eq(a.e.checkpoint(),b.e.checkpoint());eq(c.e.checkpoint(),b.e.checkpoint());eq(restored.checkpoint(),continuous.checkpoint());attempts+=x.evaluated;
  if(x.spawned){births.push([i,x.spawned]);if(removedAt!==null&&i>removedAt&&replenished===null)replenished=i;}
  if(i===12){eq(births.length>0,true);removed=births[0][1];for(const q of [a,b,c])eq(q.e.transition(removed,'removed'),true);removedAt=i;}
  const ae=a.e.drainEvents(),be=b.e.drainEvents(),ce=c.e.drainEvents();eq(ae,be);eq(ce,be);
  if([2,13,22,39,61,82].includes(i)){const s=restored.checkpoint(),raw=JSON.stringify(s);c.e.dispose();c.e=MobEngine.fromCheckpoint(world,s.engine);restored=PopulationManager.fromCheckpoint(c.e,world,opts,copy(s),v=>v===raw);eq(restored.checkpoint(),s);restores++;}
}
eq(births.length>=4,true);eq(replenished!==null,true);eq(replenished-removedAt>=24,true);eq(new Set(births.map(x=>x[1])).size,births.length);
for(const q of [a,b,c]){eq(q.e.get(q.horse)?.state,'dormant');eq(q.e.get(q.bonded)?.state,'dormant');eq(q.e.get(q.bonded)?.important,true);eq(q.e.get(q.unowned)==null,true);eq(q.e.get(removed)==null,true);q.e.dispose();}
console.log('S56 birth candidate',n,births,removedAt,replenished,attempts,restores);
