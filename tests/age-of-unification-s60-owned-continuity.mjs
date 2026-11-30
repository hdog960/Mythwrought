import assert from 'node:assert/strict';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {BehaviorController} from '../src/age-of-integration/continuity-behavior.mjs';
import {CompanionManager as OriginalCompanion} from '../src/mobs/companion.mjs';
import {AnimalInteractions as OriginalAnimals} from '../src/mobs/animal-interactions.mjs';
import {MobCombat as OriginalCombat,DemoTarget} from '../src/mobs/combat.mjs';
import {CompanionManager} from '../src/age-of-integration/continuity-companion.mjs';
import {AnimalInteractions} from '../src/age-of-integration/continuity-animal-interactions.mjs';
import {MobCombat} from '../src/age-of-integration/continuity-combat.mjs';
let n=0;const eq=(a,b)=>{n++;assert.deepEqual(a,b);};const reject=f=>{n++;assert.throws(f,TypeError);};
const world={revision:()=>1,volume:p=>p[1]<1?'solid':'clear',grounded:p=>Math.abs(p[1]-1)<.08,residentAt:()=>true,lineOfSight:()=>true,environment:()=>({hazard:false,biome:'meadow',light:.8,dayPhase:'day',objects:[],climbable:false}),medium:()=> 'air'};
const player={id:'player',position:[0,1,0],height:1.72,alive:true};
const make=(original=false)=>{const e=new MobEngine(world,179),horse=e.spawn('horse',[1,1,0]),other=e.spawn('horse',[2,1,0]),pet=e.spawn('glownewt',[0,1,1]),enemy=e.spawn('goblin',[0,1,1.7]);const ai=new BehaviorController(e,world),combat=new (original?OriginalCombat:MobCombat)(e,world,ai);return {e,horse,other,pet,enemy,ai,combat,c:new (original?OriginalCompanion:CompanionManager)(e,world,combat),a:new (original?OriginalAnimals:AnimalInteractions)(e,world)};};
const a=make(true),b=make(),c=make();let restores=0;
function compare(){eq(b.e.checkpoint(),a.e.checkpoint());eq(c.e.checkpoint(),a.e.checkpoint());eq(b.c.checkpoint(),a.c.checkpoint());eq(c.c.checkpoint(),a.c.checkpoint());eq(c.c.privateCheckpoint(),b.c.privateCheckpoint());eq(b.a.checkpoint(),a.a.checkpoint());eq(c.a.checkpoint(),a.a.checkpoint());eq(c.a.privateCheckpoint(),b.a.privateCheckpoint());}
function restore(){const p=c.c.privateCheckpoint(),q=c.a.privateCheckpoint(),raw=JSON.stringify(p),r=JSON.stringify(q);c.c=CompanionManager.fromPrivateCheckpoint(c.e,world,c.combat,p,v=>v===raw);c.a=AnimalInteractions.fromPrivateCheckpoint(c.e,world,q,v=>v===r,x=>x.owner===player.id&&x.id===c.horse);restores++;compare();}
function each(fn){const x=fn(a);eq(fn(b),x);eq(fn(c),x);compare();return x;}
eq(each(x=>x.c.befriend(x.pet,player)),true);eq(each(x=>x.a.tame(x.horse,player)),true);eq(each(x=>x.a.mount(x.horse,player)),true);eq(each(x=>x.a.steer(player,[.3,.7],true)),true);eq(each(x=>x.a.directive(x.e.get(x.horse))).state,'mounted-run');eq(each(x=>x.a.breed(x.horse,x.other))!==null,true);eq(each(x=>x.a.breed(x.horse,x.other)),null);
eq(each(x=>x.c.hurt(x.pet,100)),true);eq(each(x=>x.c.rescue(x.pet,player)),false);restore();
for(let i=0;i<10;i++)each(x=>{x.c.advance(.13);x.a.advance(.13);});
eq(each(x=>x.c.rescue(x.pet,player)),true);eq(each(x=>x.c.hurt(x.pet,1)),false);restore();
for(let i=0;i<24;i++)each(x=>{x.c.advance(.13);x.a.advance(.13);});
eq(each(x=>x.c.hurt(x.pet,1)),true);eq(each(x=>x.c.command(x.pet,player,'stay')),true);
eq(each(x=>x.c.command(x.pet,player,'follow')),true);each(x=>x.c.directive(x.e.get(x.pet),player,x.enemy));restore();
for(let i=0;i<112;i++){each(x=>{x.c.advance(.13);x.a.advance(.13);});if(i===55)restore();}
eq(c.a.privateCheckpoint().parents.length,0);eq(each(x=>x.a.riderPosition(player))!==null,true);eq(each(x=>x.a.dismount(player)),true);restore();
const as=b.a.privateCheckpoint(),cs=b.c.privateCheckpoint();reject(()=>AnimalInteractions.fromPrivateCheckpoint(b.e,world,as,()=>false,()=>true));reject(()=>CompanionManager.fromPrivateCheckpoint(b.e,world,{...cs,time:-1},()=>true));reject(()=>CompanionManager.fromPrivateCheckpoint(b.e,world,cs,()=>false));
for(const x of [a,b,c])x.e.dispose();
// Actual original behavior + original combat launch/flight, with a restored
// continuity owner bound to the same target facts; no fabricated bolt.
const cave={...world,environment:()=>({hazard:false,biome:'cave',light:.25,dayPhase:'night',objects:[],climbable:false})};
function ranged(original){const e=new MobEngine(cave,77);e.spawn('skeleton',[0,1,0]);const ai=new BehaviorController(e,cave),target=new DemoTarget([4,1,0],{id:'player',health:1000});return {e,ai,target,combat:new (original?OriginalCombat:MobCombat)(e,cave,ai)};}
const x=ranged(true),y=ranged(false),z=ranged(false);let flights=0,hits=0,boltRestores=0;
for(let i=0;i<240;i++){
 const dt=1/30,k=x.combat.advance(dt,x.target);eq(y.combat.advance(dt,y.target),k);eq(z.combat.advance(dt,z.target),k);
 eq(y.e.checkpoint(),x.e.checkpoint());eq(z.e.checkpoint(),x.e.checkpoint());eq(y.combat.projectiles,x.combat.projectiles);eq(z.combat.projectiles,x.combat.projectiles);eq(z.combat.events,x.combat.events);eq(z.target.health,x.target.health);eq(y.target.health,x.target.health);eq(z.combat.privateCheckpoint(),y.combat.privateCheckpoint());
 flights+=Number(x.combat.projectiles.length>0);hits+=x.combat.events.filter(e=>e.type==='damage').length;
 if(z.combat.projectiles.length&&boltRestores<5){const s=z.combat.privateCheckpoint(),raw=JSON.stringify(s);z.combat=MobCombat.fromPrivateCheckpoint(z.e,cave,z.ai,s,v=>v===raw,z.target);eq(z.combat.privateCheckpoint(),s);boltRestores++;}
}
eq(flights>0,true);eq(hits>0,true);eq(boltRestores,5);
const s=z.combat.privateCheckpoint();reject(()=>MobCombat.fromPrivateCheckpoint(z.e,cave,z.ai,s,()=>false,z.target));reject(()=>MobCombat.fromPrivateCheckpoint(z.e,cave,z.ai,s,()=>true,new DemoTarget([9,1,0],{id:'player'})));
for(const q of [x,y,z])q.e.dispose();
console.log('S60 original owned/combat continuity',JSON.stringify({assertions:n,ownedRestores:restores,flightFrames:flights,damageEvents:hits,boltRestores}));
