import test from 'node:test';
import assert from 'node:assert/strict';
import {MobEngine} from '../src/mobs/engine.mjs';
import {PopulationManager} from '../src/mobs/ecology.mjs';
import {speciesRegistry} from '../src/mobs/species.mjs';
import {sense} from '../src/mobs/behavior.mjs';
import {createHuntSession} from '../src/age-of-the-hunt/hunt-session.mjs';
import {createTrackingSession} from '../src/age-of-the-hunt/tracking-session.mjs';
import {createStealthSession} from '../src/age-of-the-hunt/stealth-session.mjs';
import {inspectWildlifeSite} from '../src/age-of-the-hunt/wildlife-site.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {BLOCK} from '../src/voxel.mjs';
function siteTests(assert,inspect){
 const s={worldId:"w",profileId:"p",generationId:"g",playerId:"player",version:1,tick:1},site=[1,0,1];
 const q={revision:()=>7,volume:()=>"clear",grounded:()=>true,residentAt:()=>true,medium:()=>"air",environment:()=>({biome:"meadow",hazard:false}),lineOfSight:()=>true};
 const run=(qp={},ap={},ip={},extra={})=>inspect({query:{...q,...qp},scope:s,site,kind:"trap",attemptId:"a",itemId:"owner-item",now:1,readPlacement:()=>({...s,revision:7,writable:true,unprotected:true,active:true,creative:false,alive:true,occupancyClear:true,site,playerFeet:[0,0,1],playerEye:[0,1.6,1],...ap}),readItem:()=>({...s,itemId:"owner-item",approved:true,available:true,kind:"trap",inventoryRevision:"r1",...ip}),...extra});
 const yes=run();assert.equal(yes.ok,true);assert.equal(yes.proposal.committed,false);assert.equal(yes.proposal.reviewOnly,true);assert.equal(yes.proposal.footprint[0],.55);assert.equal(yes.proposal.footprint[4],.2);assert.equal(Object.isFrozen(yes.proposal.footprint),true);
 const bait=run({}, {},{kind:"bait"},{kind:"bait"});assert.equal(bait.ok,true);assert.equal(bait.proposal.footprint[4],.15);
 for(const p of [{writable:false},{unprotected:false},{active:false},{creative:true},{alive:false},{occupancyClear:false},{site:[2,0,1]},{playerFeet:[8,0,1]},{revision:8},{tick:2},{generationId:"other"}])assert.equal(run({},p).ok,false);
 for(const p of [{approved:false},{available:false},{kind:"bait"},{itemId:"other"},{inventoryRevision:""},{worldId:"other"}])assert.equal(run({}, {},p).ok,false);
 for(const p of [{volume:()=>"unknown"},{volume:()=>"solid"},{grounded:()=>false},{residentAt:()=>false},{medium:()=>"water"},{environment:()=>({hazard:true,biome:"meadow"})},{environment:()=>({hazard:false,biome:null})},{lineOfSight:()=>false},{revision:()=>NaN},{volume:()=>{throw Error("lost host")}}])assert.equal(run(p).ok,false);
 let rev=6;assert.equal(run({revision:()=>++rev}).ok,false);assert.equal(run({}, {}, {},{site:[1,257,1]}).ok,false);
}
function originalTests(assert,{MobEngine,PopulationManager,speciesRegistry,sense,createHuntSession,createTrackingSession,createStealthSession}){
 const sc={worldId:"fixture",profileId:"fixture",generationId:"fixture",playerId:"player",version:1};
 let resident=true,visible=true;
 const q={revision:()=>7,volume:p=>!resident?"unknown":p[1]<0?"solid":"clear",grounded:p=>resident&&p[1]>=0&&p[1]<.035,residentAt:()=>resident,medium:()=>"air",environment:()=>({biome:"meadow",hazard:false,light:.7}),lineOfSight:()=>visible&&resident};
 const species=speciesRegistry.find(s=>s.classification==="passive"&&s.habitat.biomes.includes("meadow")&&s.movement.capabilities.includes("walk"));
 assert.equal(!!species,true);
 const e=new MobEngine(q,179),pop=new PopulationManager(e,q,{seed:179,species:[species.id],spawnOnFirstVisit:true});
 let natural=null;for(let i=0;i<30&&!natural;i++)natural=pop.advance(.5,[0,0,0],[{cx:0,cz:0,section:0,feet:0}]).spawned;
 assert.equal(typeof natural,"string");const first=e.get(natural);assert.equal(first.species.id,species.id);assert.equal(first.homeChunk,"0,0,0");
 const manual=e.spawn(species.id,[2,0,2],{homeChunk:"0,0,0"});assert.equal(typeof manual,"string");assert.equal(e.get(manual).homeChunk,first.homeChunk);assert.equal("provenance" in e.get(manual),false);
 const restored=MobEngine.fromCheckpoint(q,e.checkpoint());assert.equal(restored.get(natural).id,natural);assert.equal("provenance" in restored.get(natural),false);
 const hunt=createHuntSession({scope:sc,readObservation:()=>({...sc,observationId:"o",lifetimeId:natural,speciesId:species.id,provenance:"unknown",tick:1,resident:true,reachable:true,playerAlive:true,state:"active",position:first.position}),readOutcome:()=>null});
 assert.equal(hunt.begin({attemptId:"h",observationId:"o",tick:1}).ok,false);
 e.drainEvents();assert.equal(e.damage(manual,1000,{recoverable:true}),true);assert.equal(e.get(manual).state,"downed");const ev=e.drainEvents();assert.equal(ev.some(x=>x.type==="hurt"&&x.health===0&&x.id===manual),true);assert.equal(ev.some(x=>x.playerId==="player"),false);assert.equal(e.transition(manual,"removed"),true);assert.equal(e.get(manual),undefined);
 const id=e.spawn(species.id,[0,0,0]);const start=e.get(id).position;for(let i=0;i<15;i++)e.advance(1/30,m=>m.id===id?[1,0]:[0,0]);const end=e.get(id).position;assert.equal(end[0]>start[0]+.25,true);assert.equal(e.get(id).grounded,true);
 const tr=createTrackingSession({scope:sc,readMovement:()=>({...sc,movementId:"m",lifetimeId:id,speciesId:species.id,provenance:"unknown",resident:true,continuous:true,grounded:true,revision:7,startTick:0,endTick:15,start,end}),readTerrain:()=>null,readPlayer:()=>null,readLifetime:()=>null});assert.equal(tr.record({movementId:"m",now:15}).ok,false);
 const mob=e.get(id),target={id:"player",position:[end[0]+1,0,0],height:1.72,alive:true};assert.equal(sense(q,mob,{target}).visible,true);visible=false;assert.equal(sense(q,mob,{target}).visible,false);const sound=sense(q,mob,{target,disturbances:[{position:target.position,loudness:1,actorId:"other"}]});assert.equal(sound.heard!==null,true);assert.equal("heardPlayer" in sound,false);
 const st=createStealthSession({scope:sc,readSensing:()=>({...sc,observationId:"s",tick:1,sequence:1,revision:7,lifetimeId:id,speciesId:species.id,provenance:"unknown",resident:true,continuous:true,playerAlive:true,playerActive:true,creative:false,withinChallengeRange:true,state:"active",playerPosition:target.position,visible:true,heardPlayer:false,coverVerified:false,noiseReducedVerified:false})});assert.equal(st.begin({attemptId:"a",observationId:"s",tick:1}).ok,false);
 resident=false;e.advance(1/30);assert.equal(e.get(id).state,"dormant");
}
test('WH0–WH3 original ecology, movement, damage and sense do not fabricate receipts',()=>originalTests(assert,{MobEngine,PopulationManager,speciesRegistry,sense,createHuntSession,createTrackingSession,createStealthSession}));
test('WH4/WH5 bounded site and item admission',()=>siteTests(assert,inspectWildlifeSite));
test('WH4/WH5 original world-query flat voxel geometry and protected denial',()=>{
 const sc={version:1,worldId:'fixture',profileId:'fixture',generationId:'fixture',playerId:'player',tick:1};let blocked=false;
 const world={get(x,y,z){return y<0||blocked&&x===1&&y===0&&z===1?BLOCK.STONE:BLOCK.AIR}};
 const query=createWorldQuery(world,{resident:()=>true,revision:()=>7,observe:()=>({biome:'meadow',hazard:false,light:.7})});
 const site=[1.5,0,1.5];
 const run=unprotected=>inspectWildlifeSite({query,scope:sc,site,kind:'trap',itemId:'fixture-item',attemptId:'a',now:1,readPlacement:()=>({...sc,site,revision:7,writable:true,unprotected,active:true,creative:false,alive:true,occupancyClear:true,playerFeet:[0.5,0,1.5],playerEye:[.5,1.6,1.5]}),readItem:()=>({...sc,itemId:'fixture-item',approved:true,available:true,kind:'trap',inventoryRevision:'r1'})});
 assert.equal(run(true).ok,true);assert.equal(run(false).ok,false);blocked=true;assert.equal(run(true).ok,false);
});
