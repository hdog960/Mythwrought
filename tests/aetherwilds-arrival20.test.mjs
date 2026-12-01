import assert from 'node:assert/strict';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
import {planAerial17,aerialOverlay17} from '../src/aetherwilds/aerial-placement-seventeen.mjs';
import {islandArrival20} from '../src/aetherwilds/aerial-arrival-twenty.mjs';
let checks=0,arrivalPositions=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
const arrivals=[];
for(const [seed,i,j] of [[1700,-5,-8],[1700,2,-8],[1700,-7,-7],[1700,-5,-5],[1700,6,-3],[1701,7,6]]){const world=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),p=planAerial17(world,i,j,{experimental:true}),a=islandArrival20(world,p,{experimental:true});ok(a);eq(a.requiresHostTransfer,true);eq(a.positions.length,9);eq(islandArrival20(world,p),null);
const overlay=aerialOverlay17(world,p,{experimental:true});for(const v of a.positions){ok(overlay.cell(v.x,v.y-1,v.z)!=='aw:air');for(let dy=0;dy<3;dy++)eq(overlay.cell(v.x,v.y+dy,v.z),'aw:air');}
arrivals.push({biome:p.biome,center:a.center});arrivalPositions+=a.positions.length;}
console.log(JSON.stringify({checks,arrivalPositions,arrivals}));
