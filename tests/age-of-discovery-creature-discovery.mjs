import {MobEngine} from '../src/mobs/engine.mjs';
import {startQuest} from '../src/age-of-discovery/quest-engine.mjs';
import {routeAdventureReceipt} from '../src/age-of-discovery/quest-routing.mjs';
import {creatureDiscoveryCatalog,observeOriginalCreature} from '../src/age-of-discovery/creature-discovery.mjs';
export function tests(assert){
 const engine=new MobEngine({volume:()=>"clear",grounded:()=>true,residentAt:()=>true},179);
 const cow=engine.spawn("cow",[0,5,0]),sheep=engine.spawn("sheep",[3,5,0]);assert(!!cow&&!!sheep,"actual original engine actors");
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"player"};
 const read=id=>({scope,mode:"survival",active:true,resident:true,visible:true,natural:true,encounter:false,sourceRevision:"r1",creature:engine.get(id)});
 const host={read,verifyNaturalActor:()=>true};
 const p=observeOriginalCreature(host,cow);assert(p.ok&&p.observation.semanticId==="species:cow","canonical species observation");
 assert(observeOriginalCreature(host,sheep).observation.semanticId==="species:sheep","distinct species");
 assert(!observeOriginalCreature({...host,read:id=>({...read(id),natural:false})},cow).ok,"non-natural denied");
 assert(!observeOriginalCreature({...host,read:id=>({...read(id),visible:false})},cow).ok,"unseen denied");
 assert(!observeOriginalCreature({...host,read:id=>({...read(id),encounter:true})},cow).ok,"encounter denied");
 assert(!observeOriginalCreature({...host,read:id=>({...read(id),creature:{...engine.get(id),species:{...engine.get(id).species}}})},cow).ok,"fake species");
 assert(!observeOriginalCreature({...host,verifyNaturalActor:()=>false},cow).ok,"owner denied");
 let i=0;assert(!observeOriginalCreature({...host,read:id=>({...read(id),sourceRevision:++i===1?"r1":"r2"})},cow).ok,"stale read");
 const d=creatureDiscoveryCatalog()[0],run=startQuest(d,scope,1,{completed:[],acceptedAfterRevision:0},()=>true);
 const route=r=>routeAdventureReceipt(scope,r,[{definition:d,run}],{verifyReceipt:()=>true,readSemanticClaim:()=>({known:false,revision:0}),verifyClaimState:()=>true,verifyRun:()=>true});
 assert(!route(p.observation).ok,"not receipt");assert(route({...p.observation,id:"gi2:1",revision:1,committed:true,reviewOnly:false}).ok,"controlled committed route");
 engine.transition(cow,"dormant");assert(!observeOriginalCreature(host,cow).ok,"dormant denied");
}
