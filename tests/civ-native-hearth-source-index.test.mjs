import test from 'node:test';
import assert from 'node:assert/strict';
import {validInnRestoredJambReceiving} from '../tools/civilization/original-service-workday.mjs';
const old={role:'door',asset:'pack2:020',at:[1,1,1],orientation:'east'};
const wall={role:'wall',asset:'pack5:080',at:[0,1,1],orientation:'north',occupancy:{kind:'unresolved'}};
const restored={...wall,at:old.at};
const blueprint={id:'test-inn',category:'inn',placements:[wall,old],portals:[]};
const successor={staticPlacements:[wall,restored],restoredJambs:[restored],doors:[{sourceStowedAt:old.at,asset:'pack2:020'}]};
const patch={variant:'hearth-running-bond'};
test('stock restored fired-brick jamb gets only its proven material variant',()=>{
 assert.equal(validInnRestoredJambReceiving(blueprint,1,patch,successor),true);
});
test('missing source, shifted jamb, unproven door or altered variant are refused',()=>{
 for(const [b,i,p,s] of [[blueprint,0,patch,successor],[blueprint,1,{variant:'other'},successor],[blueprint,1,{...patch,at:[2,2,2]},successor],[blueprint,1,patch,{...successor,doors:[]}],[blueprint,1,patch,{...successor,restoredJambs:[]}],[blueprint,1,patch,{...successor,staticPlacements:[wall,{...restored,at:[2,1,1]}]}]])assert.equal(validInnRestoredJambReceiving(b,i,p,s),false);
});
