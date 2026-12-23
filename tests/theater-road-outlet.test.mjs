import test from 'node:test';
import assert from 'node:assert/strict';
import {chooseTheaterRoadOutlet} from '../tools/civilization/theater-road-outlet.mjs';
import {prepareVillageRoad} from '../src/civilization/village-road.mjs';
import {verifyPavedVillageConnections} from '../src/civilization/village-connection.mjs';
import {readSettlementPlotBearing} from '../src/civilization/site-discovery.mjs';
const site={classification:'village',biome:'temperate',center:[408,5,1945]},start=[408,10,1945],preferred=[408,1942],facing='north';
function fixture(){
 // Controlled flat stone collision reader only; no actual world or authority.
 const w={seed:1518278573,generationProfile:{generator:'mythwrought-world-ascension-v120'},edits:new Map(),
  naturalUnderworldCutAt:()=>false,environmentCaves:{get:()=>undefined},shatteredPeaksDiscoveryReserves:()=>false,
  shatteredPeaksTerraceTopY:()=>undefined,get:(_x,y,_z)=>y<=9?3:0};
 return w;
}
function options(blockedColumn=()=>false){
 const world=fixture(),reserved=blockedColumn,blocked=(x,_y,z)=>reserved(x,z),column=(x,z)=>readSettlementPlotBearing(world,x,z,site.biome),straight=[[408,10,1942],[408,10,1943],[408,10,1944],start];
 const checkRoute=route=>{
  if(route.some(([x,,z])=>reserved(x,z)))return {reason:'protected-endpoint'};
  const paving=prepareVillageRoad(world,{site,routes:[route],retainNaturalApproaches:true,reserved});
  if(!paving?.cells.length)return {reason:'stock-road-no-paving'};
  if(!paving.isCurrent())return {reason:'stale-or-expired-road-search'};
  if(!verifyPavedVillageConnections(world,[route]).ok)return {reason:'stock-road-unwalkable'};
  return {road:{route,cells:paving.cells}};
 };
 return {world,site,start,preferred,facing,column,reserved,blocked,isCurrent:()=>true,straight,checkRoute};
}
test('existing straight road is unchanged and never reads fallback candidates',()=>{
 const o=options(),expected=o.checkRoute(o.straight);
 assert(expected.road?.cells.length);const result=chooseTheaterRoadOutlet({...o,column:()=>assert.fail('fallback read')});
 assert.deepEqual(result,expected);
});
test('real stock movement and paving find a local detour around exact protected outlet cell',()=>{
 const o=options((x,z)=>x===408&&z===1943);
 const result=chooseTheaterRoadOutlet(o);
 assert.equal(result.initialReason,'protected-endpoint');assert(result.road?.cells.length);
 assert.deepEqual(result.road.route.at(-1),start);
 assert(!result.road.route.some(([x,,z])=>o.reserved(x,z)));
 assert(result.road.route.some(([x])=>x!==408));
 assert(verifyPavedVillageConnections(o.world,[result.road.route]).ok);
});
test('no stale retry, no hypothetical bearing, no route through reserved cells',()=>{
 const o=options(()=>true);
 assert.equal(chooseTheaterRoadOutlet(o).road,undefined);
 const stale=chooseTheaterRoadOutlet({...o,straight:null,straightReason:'protected-outlet',isCurrent:()=>false,column:()=>assert.fail('read after stale')});assert.equal(stale.road,undefined);
 const gap=chooseTheaterRoadOutlet({...options(),straight:null,straightReason:'planned-road-bearing-not-mounted',column:()=>null});assert.equal(gap.road,undefined);
 assert.equal(gap.initialReason,'planned-road-bearing-not-mounted');
});
