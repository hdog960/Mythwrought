// Exact roster successor bytes, existing terminal recovery. Actual native imports; controlled owner.
import {MobEngine} from '../src/mobs/engine.mjs';
import {BehaviorController} from '../src/mobs/behavior.mjs';
import {MobCombat} from '../src/mobs/combat.mjs';
import {CompanionManager} from '../src/mobs/companion.mjs';
import {AnimalInteractions} from '../src/mobs/animal-interactions.mjs';
import {serializeRoster,restoreCanonicalDungeonRoster} from '../src/mobs/roster-persistence.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createDungeonDefeatSettlement} from '../src/age-of-integration/dungeon-defeat-settlement.mjs';
import {saveFingerprint} from '../src/persistence.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'};
const progression={rows:[],operationId:()=>null,reflect:()=>null,restore:s=>s};
const settlement=createDungeonDefeatSettlement({scope,progression,resolveDefeat:()=>null});
const host={scope,readContext:()=>({...scope,actorId:'player',mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({dungeon:{defeatedBosses:[],discovered:[]}}),validateState:s=>!!JSON.parse(s).dungeon,plan:settlement.plan};
let raw;const run=(kind,request)=>{const r=gameplayTransition(raw,{kind,request},host);if(Object.hasOwn(r,'next'))raw=r.next;return r.result;};eq(run('initialize').ok,true);
const world={revision:()=>1,volume:()=> 'clear',grounded:()=>true,residentAt:()=>true};
const engine=new MobEngine(world,179),behavior=new BehaviorController(engine,world),combat=new MobCombat(engine,world,behavior),companions=new CompanionManager(engine,world,combat),animals=new AnimalInteractions(engine,world);
const bytes=serializeRoster({engine,companions,animals});engine.dispose();
// Original checksum-valid historical JSON with noncanonical whitespace.
const old=JSON.parse(bytes);old.payload=JSON.stringify(JSON.parse(old.payload),null,1);old.checksum=saveFingerprint(old.payload);const historical=JSON.stringify(old);
let primary=historical,backup=null,writes=0,leased=true,mode='ok';
const args={text:historical,world,readPrimary:()=>primary,lease:s=>leased&&s.revision===0&&s.raw===raw,settlement,transactions:{snapshot:async()=>run('snapshot')},host,actorId:'player',makeAuthority:()=>({profile:()=>null,authorize:()=>false,restore:()=>false,lifecycle:()=>false}),commitSuccessor:p=>{eq(Object.isFrozen(p),true);eq(p.expected,primary);eq(p.revision,0);writes++;if(mode==='deny')return false;if(mode==='lost')return true;backup=primary;primary=p.next;return true;}};
const m=await restoreCanonicalDungeonRoster(args);eq(m.isCurrent(),true);eq(m.saveSuccessor(),true);eq(primary,bytes);eq(backup,historical);eq(writes,1);eq(m.isCurrent(),true);eq(m.saveSuccessor(),true);eq(writes,1);m.engine.dispose();
primary=historical;mode='deny';const d=await restoreCanonicalDungeonRoster(args);eq(d.saveSuccessor(),false);eq(primary,historical);eq(d.isCurrent(),false);d.engine.dispose();
primary=historical;mode='lost';const l=await restoreCanonicalDungeonRoster(args);eq(l.saveSuccessor(),false);eq(l.isCurrent(),false);eq(primary,historical);l.engine.dispose();
primary=historical;mode='ok';const stale=await restoreCanonicalDungeonRoster(args);primary='foreign';eq(stale.saveSuccessor(),false);eq(stale.isCurrent(),false);eq(primary,'foreign');stale.engine.dispose();
primary=historical;const readonly=await restoreCanonicalDungeonRoster({...args,commitSuccessor:null});eq(readonly.saveSuccessor(),false);eq(readonly.isCurrent(),true);readonly.engine.dispose();
console.log('AU9 authorized roster successor:',n);
