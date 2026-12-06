// Actual GI2 terminal recovery, existing MobEngine recovery helper; lease is controlled.
// The native harness uses an actual empty engine checkpoint (no synthetic encounter grants).
import {MobEngine} from '../src/mobs/engine.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createDungeonDefeatSettlement} from '../src/age-of-integration/dungeon-defeat-settlement.mjs';
import {restoreDungeonEngine} from '../src/age-of-integration/dungeon-engine-recovery.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error(JSON.stringify({n,a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'};
const world={revision:()=>1,volume:()=>'clear',grounded:()=>true};
const progression={rows:[],operationId:()=>null,reflect:()=>null,restore:s=>s};
const settlement=createDungeonDefeatSettlement({scope,progression,resolveDefeat:()=>null});
const host={scope,readContext:()=>({...scope,actorId:'player',mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify({dungeon:{defeatedBosses:[],discovered:[]}}),validateState:s=>!!JSON.parse(s).dungeon,plan:settlement.plan};
let raw;const run=(kind,request)=>{const r=gameplayTransition(raw,{kind,request},host);if(Object.hasOwn(r,'next'))raw=r.next;return r.result;};
eq(run('initialize').ok,true);
const base=new MobEngine(world,179);const checkpoint=base.checkpoint();base.dispose();
let lease=true,checks=0;
const args={world,checkpoint,settlement,transactions:{snapshot:async()=>run('snapshot')},host,actorId:'player',makeAuthority:()=>({profile:()=>null,authorize:()=>false,restore:()=>false,lifecycle:()=>false}),lease:s=>{checks++;return lease&&s.raw===raw&&s.revision===0;}};
const restored=await restoreDungeonEngine(args);eq(restored.revision,0);eq(restored.isCurrent(),true);eq(restored.removed.length,0);eq(checks>=3,true);
lease=false;eq(restored.isCurrent(),false);lease=true;eq(restored.isCurrent(),false);restored.engine.dispose();
const next=await restoreDungeonEngine(args);next.revoke();eq(next.isCurrent(),false);next.engine.dispose();
let denied=false;lease=false;try{await restoreDungeonEngine(args);}catch{denied=true;}eq(denied,true);
lease=true;let reads=0;denied=false;try{await restoreDungeonEngine({...args,transactions:{snapshot:async()=>{reads++;if(reads===2)lease=false;return run('snapshot');}}});}catch{denied=true;}eq(denied,true);eq(reads,2);
console.log('AU9 exact snapshot terminal lease:',n);
