// AU6/AU9 actual MobEngine admission/restore; controlled owner profile, no live Dungeon balance claim.
import {MobEngine} from '../src/mobs/engine.mjs';
import {getSpecies,speciesRegistry} from '../src/mobs/species.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const id='fd:v1:-4:-3:2/fd1:f294c6d352b9acb6/encounter:r0.3:member:0',modelId='fd-species:bone-construct';
const base=getSpecies('troll'),profile={...base,id:modelId,displayName:'Controlled Bone Construct',render:{...base.render,model:modelId},bonding:{eligible:false},breeding:{eligible:false},riding:{eligible:false},taming:{eligible:false},lifecycle:{replenishes:false,persistence:'transient'}};
let rev='r1',clear=true,resident=true,ground=true,allow=true,restore=true,stale=false,calls=0;
const world={volume:()=>clear?'clear':'solid',grounded:()=>ground,residentAt:()=>resident,revision:()=>rev};
const auth={profile:(i,m)=>i===id&&m===modelId?profile:null,authorize:()=>{calls++;if(stale&&calls%2===0)rev='r2';return allow;},restore:row=>restore&&row.id===id};
const request={id,modelId,center:[-10033.5,-48,10446.5],revision:'r1'};
const make=()=>new MobEngine(world,179,{maxEntities:2,maxActive:1,encounterAuthority:auth});
eq(speciesRegistry.length,40);eq(getSpecies(modelId),undefined);eq(new MobEngine(world).admitEncounter(request),null);
let e=make();eq(e.spawn(modelId,request.center),null);eq(e.admitEncounter(request),id);eq(e.get(id).species.id,modelId);eq(e.get(id).position.join(','),request.center.join(','));eq(e.counts().total,1);eq(e.counts().awake,1);eq(e.admitEncounter(request),null);
eq(e.damage(id,3),true);eq(e.get(id).health,profile.combat.health-3);const saved=e.checkpoint();eq(saved.entities[0].encounter,true);
const reject=fn=>{let denied=false;try{fn();}catch{denied=true;}eq(denied,true);};
reject(()=>MobEngine.fromCheckpoint(world,saved));restore=false;reject(()=>MobEngine.fromCheckpoint(world,saved,{encounterAuthority:auth}));restore=true;
let recovered=MobEngine.fromCheckpoint(world,JSON.parse(JSON.stringify(saved)),{encounterAuthority:auth});eq(recovered.get(id).health,profile.combat.health-3);eq(recovered.counts().awake,1);eq(recovered.admitEncounter(request),null);eq(recovered.damage(id,999),true);eq(recovered.get(id).state,'downed');eq(recovered.transition(id,'removed'),false);eq(recovered.recover(id),false);
for(const key of ['clear','resident','ground','allow','stale']){clear=resident=ground=allow=true;stale=false;rev='r1';calls=0;if(key==='clear')clear=false;if(key==='resident')resident=false;if(key==='ground')ground=false;if(key==='allow')allow=false;if(key==='stale')stale=true;e=make();eq(e.admitEncounter(request),null);eq(e.counts().total,0);eq(e.checkpoint().next,0);}
clear=resident=ground=allow=true;stale=false;rev='r1';e=make();const original=e.spawn('cow',[0,0,0]);eq(typeof original,'string');eq(e.admitEncounter(request),null);eq(Object.hasOwn(e.checkpoint().entities[0],'encounter'),false);eq(MobEngine.fromCheckpoint(world,e.checkpoint()).get(original).species.id,'cow');
console.log('AU9 canonical engine admission assertions:',n);
