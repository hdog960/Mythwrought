import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildAdventureOverview} from '../src/age-of-discovery/adventure-overview.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const state={scope,runs:[],claims:[{sourceType:"veilreach-island",semanticId:"veilreach:179:0/0:0"},{sourceType:"dungeon-room",semanticId:"fixture:room"},{sourceType:"original-creature",semanticId:"species:cow"},{sourceType:"original-creature",semanticId:"species:sheep"},{sourceType:"dungeon-boss",semanticId:"fixture:boss"}]};
 const host={verifyRuns:()=>true,verifyState:()=>true,verifyDiscovery:()=>true,verifyCompletion:()=>true,readWallet:()=>null,verifyWallet:()=>true};
 const read=(st=state,h=host)=>buildAdventureOverview({scope,state:st,host:h});
 const v=read();assert(v.ok&&v.counts.islands===1&&v.counts.dungeonRooms===1&&v.counts.creatures===2,"new discovery counts");
 assert(v.counts.landmarks===0&&v.counts.caves===0,"no duplicate classification");assert(v.achievements.length===0,"no invented completion");
 assert(!read(state,{...host,verifyDiscovery:c=>c.sourceType!=="original-creature"}).ok,"unverified species");
 assert(!read({...state,claims:[...state.claims,state.claims[0]]}).ok,"duplicate island");
 const mutable=JSON.parse(JSON.stringify(state));assert(!read(mutable,{...host,verifyDiscovery:()=>{mutable.claims[0].semanticId="changed";return true}}).ok,"mutation denied");
 const old=read({...state,claims:[]});assert(old.ok&&old.counts.islands===0&&old.counts.creatures===0,"old saves zero");
}
test('expanded discovery projection',()=>tests((ok,msg)=>assert.ok(ok,msg)));
