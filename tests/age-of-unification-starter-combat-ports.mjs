import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';
import {known,resolvePreview,lootTables,mobIds} from '../src/age-of-artifice/lr/loot.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player';
let active=true,visible=true,revision=1,authorized=true,event;
const world={volume:()=> 'clear',grounded:()=>true,residentAt:()=>true,revision:()=>revision,lineOfSight:()=>visible};
const engine=new MobEngine(world,1),g=engine.spawn('goblin',[1,1,1]),z=engine.spawn('zombie',[2,1,1]),height=engine.get(g).species.body.height;
const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});engine.dispose();
const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
let raw=JSON.stringify({roster:null,inventory,protected:7});
const ports=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>event,verifyAttack:()=>authorized,verifyNatural:()=>true,readInventory:s=>JSON.parse(s).inventory,replaceInventory:(s,a,i)=>JSON.stringify({...JSON.parse(s),inventory:i})});
const owner=ports.makeRosterOwner({scope,lease:()=>active,verifyAllWriters:()=>true}),routes=ports.makeRosterRoutes(owner);
eq(routes.length,2);eq(owner.validateRoster(legacy),true);
const adopted=owner.migrationPlan({actorId,source:'mob:adopt-legacy-roster'},raw);eq(adopted.claim,'mob:legacy-roster-adopted');raw=adopted.state;eq(owner.readRoster(raw),legacy);
let i=0;const read=()=>{const x=restoreRoster(owner.readRoster(raw),world);try{return {g:x.engine.get(g),z:x.engine.get(z),next:x.engine.checkpoint().next};}finally{x.engine.dispose();}};
function request(source){const attemptId='a'+(++i);const q={actorId,source,attemptId,sourceRevision:'r'+i};event={...scope,actorId,attemptId,sourceRevision:q.sourceRevision,mode:'survival',playerAlive:true,rosterChecksum:JSON.parse(owner.readRoster(raw)).checksum,hitId:'hit'+i,eye:[0,1+height*.58,1],forward:[1,0,0],worldRevision:revision};return q;}
const non=routes[0].plan,lethal=routes[1].plan;
const first=read();eq(first.g.species.id,'goblin');eq(first.z.species.id,'zombie');
while(read().g.health>8){const q=request(routes[0].source),old=read().g.health,prior=raw;visible=false;eq(non(q,raw),null);visible=true;const step=non(q,raw);eq(!!step,true);eq(step.claim,'mob:hit:hit'+i);raw=step.state;eq(read().g.health,old-8);eq(JSON.parse(raw).inventory,inventory);eq(JSON.parse(raw).protected,7);eq(non(q,raw),null);eq(owner.readRoster(prior)!==owner.readRoster(raw),true);}
const q=request(routes[1].source),before=raw;authorized=false;eq(lethal(q,raw),null);authorized=true;eq(non({...q,source:routes[0].source},raw),null);
const step=lethal(q,raw);eq(!!step,true);eq(step.claim,'loot:'+g);const outcome=JSON.parse(step.outcome);eq(outcome.actorId,actorId);eq(outcome.healthAfter,0);raw=step.state;eq(read().g,undefined);eq(read().z.health,first.z.health);eq(read().next,2);eq(JSON.parse(raw).inventory.revision,1);eq(JSON.parse(raw).protected,7);
const expected=resolvePreview(lootTables.find(x=>x.sourceRef==='goblin'),{authority:'isolated-preview',sourceRef:'goblin',claimId:'loot:'+g,seed:'seed-1'},known,mobIds);eq(outcome.awards,expected.awards);for(const k of known)eq(JSON.parse(raw).inventory.stock[k],expected.awards.find(a=>a.itemId===k)?.quantity??0);
eq(lethal(q,raw),null);eq(owner.migrationPlan({actorId,source:'mob:adopt-legacy-roster'},raw),null);
const beforeEnvelope=JSON.stringify({state:before,receipts:[]}),afterEnvelope=JSON.stringify({state:raw,receipts:[]});eq(owner.guard(beforeEnvelope,afterEnvelope,q),true);eq(owner.guard(afterEnvelope,beforeEnvelope,q),false);
active=false;eq(owner.isCurrent(),false);eq(lethal(q,raw),null);let denied=false;try{ports.makeRosterRoutes(owner);}catch{denied=true;}eq(denied,true);
console.log('AU6 composed real roster attack assertions:',n);
