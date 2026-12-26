import assert from 'node:assert/strict';
import test from 'node:test';
import {chunkCoord} from '../src/voxel.mjs';
import {settlementBiomeAt} from '../src/civilization/site-discovery.mjs';
import {rankOrdinaryHillParcels} from '../tools/civilization/rank-ordinary-hill-parcels.mjs';

const seed=1417612859, x=-4292, z=-2677;
const site={biome:settlementBiomeAt(x,z,seed)};
const square={dimensions:[8,13,8],setbacks:1,orientations:[0],
  entrances:[{at:[4,1,0],facing:'north',road:true}]};

// Immutable synthetic bearing survey, using real biome and negative chunk coordinates.
function rank({ownerSnapshot,queueRevision,contract=square,missingAt=()=>false,topAt=()=>8,wet=false,
  wilds=[],district={trees:[]},screenPose,reserved=(u,v)=>u< -6||u>5||v>5||v< -13&&u!==0,current}={}) {
  const size=41,stride=size+1,startX=x-20,startZ=z-20;
  const top=new Int16Array(size*size), missing=new Uint32Array(stride*stride);
  for(let v=0;v<size;v++)for(let u=0;u<size;u++){
    const i=(v+1)*stride+u+1;
    missing[i]=missing[i-1]+missing[i-stride]-missing[i-stride-1]+Number(missingAt(u-20,v-20));
    top[v*size+u]=topAt(u-20,v-20);
  }
  const world={seed,base:{liveDistrictAt:()=>district,surfaceLandmarkReserved:()=>false,
    wildsLandmarkCellsInChunk:(cx,cz)=>wilds.filter(([a,,b])=>cx===chunkCoord(a)&&cz===chunkCoord(b))},
    get:(_a,y,_b)=>y===8&&wet?76:0};
  const terrain={size,stride,startX,startZ,top,missing};
  return rankOrdinaryHillParcels(world,site,contract,terrain,{ownerSnapshot,queueRevision,isReserved:(a,b)=>reserved(a-x,b-z),current,screenPose});
}

test('a narrow parcel accepts only the rotated footprint and its turned road',()=>{
  const contract={...square,dimensions:[8,13,18],orientations:[0,1]};
  const reserved=(u,v)=>u< -11||u>16||v< -6||v>5;
  const {poses}=rank({contract,reserved});
  assert(poses.length>0);
  assert(poses.every(p=>p.turns===1));
  assert.equal(new Set(poses.map(p=>p.center.join(','))).size,poses.length);
  assert.deepEqual(rank({contract:{...contract,orientations:[0]},reserved}).poses,[]);
  assert.deepEqual(rank({contract,reserved:(u,v)=>reserved(u,v)||u===12}).poses,[]);
});

test('a confirmed landmark, an interior reservation and missing owner coverage never earn a nomination',()=>{
  const reserved=(u,v)=>u< -6||u>5||v< -6&&u!==0||v>5;
  assert.deepEqual(rank({reserved}).poses.map(p=>p.center),[[x,9,z]]);
  assert.deepEqual(rank({reserved,district:{trees:[],court:{cells:[[x,8,z]]}}}).poses,[]);
  assert.deepEqual(rank({reserved,wilds:[[x+2,10,z]]}).poses,[]);
  assert.deepEqual(rank({reserved:(u,v)=>reserved(u,v)||u===3&&v===2}).poses,[]);
  assert.equal(rank({district:{}}),null);
  assert.equal(rank({current:()=>false}),null);
});

test('bounded uncertainty, water and five-cut ten-fill envelope survive nomination',()=>{
  const reserved=(u,v)=>u< -6||u>5||v< -6&&u!==0||v>5;
  const fifth=(u,v)=>u<=-4&&v>=-5&&v<5;
  assert.equal(rank({reserved,missingAt:fifth}).poses.length,1);
  assert.equal(rank({reserved,missingAt:(u,v)=>fifth(u,v)||u===3&&v===3}).poses.length,0);
  assert.equal(rank({reserved,missingAt:fifth,wet:true}).poses.length,0);
  assert.equal(rank({reserved,topAt:(u,v)=>u===3&&v===2?19:3}).poses.length,0);
  assert.equal(rank({reserved,topAt:(u,v)=>u===3&&v===2?19:4}).poses.length,1);
});

test('a ridge raising the stock base must not crowd out a walkable lane',()=>{
  // Most columns are flat. A single high point near the first door
  // forces that pad up four blocks even though the mean rounds to 8.
  const reserved=(u,v)=>v>5||v< -6&&u!==-10&&u!==10||
    (u< -16||u> -5)&&(u<4||u>15);
  const {poses}=rank({reserved,topAt:(u,v)=>u===-11&&v===1?17:u>0&&v===3?9:8});
  assert.equal(poses.length,2);
  assert.equal(poses[0].center[0],x+10);
  assert(poses[0].road<poses[1].road);
});

test('the ranker skips exact owner parcels and road crossings without excluding their region',()=>{
  const reserved=(u,v)=>u< -6||u>5||v< -6&&u!==0||v>5;
  const owner={owner:'fixture',version:'c'.repeat(64),seed,region:[-6,-4],stage:'active',
    origin:[x+8,9,z],turns:1,dimensions:[3,4,7],road:[]};
  const queueRevision=12;
  const check=(changes={},revision=queueRevision)=>rank({reserved,queueRevision:revision,ownerSnapshot:{
    schema:'mythwrought.local-claim-snapshot.v1',queueRevision,claims:[{...owner,...changes}],unknown:[],reservations:[]}});
  assert.equal(check().poses.length,1);
  assert.equal(check({origin:[x-9,7,z]}).poses.length,0);
  assert.equal(check({road:[[x,7,z]]}).poses.length,0);
  assert.equal(check({road:[[x,7,z-7]]}).poses.length,0);
  assert.equal(check({road:[[x,7,z-7]],seed:42}).poses.length,1);
  assert.throws(()=>check({},11),/Stale/);
});

test('exact source route screen precedes hill mounts and never grants protected parcels',()=>{
 const reserved=(u,v)=>u< -6||u>5||v< -6&&u!==0||v>5;
 let attempted=0;
 const refused=rank({reserved,screenPose:({origin,turns})=>{attempted++;assert.deepEqual([origin,turns],[[x-4,9,z-4],0]);return {reason:'source-route-window'};}});
 assert.equal(attempted,1);assert.deepEqual(refused.poses,[]);assert.equal(refused.refusals.sourceRoute,1);
 assert.equal(rank({reserved,screenPose:()=>undefined}).poses.length,1);
 assert.equal(rank({reserved,district:{trees:[],court:{cells:[[x,8,z]]}},screenPose:()=>undefined}).poses.length,0);
});