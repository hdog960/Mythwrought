import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildAdventureOverview} from '../src/age-of-discovery/adventure-overview.mjs';
function tests(assert){
 const scope={worldId:"w",profileId:"p",generation:"g",actorId:"a"};
 const state={scope,runs:[],claims:[{sourceType:"v6-surface-biome",semanticId:"biome:plains"},{sourceType:"legacy-natural-cave",semanticId:"fixture:cave"},{sourceType:"survival-consumption",semanticId:"fixture:meal"}]};
 const wallet={scope,currencyRef:"fixture:currency",revision:"r1",label:"fixture units",units:50};
 const host={verifyRuns:()=>true,verifyState:()=>true,verifyDiscovery:()=>true,verifyCompletion:()=>true,readWallet:()=>wallet,verifyWallet:()=>true};
 const read=(s=state,h=host)=>buildAdventureOverview({scope,state:s,host:h});
 const v=read();assert(v.ok&&v.counts.biomes===1&&v.counts.caves===1&&v.counts.landmarks===0,"only discovery sources");
 assert(v.wallet.units===50,"owner wallet");assert(v.achievements.length===0,"no invented achievement");
 assert(!read({...state,claims:[...state.claims,state.claims[0]]}).ok,"duplicate claim");
 assert(!read(state,{...host,verifyDiscovery:()=>false}).ok,"unverified discovery");
 assert(!read(state,{...host,verifyWallet:()=>false}).ok,"unverified wallet");
 assert(read(state,{...host,readWallet:()=>null}).wallet===null,"absent wallet");
 assert(!read(state,{...host,readWallet:()=>({...wallet,units:-1})}).ok,"invalid balance");
 assert(!read({...state,scope:{...scope,generation:"other"}}).ok,"foreign scope");
 assert(!read(state,{...host,verifyRuns:()=>false}).ok,"incomplete runs");
}
test('verified overview projection',()=>tests((ok,msg)=>assert.ok(ok,msg)));
