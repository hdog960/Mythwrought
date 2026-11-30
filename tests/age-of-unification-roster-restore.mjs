import {createCanonicalRosterOwner} from '../src/age-of-integration/canonical-roster-owner.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},world={volume:()=> 'clear',grounded:()=>true,residentAt:()=>true,revision:()=>1};
const engine=new MobEngine(world,1),g=engine.spawn('goblin',[1,1,1]),z=engine.spawn('zombie',[2,1,1]);
const snapshot=()=>serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});
const bytes=snapshot(),env=JSON.parse(bytes);
const owner=createCanonicalRosterOwner({scope,world,readLegacy:()=>bytes,verifyLegacy:()=>true,lease:()=>true,verifyAllWriters:()=>true});
eq(owner.validateRoster(bytes),true);
const restored=restoreRoster(bytes,world);eq(restored.engine.get(g).species.id,'goblin');eq(restored.engine.get(z).species.id,'zombie');eq(restored.engine.checkpoint().next,2);restored.engine.dispose();
const before=engine.get(g).health;eq(engine.damage(g,1),true);eq(engine.get(g).health,before-1);const nonlethal=snapshot();eq(owner.validateRoster(nonlethal),true);
eq(engine.damage(g,before),true);eq(engine.get(g),undefined);eq(engine.get(z).species.id,'zombie');eq(engine.checkpoint().next,2);eq(owner.validateRoster(snapshot()),true);
const newId=engine.spawn('goblin',[3,1,1]);eq(newId,'mob-1-3');eq(owner.validateRoster(snapshot()),true);engine.dispose();
function alter(fn){const data=JSON.parse(env.payload);fn(data);const payload=JSON.stringify(data);return JSON.stringify({...env,payload,checksum:saveFingerprint(payload)});}
for(const bad of [alter(x=>x.engine.entities.push(x.engine.entities[0])),alter(x=>x.engine.entities[0].health=9999),alter(x=>x.engine.next=1),alter(x=>x.engine.entities[0].origin=[NaN,1,1]),alter(x=>x.companions.slots=[{id:'missing'}]),alter(x=>x.creativeSpawnIds=['missing']),alter(x=>x.tamed=[['missing','player']]),alter(x=>x.engine.entities[0].species='unknown'),alter(x=>x.engine.entities[0].state='removed'),JSON.stringify({...env,checksum:'bad'})])eq(owner.validateRoster(bad),false);
console.log('AU2 actual roster restore assertions:',n);
