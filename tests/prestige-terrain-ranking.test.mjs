import assert from 'node:assert/strict';
import {test} from 'node:test';
import {settlementBiomeAt} from '../src/civilization/site-discovery.mjs';
import {sparseFrontageContacts} from '../tools/civilization/plan-initial-prestige-frontage.mjs';
import {nominateFreshLot,bufferedBiome} from '../tools/civilization/fresh-prestige-lots.mjs';
import {rankOrdinaryHillParcels} from '../tools/civilization/rank-ordinary-hill-parcels.mjs';
import {theaterFootprintMask} from '../tools/civilization/paired-theater-frontage.mjs';

const seed=1417612859,x=-4292,z=-2677,empty={trees:[]};
const site={center:[x,9,z],id:'civ:surface-v1:'+seed+':-6:-4',biome:settlementBiomeAt(x,z,seed),waterSamples:0};
const world={seed,base:{liveDistrictAt:()=>empty,surfaceLandmarkReserved:()=>false,wildsLandmarkCellsInChunk:()=>[]}};
const flat={seed,edits:new Map(),environmentCaves:{get:()=>undefined},naturalUnderworldCutAt:()=>false,
  get:(_a,y,_b)=>y<=8?1:0};
const shop={canonicalId:'r3:shop:'+site.biome+':medium:1',surfaceKinds:[site.biome],
  dimensions:[24,9,21],setbacks:1,orientations:[0,1,2,3],entrances:[{at:[4,1,0],facing:'north',road:true}]};
const terrain={size:24,stride:25,startX:x,startZ:z,top:new Int16Array(24**2).fill(8),missing:new Uint32Array(25**2)};
const hill={...shop,dimensions:[6,9,6],orientations:[2,0,1,3]};

test('sparse frontage preserves source order and repeated contacts at negative and positive coordinates',()=>{
  const contacts=Array.from({length:480},(_,i)=>[(i*7)%31,(i*5)%21]);
  contacts.push(...contacts.slice(0,3));
  for(const pitch of [3,6,19,257]){
    const at=sparseFrontageContacts(contacts,pitch);
    for(const a of [0,-4792,24,393,-1])for(let b=-39;b<=39;b++){
      assert.deepEqual(at(a,b),contacts.filter(([u,v])=>(a+u)%pitch===0&&(b+v)%pitch===0));
    }
  }
  assert.throws(()=>sparseFrontageContacts(contacts,0));
});

test('immutable frontage mask agrees with full rotated footprint and setback blocked-column checks',()=>{
  const blocked=(a,b)=>((a-x+4)**2+(b-z-3)**2)%113===0;
  for(const turn of [0,1,2,3])for(const s of [0,1,3]){
    const [w,d]=turn%2?[5,8]:[8,5],radius=8;
    const mask=theaterFootprintMask({dimensions:[8,9,5],setbacks:s,orientations:[turn]},site.center,radius,blocked);
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
      const l=x+i-Math.floor(w/2),t=z+j-Math.floor(d/2);
      let refused=false;
      for(let a=l-s;a<l+w+s;a++)for(let b=t-s;b<t+d+s;b++)if(blocked(a,b))refused=true;
      assert.equal(mask.refuses(l,t,turn),refused);
    }
  }
});

test('equal scores respect source turn order, including the last available pose after many refusals',()=>{
  const first=rankOrdinaryHillParcels(world,site,hill,terrain,{limit:1});
  // The first in-bounds south-facing approach with nine unobstructed steps.
  assert.deepEqual(first.poses,[{center:[x+5,9,z+5],turns:2,road:1,work:0}]);
  const visited=new Set();
  const fallback=rankOrdinaryHillParcels(world,site,hill,terrain,{limit:1,screenPose:p=>{
    const id=[p.turns,...p.origin].join(',');
    assert(!visited.has(id)); visited.add(id);
    return visited.size<first.candidates;
  }});
  assert.equal(visited.size,first.candidates);
  assert.equal(fallback.refusals.sourceRoute,first.candidates-1);
  assert.equal(fallback.poses.length,1);
});

test('narrow parcels replay each closer spacing without ever retesting a refused source',()=>{
  const visited=new Set();
  const ranked=rankOrdinaryHillParcels(world,site,hill,terrain,{limit:2000,screenPose:p=>{
    const id=[p.turns,...p.origin].join(',');
    assert(!visited.has(id)); visited.add(id);
    return p.origin[0]%2===0;
  }});
  assert.equal(visited.size,ranked.candidates);
  assert.equal(ranked.poses.length+ranked.refusals.sourceRoute,ranked.candidates);
  assert(ranked.poses.length>100);
  assert(ranked.poses.every(p=>p.center[0]%2===0));
});

test('last exact pose cannot be emitted after source revision changed during route screening',()=>{
  let current=true;
  assert.equal(rankOrdinaryHillParcels(world,site,hill,terrain,{limit:1,current:()=>current,
    screenPose:()=>{current=false;return false;}}),null);
});

test('overlapping fresh windows rescreen live owners and preserve exact biome boundaries',()=>{
  let calls=0;
  const owners={seed,occupied:()=>false,review:()=>({clear:++calls===300})};
  assert.deepEqual(nominateFreshLot(flat,site,shop,owners,{reach:64,step:5,hill:true}),
    {center:[-4282,-2690],turns:3,score:0.01,low:8,high:8,missing:0,samples:2073,eligibleWindows:2036});
  assert.equal(calls,300);
  assert.equal(nominateFreshLot(flat,site,shop,{...owners,occupied:()=>true},{reach:64,step:5,hill:true}),null);
  assert(!bufferedBiome(27194,'snow',1009,21225,18,19));
  assert(bufferedBiome(27194,'snow',-11258,-17169,18,19));
});

test('owner review that crosses the scouting deadline cannot launch an expired lot',t=>{
  let now=0,checked=0;
  t.mock.method(performance,'now',()=>now);
  const owners={seed,occupied:()=>false,review:()=>{checked++;now=15;return {clear:true};}};
  assert.equal(nominateFreshLot(flat,site,shop,owners,{reach:32,step:5,hill:true,deadline:15}),null);
  assert.equal(checked,1);
});
