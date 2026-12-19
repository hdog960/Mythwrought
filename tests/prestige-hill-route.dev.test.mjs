import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK,worldKey} from '../src/voxel.mjs';
import {planPrestigeHillRoute} from '../src/civilization/prestige-hill-route.mjs';

function example({rise=1, ring=1, water=false, protectedCell=false, old=false, network=false, connectorSteep=false}={}){
 const seed=17666723,x=-1148,z=-339;
 const start=[x,8,z], outlet=[x+4,8+rise,z];
 const edits=new Map(protectedCell?[[worldKey(x+2,7,z),BLOCK.AIR]]:[]);
 const base={seed,generationProfile:{generator:'mythwrought-world-ascension-v120'},edits,
  naturalUnderworldCutAt:()=>false,shatteredPeaksTerraceTopY:()=>undefined,shatteredPeaksDiscoveryReserves:()=>false,environmentCaves:{get:()=>undefined}};
 const owned=new Map([
  [x+1,{at:[x+1,7,z],id:BLOCK.STONE,ring}],
  [x+2,{at:[x+2,7,z],id:BLOCK.STONE,ring}],
  [x+3,{at:[x+3,7+rise,z],id:BLOCK.STONE,ring}],
 ]);
 function raw(a,b,c){
  if(water&&a===x+2&&b===7&&c===z+1)return 76;
  if(network&&a===x+4&&b===7+rise&&c===z)return 71;
  const height=c===z&&(a>=x+4||a===x+3)?6+rise:6;
  return b<=height||(c===z&&(a===x||a===x+4||old&&a===x+2)&&b===(a===x+4?7+rise:7))?BLOCK.STONE:BLOCK.AIR;
 }
 const getPack2State=(a,b,c)=>raw(a,b,c)===76?{id:76,source:true}:raw(a,b,c)===71?{id:71,rotation:1}:null;
 const before={base,seed,get:raw,getPack2State};
 const world={base,seed,get(a,b,c){const o=owned.get(a);return o?.at[1]===b&&o.at[2]===c?o.id:raw(a,b,c);},getPack2State};
 const kind=network?'retained-road':'natural-outlet';
 return {world,before,start,outlet:{at:outlet,kind},site:{seed,classification:'village',biome:'enchanted-forest'},isCurrent:()=>true,
  reserved:(a,c)=>c!==z||a<x||a>x+4,readOwnedSupport:(a,c)=>c===z?owned.get(a):null,
  verifyEndpoint:(at,role)=>JSON.stringify(at)===JSON.stringify(role==='door'?start:outlet)&&(role==='door'||role===kind)};
}
test('composed hill road is genuinely walkable both ways and paves only proposed support',()=>{
 const i=example();
 const p=planPrestigeHillRoute(i);
 assert.equal(p.ok,true,JSON.stringify(p));
 assert.deepEqual(p.route[0],i.start);assert.deepEqual(p.route.at(-1),i.outlet.at);
 assert.ok(p.paving.length>0);assert.ok(p.paving.every(r=>i.before.get(...r.at)===BLOCK.AIR));
 assert.ok(p.supports.length>=p.paving.length);
 assert.equal(i.world.get(...p.paving[0].at),BLOCK.STONE);
});
test('closed when steep, stale, outer ring, existing solid, water halo, reservation or protected',()=>{
 for(const i of [example({rise:2}),example({ring:2}),example({water:true}),example({protectedCell:true}),
  example({old:true}),{...example(),isCurrent:()=>false},{...example(),verifyEndpoint:()=>false},
  {...example(),reserved:(x,z)=>x===-1146||z!==-339}])assert.equal(planPrestigeHillRoute(i).ok,false);
});
test('retained roadway endpoint is authentic, grounded, and never in the replacement list',()=>{
 const i=example({rise:0,network:true}),p=planPrestigeHillRoute(i);
 assert.equal(p.ok,true,JSON.stringify(p));
 assert.equal(i.before.get(i.outlet.at[0],i.outlet.at[1]-1,i.outlet.at[2]),71);
 assert.ok(!p.paving.some(r=>r.at[0]===i.outlet.at[0]&&r.at[2]===i.outlet.at[2]));
});

test('an actual retained street can use an already walkable hill approach without new paving',()=>{
 const i=example({rise:0,network:true,old:true});
 const p=planPrestigeHillRoute({...i,reuseWalkableApproach:true});
 assert.equal(p.ok,true,JSON.stringify(p));
 assert.equal(p.kind,'retained-approach');
 assert.deepEqual(p.paving,[]);
 assert.deepEqual(p.route.at(-1),i.outlet.at);
 assert.equal(planPrestigeHillRoute({...i,reuseWalkableApproach:true,verifyEndpoint:()=>false}).ok,false);
 const wet=example({rise:0,network:true,old:true,water:true});
 assert.equal(planPrestigeHillRoute({...wet,reuseWalkableApproach:true}).ok,false);
});
