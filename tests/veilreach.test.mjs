import {createVeilreachDistanceRenderer,farSkyMesh,veilreachAtlasStorageBytes,veilreachDrawRanges,VEILREACH_DISTANCE_MAX_BYTES,VEILREACH_DISTANCE_OFFSET} from '../src/veilreach/distance.mjs';
import {VEILREACH_GRASS_ID} from '../src/veilreach/flora.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {createVeilreachSource} from '../src/veilreach/source.mjs';
import {createSkylands,SKY_FAMILIES,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {FourRegionWorld,fourRegionProfile,M8_MOUNTAIN_GENERATOR} from '../src/manual-biomes/profile-world.mjs';
import {VEILREACH_GENERATOR,VEILREACH_V1_GENERATOR} from '../src/environment-ground.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {exportM2World,inspectM2WorldExport} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {saveWorldSafe} from '../src/persistence.mjs';
import {applyBlockAction} from '../src/blocks.mjs';
import {BLOCK,collides,meshChunk,raycast} from '../src/voxel.mjs';
import {planHeightStream} from '../src/world-height-stream.mjs';
import {runtimeSectionForY,runtimeMeshKey,upperOccupancy,runtimeSectionBounds} from '../src/world-height.mjs';
import {validateUpperSectionGeometry} from '../src/world-height-budget.mjs';
import {MOUNTAIN_V8_MATERIAL as M} from '../src/manual-biomes/mountain-v8-materials.mjs';
import {planVeilreachFlightStream,planVeilreachRetirement,veilreachCoveredExchange,veilreachFlightLookahead} from '../src/veilreach/flight-stream.mjs';

function terrainTops(mesh){
  const surfaces=[];
  for(let i=0;i<mesh.length;i+=54){
    const tag=mesh[i+8]-VEILREACH_DISTANCE_OFFSET;
    if(tag===4||tag===18)continue;
    const face=[0,9,18,27,36,45].map(j=>[mesh[i+j],mesh[i+j+1],mesh[i+j+2]]);
    const [a,b,c]=face,y=a[1];
    if(!face.every(cell=>cell[1]===y))continue;
    const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(up<=0)continue;
    const xs=face.map(cell=>cell[0]),zs=face.map(cell=>cell[2]);
    surfaces.push({y,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});
  }
  return surfaces;
}
const topContains=({x0,x1,z0,z1},x,z)=>x>=x0&&x<x1&&z>=z0&&z<z1;

test('signed distant regions grow reproducible clusters and living surfaces',()=>{
  const families=new Set();
  for(const seed of [179,-77,2026]){
    const terrain=createSkylands(seed),reverse=createSkylands(seed);
    for(const [rx,rz] of [[0,0],[-43,26],[32,-49],[-21,-19],[61,35]]){
      const cluster=terrain.region(rx,rz);
      assert.ok(cluster.length>=7);
      families.add(cluster[0].family);
      const {x,z}=cluster[0],top=terrain.topAt(x,z);
      assert.ok(top>=70&&top<=208);
      const a=Array.from({length:44},(_,i)=>terrain.get(x,top-34+i,z));
      const b=Array.from({length:44},(_,i)=>reverse.get(x,top+9-i,z)).reverse();
      assert.deepEqual(a,b);
      assert.ok(new Set(a).size>=4);
    }
  }
  assert.equal(families.size,SKY_FAMILIES.length);
  const terrain=createSkylands(179),{x,z}=terrain.region(0,0)[0],counts=new Map();
  for(let px=x-23;px<x+24;px++)for(let pz=z-23;pz<z+24;pz++){
    const top=terrain.topAt(px,pz);
    if(top===null)continue;
    for(let y=top+1;y<=top+8;y++){
      const id=terrain.get(px,y,pz);counts.set(id,(counts.get(id)??0)+1);
    }
  }
  for(const id of [BLOCK.WOOD,BLOCK.LEAVES,M.flower,M['flower-petal'],M.heather,287,VEILREACH_GRASS_ID])
    assert.ok(counts.get(id)>0,'missing flora '+id);
});

test('Veilreach v1 preserves released voxels across local and distant seeds',()=>{
  // Samples from the released 8400d13 source before corrective changes.
  const witnesses=[
    [180,0,0,'7d252c24b99fca83ef158a81d8b2d3a7827d1352768eee101da5043dd89043cd'],
    [180,-1,0,'bd44f7a0bf2abb6bf31cb0961b45d1e9cca3f965640f7580c3caec9f1df9e906'],
    [-77,-31,28,'342bbab4f0e4f1adc1038ec805f868fd543b8e3777e34a6d78e7635a7ca96ba6'],
    [2026,17,-15,'b7d2d2c3b4a34d38cfa4c014e9d54f4b3c762c9872976014751eb964acf24c3a']
  ];
  const offsets=[[-26,0],[-16,7],[-11,8],[-8,-8],[-4,2],[0,0],[2,1],[6,-5],[9,13],[17,-6],[27,5]];
  for(const [seed,rx,rz,expected] of witnesses){
    const terrain=createSkylands(seed);
    const islands=terrain.region(rx,rz).slice(0,3).map(({id,x,y,z,family})=>{
      const columns=offsets.map(([dx,dz])=>Array.from({length:203},(_,i)=>terrain.get(x+dx,i+30,z+dz)));
      return {id,x,y,z,family,columns};
    });
    const actual=createHash('sha256').update(JSON.stringify(islands)).digest('hex');
    assert.equal(actual,expected,`released source changed for seed ${seed} in region ${rx},${rz}`);
  }
});

test('Veilreach v2 builds distinct landforms and bounded distant monumental terrain',()=>{
  const seed=180,terrain=createSkylands(seed,VEILREACH_SOURCE_V2);
  const forms=new Set();
  let monumentalCount=0;
  for(let rx=-5;rx<=5;rx++)for(let rz=-5;rz<=5;rz++){
    const primary=terrain.region(rx,rz)[0];
    forms.add(primary.landform);
    monumentalCount+=Number(primary.monumental);
  }
  assert.deepEqual(forms,new Set(['ridge','mesa','fractured','asymmetric']));
  assert.ok(monumentalCount>=3&&monumentalCount<=18);

  const island=terrain.region(-5,2)[0],restart=createSkylands(seed,VEILREACH_SOURCE_V2);
  assert.ok(island.monumental);
  let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity,top=-Infinity,bottom=Infinity,maxDepth=0;
  for(let x=Math.ceil(island.x-island.reach);x<=island.x+island.reach;x+=4)
    for(let z=Math.ceil(island.z-island.reach);z<=island.z+island.reach;z+=4){
      const column=terrain.shapeAt(island,x,z);
      if(!column)continue;
      left=Math.min(x,left);right=Math.max(x,right);
      near=Math.min(z,near);far=Math.max(z,far);
      top=Math.max(column.top,top);bottom=Math.min(column.top,bottom);
      maxDepth=Math.max(column.top-column.bottom+1,maxDepth);
    }
  assert.ok(Math.max(right-left,far-near)>=230&&top-bottom>=45&&maxDepth>=90);
  for(const x of [island.x-64,island.x-16,island.x,island.x+31,island.x+64]){
    const y=terrain.topAt(x,island.z);
    assert.ok(y!==null&&terrain.get(x,y,island.z)!==BLOCK.AIR);
    for(let py=y-20;py<=y+8;py++)assert.equal(terrain.get(x,py,island.z),restart.get(x,py,island.z));
  }
  const mesh=farSkyMesh(terrain,island.x,island.z);
  let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
  for(let i=0;i<mesh.length;i+=9){
    if(Math.abs(mesh[i]-island.x)>island.reach||Math.abs(mesh[i+2]-island.z)>island.reach)continue;
    west=Math.min(west,mesh[i]);east=Math.max(east,mesh[i]);
    north=Math.min(north,mesh[i+2]);south=Math.max(south,mesh[i+2]);
  }
  assert.ok(Math.max(east-west,south-north)>=230,'the tested monumental terrain is visible at distance');
  assert.ok(veilreachAtlasStorageBytes(mesh.length/9)<=VEILREACH_DISTANCE_MAX_BYTES);
});

test('the monumental landing approach follows physical surface contours at useful detail',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const tops=terrainTops(farSkyMesh(terrain,-3376,1712));
  let close=0;
  for(let x=-3386;x<=-3346;x+=4)for(let z=1688;z<=1728;z+=4){
    const top=terrain.topAt(x,z);
    assert.ok(Number.isInteger(top));
    const visible=tops.filter(face=>topContains(face,x+.5,z+.5))
      .reduce((highest,face)=>Math.max(highest,face.y),-Infinity);
    close+=Number(Math.abs(visible-top-1)<=4);
  }
  assert.ok(close>=100,`${close} of 121 sample roofs are within four blocks of the physical surface`);

  let coarseErrors=0;
  for(let x=-3356;x<=-3316;x+=4)for(let z=1688;z<=1728;z+=4){
    const top=terrain.topAt(x,z);
    assert.ok(Number.isInteger(top));
    const roof=tops.filter(face=>topContains(face,x+.5,z+.5))
      .reduce((highest,face)=>face.y>highest.y?face:highest,{y:-Infinity});
    assert.ok(Number.isFinite(roof.y),`missing terrain at ${x},${z}`);
    if(Math.min(roof.x1-roof.x0,roof.z1-roof.z0)>8&&Math.abs(roof.y-top-1)>4)coarseErrors++;
  }
  assert.ok(coarseErrors<=8,`${coarseErrors} of 121 sample roofs are oversized and more than four blocks too high or low`);

  const [treeX,treeZ]=[-3393,1770];
  const root=terrain.topAt(treeX,treeZ)+1;
  assert.equal(terrain.get(treeX,root,treeZ),BLOCK.WOOD);
  assert.ok(tops.some(face=>topContains(face,treeX+.5,treeZ+.5)&&face.y===root),
    'the distant cliff supports the native trunk at its source elevation');
});

test('Veilreach v2 preserves the approaching Crown surface under atlas pressure',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const mesh=farSkyMesh(terrain,16,16),tops=terrainTops(mesh);
  for(const [x,z] of [[47,26],[57,39],[63,39],[64,30],[66,51],[69,13],[74,49],[77,26]]){
    const roof=tops.filter(face=>topContains(face,x+.5,z+.5))
      .reduce((max,face)=>Math.max(max,face.y),-Infinity);
    assert.ok(Math.abs(roof-(terrain.topAt(x,z)+1))<=6,
      'nearby distant terrain must retain the physical contour at '+x+','+z);
  }
  let canopy=false;
  for(let i=0;i<mesh.length;i+=27){
    if(mesh[i+8]-VEILREACH_DISTANCE_OFFSET!==18)continue;
    const x=(mesh[i]+mesh[i+9]+mesh[i+18])/3;
    const y=(mesh[i+1]+mesh[i+10]+mesh[i+19])/3;
    const z=(mesh[i+2]+mesh[i+11]+mesh[i+20])/3;
    if(x>=48&&x<64&&y>=132&&y<148&&z>=16&&z<32){canopy=true;break;}
  }
  assert.ok(canopy,'the Crown retains the previously uncovered canopy-only owner');
  let ledge=false;
  for(let i=0;i<mesh.length;i+=27){
    const tag=mesh[i+8]-VEILREACH_DISTANCE_OFFSET;
    if(tag!==3&&tag!==19)continue;
    const x=(mesh[i]+mesh[i+9]+mesh[i+18])/3;
    const y=(mesh[i+1]+mesh[i+10]+mesh[i+19])/3;
    const z=(mesh[i+2]+mesh[i+11]+mesh[i+20])/3;
    if(x>=16&&x<32&&y>=100&&y<116&&z>=-16&&z<0){ledge=true;break;}
  }
  assert.ok(ledge,'the nearby atlas retains the previously uncovered twelve-block ledge');
  assert.ok(veilreachAtlasStorageBytes(mesh.length/9)<=VEILREACH_DISTANCE_MAX_BYTES);
});

test('regional flight retains the deepstone ledge beyond the old local radius',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const mesh=farSkyMesh(terrain,80,16);
  let ledge=false;
  for(let i=0;i<mesh.length;i+=27){
    if(mesh[i+8]-VEILREACH_DISTANCE_OFFSET!==19||mesh[i+1]!==115||mesh[i+10]!==115||mesh[i+19]!==115)continue;
    const x=(mesh[i]+mesh[i+9]+mesh[i+18])/3,z=(mesh[i+2]+mesh[i+11]+mesh[i+20])/3;
    if(x>=151&&x<160&&z>=6&&z<16){ledge=true;break;}
  }
  assert.ok(ledge,'the small rock owner keeps its underside after physical retirement');
  assert.ok(veilreachAtlasStorageBytes(mesh.length/9)<=VEILREACH_DISTANCE_MAX_BYTES);
});

test('the alternate-seed atlas keeps the recorded rock handoffs in ordinary regions',()=>{
  const source=createVeilreachSource(2026,VEILREACH_GENERATOR);
  const world={upperSourceProfile:source.profile,get:source.get};
  const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,NO_ERROR:0,isContextLost:()=>false,
    createBuffer:()=>({}),bindBuffer(){},bufferSubData(){},deleteBuffer(){},getError:()=>0,bufferData(){}};
  const witnesses=[[16,16,['sky:-1,1,5','sky:1,0,6','sky:2,-1,6']],[80,-16,['sky:6,1,7']]];
  for(const [x,z,keys] of witnesses){
    const renderer=createVeilreachDistanceRenderer(gl);
    const options={world,player:{x,feet:244,z},caveShade:0};
    for(let i=0;i<4000;i++){
      renderer.prepare(options);
      if(!renderer.pendingVisuals())break;
    }
    assert.equal(renderer.pendingVisuals(),false);
    assert.deepEqual(keys.filter(key=>!renderer.hasVisual(key)),[]);
    renderer.invalidate();
  }
});

test('monumental approach retains exposed cliff sections in the published distance atlas',()=>{
  const source=createVeilreachSource(180,VEILREACH_GENERATOR);
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2),monument=terrain.region(-5,2)[0];
  const world={upperSourceProfile:source.profile,get:source.get};
  let uploaded,indexSize=0,indexUploaded=0;
  const gl={ARRAY_BUFFER:1,ELEMENT_ARRAY_BUFFER:2,STATIC_DRAW:3,NO_ERROR:0,isContextLost:()=>false,
    createBuffer:()=>({}),bindBuffer(){},deleteBuffer(){},getError:()=>0,
    bufferSubData(target,offset,data){
      assert.ok(data.byteLength<=65536);
      if(target===gl.ELEMENT_ARRAY_BUFFER){
        assert.ok(data instanceof Uint16Array);
        assert.equal(offset,indexUploaded);
        if(!offset)assert.deepEqual([...data.slice(0,12)],[0,1,2,0,2,3,4,5,6,4,6,7]);
        indexUploaded+=data.byteLength;
      }else uploaded.set(data,offset);
    },
    bufferData(target,bytes){
      if(target===gl.ELEMENT_ARRAY_BUFFER){
        assert.equal(bytes,73_728);
        indexSize=bytes;
        indexUploaded=0;
        return;
      }
      assert.equal(indexUploaded,indexSize);
      assert.ok(bytes+indexSize<=VEILREACH_DISTANCE_MAX_BYTES);
      uploaded=new Uint8Array(bytes);
    }};
  // Exact atlas centers that precede recorded cliff and canopy retirements
  // on the approach and descent across seed 180's fractured monument.
  const witnesses=[[-3504,['sky:-216,106,6','sky:-215,105,7']],
    [-3440,['sky:-215,107,7','sky:-215,108,8','sky:-214,108,8','sky:-214,107,8',
      'sky:-212,108,8','sky:-213,108,8']],
    [-3376,['sky:-208,108,9','sky:-209,108,9','sky:-210,108,9','sky:-210,108,8']]];
  for(const [x,keys] of witnesses){
    const renderer=createVeilreachDistanceRenderer(gl);
    const options={world,player:{x,feet:244,z:1712},caveShade:0};
    for(let i=0;i<4000;i++){
      renderer.prepare(options);
      if(!renderer.pendingVisuals())break;
    }
    assert.equal(renderer.pendingVisuals(),false);
    let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity;
    const positions=new Float32Array(uploaded.buffer);
    for(let i=0;i<positions.length;i+=7){
      const px=positions[i],pz=positions[i+2];
      if(!terrain.shapeAt(monument,px,pz))continue;
      west=Math.min(west,px);east=Math.max(east,px);
      north=Math.min(north,pz);south=Math.max(south,pz);
    }
    assert.ok(Math.max(east-west,south-north)>=230,`incomplete monumental silhouette at atlas center ${x}`);
    assert.deepEqual(keys.filter(key=>!renderer.hasVisual(key)),[],`uncovered cliffs at atlas center ${x}`);
    renderer.invalidate();
  }
});

test('current and released Veilreach profiles restore their own physical voxels and edits',()=>{
  const seed=180,terrain=createSkylands(seed,VEILREACH_SOURCE_V2);
  const {x,z}=terrain.region(0,0)[0];
  const worlds=[VEILREACH_V1_GENERATOR,VEILREACH_GENERATOR].map(generator=>
    new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
  const historicalTerrain=createSkylands(seed);
  const traces=worlds.map(world=>Array.from({length:39},(_,dy)=>world.get(x-18,94+dy,z+7)));
  assert.notDeepEqual(traces[0],traces[1]);
  for(const point of [[0,17,0],[-171,12,-13],[-19,-206,-24]])
    assert.equal(worlds[0].get(...point),worlds[1].get(...point));
  for(const [index,base] of worlds.entries()){
    const expected=index===0?historicalTerrain:terrain;
    const y=expected.topAt(x,z);
    const world=new Pack2LiveWorld(base);
    assert.equal(world.get(x,y,z),expected.get(x,y,z));
    assert.ok(world.set(x,y,z,BLOCK.AIR));
    assert.ok(world.set(x,y+12,z,BLOCK.STONE));
    const restored=inspectM2WorldExport(exportM2World(world)).world;
    assert.deepEqual(restored.base.upperSourceProfile,base.upperSourceProfile);
    assert.equal(restored.get(x,y,z),BLOCK.AIR);
    assert.equal(restored.get(x,y+12,z),BLOCK.STONE);
    const mesh=meshChunk(restored,Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y));
    assert.ok(mesh.length>0);
    validateUpperSectionGeometry(mesh,new Float32Array());
  }
});

test('registered natural source is physical, seam aware and leaves historical terrain and edits intact',()=>{
  const seed=179,source=createVeilreachSource(seed,VEILREACH_V1_GENERATOR);
  const production=new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_V1_GENERATOR));
  const historical=new FourRegionWorld(seed,fourRegionProfile(seed,M8_MOUNTAIN_GENERATOR));
  const world=new Pack2LiveWorld(production),{x,z}=createSkylands(seed).region(0,0)[0];
  for(const cell of [[0,0,0],[16,-35,-16],[-130,12,500],[-19,-209,-24],[0,19,0]])
    assert.equal(world.get(...cell),historical.get(...cell));
  assert.deepEqual(meshChunk(production,0,0),meshChunk(historical,0,0));
  const top=createSkylands(seed).topAt(x,z),section=runtimeSectionForY(top);
  assert.equal(historical.get(x,top,z),BLOCK.AIR);
  assert.notEqual(world.get(x,top,z),BLOCK.AIR);
  const cx=Math.floor(x/16),cz=Math.floor(z/16);
  assert.ok(upperOccupancy(world,runtimeMeshKey(cx,cz,section)));
  const empty=new Float32Array();
  for(const [i,j] of [[cx,cz],[cx-1,cz],[cx+1,cz],[cx,cz+1],[cx,cz-1]]){
    for(const s of [section-1,section,section+1]){
      const key=runtimeMeshKey(i,j,s), mesh=meshChunk(world,i,j,s);
      if(mesh.length)assert.ok(source.occupied(key));
      validateUpperSectionGeometry(mesh,empty);
    }
  }
  assert.ok(collides(world,x+.5,top+.2,z+.5));
  assert.ok(raycast(world,[x+.5,top+10,z+.5],[0,-1,0],14)?.hit?.[1]>=top);
  const storage=new class{
    data=new Map();
    getItem(key){return this.data.get(key)??null;}
    setItem(key,value){this.data.set(key,String(value));}
  };
  assert.ok(world.set(x,top,z,BLOCK.AIR));
  assert.ok(world.set(x,top+12,z,BLOCK.STONE));
  const restored=inspectM2WorldExport(exportM2World(world)).world;
  assert.equal(restored.get(x,top,z),BLOCK.AIR);
  assert.equal(restored.get(x,top+12,z),BLOCK.STONE);
  assert.equal(restored.base.upperSourceProfile.sourceVersion,source.profile.sourceVersion);
  assert.equal(saveWorldSafe(storage,world).ok,false);
  assert.equal(source.occupied(runtimeMeshKey(cx,cz,1)),false);
  assert.ok(runtimeSectionBounds(section).minY<=top);
});

test('natural island meshes are deferred on the ground and bounded in flight',()=>{
  const seed=179;
  const world=new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_V1_GENERATOR));
  const {x,z,y}=createSkylands(seed).region(0,0)[0];
  const ground=[{cx:Math.floor(x/16),cz:Math.floor(z/16),section:0}];
  assert.deepEqual(planHeightStream(world,{x:x+.5,z:z+.5,feet:9},ground),ground);
  const ascent=planHeightStream(world,{x:x+.5,z:z+.5,feet:32},ground);
  const topSection=runtimeSectionForY(y);
  assert.ok(world.upperNaturalOccupied(runtimeMeshKey(ground[0].cx,ground[0].cz,topSection)));
  assert.ok(!ascent.some(c=>c.section===topSection), 'A tall island must stay out of the early ascent window');
  const high=planHeightStream(world,{x:x+.5,z:z+.5,feet:y+10},ground);
  assert.ok(high.length<=25);
  assert.ok(high.filter(c=>c.occupied).length<=8);
  assert.ok(high.some(c=>c.occupied));
});

test('flight lookahead reserves signed three dimensional body owners within residency limits',()=>{
  const seed=180,world=new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_V1_GENERATOR));
  const player={x:-20,feet:100,z:4};
  const section=runtimeSectionForY(100),{maxY}=runtimeSectionBounds(section);
  const point={x:-16.04,y:maxY-.15,z:-.04};
  const ahead=veilreachFlightLookahead([{point}],player);
  assert.equal(ahead.size,6);
  assert.deepEqual(new Set([...ahead.values()].map(owner=>owner.section)),new Set([section,section+1]));
  assert.ok([...ahead.values()].some(owner=>owner.cx===-2&&owner.cz===-1));
  const base=planHeightStream(world,player,[]);
  const body=runtimeMeshKey(-2,0,section);
  const selected=planVeilreachFlightStream(world,player,base,new Set([body]),ahead,new Map());
  const keys=selected.map(owner=>runtimeMeshKey(owner.cx,owner.cz,owner.section));
  assert.equal(keys[0],body);
  assert.ok(keys.length<=25&&keys.length===new Set(keys).size);
  assert.ok([...ahead.keys()].every(key=>keys.includes(key)));
  assert.ok(selected.filter(c=>c.section>0&&world.upperNaturalOccupied(runtimeMeshKey(c.cx,c.cz,c.section))).length<=8);
  const retained=planVeilreachFlightStream(world,player,base,new Set([body]),null,new Map());
  assert.ok(retained.length<=25);
});

test('flight retirement keeps required owners and prefers owners with published distant coverage',()=>{
  const player={x:8,feet:104,z:8},section=runtimeSectionForY(player.feet);
  const owners=Array.from({length:8},(_,x)=>({x,z:0,section,count:192,waterCount:0}));
  const chunks=new Map(owners.map(owner=>[runtimeMeshKey(owner.x,owner.z,section),owner]));
  const keys=[...chunks.keys()],wanted=new Set(keys.slice(0,6));
  const before=[...chunks];
  const incoming={section,bytes:6912};
  assert.deepEqual(veilreachCoveredExchange(chunks,wanted,()=>false),{empty:true,occupied:false});
  assert.deepEqual(veilreachCoveredExchange(chunks,wanted,key=>key===keys[6]),{empty:true,occupied:true});
  const full=new Map(chunks),fullWanted=new Set(wanted);
  for(let x=8;x<25;x++){
    const key=runtimeMeshKey(x,0,section);
    full.set(key,{x,z:0,section,count:0,waterCount:0});
    fullWanted.add(key);
  }
  assert.deepEqual(veilreachCoveredExchange(full,fullWanted,()=>false),{empty:false,occupied:false});
  assert.deepEqual(planVeilreachRetirement(chunks,wanted,player,incoming,key=>key===keys[6]),[keys[6]]);
  assert.deepEqual(planVeilreachRetirement(chunks,new Set([...wanted,keys[6]]),player,incoming,
    key=>key===keys[6],new Set([keys[0],keys[1]])),[keys[6]],
    'critical incoming work may use a covered speculative slot before uncovered rock');
  assert.deepEqual(planVeilreachRetirement(chunks,new Set([...wanted,keys[6]]),player,incoming,
    key=>key===keys[6],new Set([keys[0],keys[1],keys[6]])),[keys[7]],
    'the currently protected body and lookahead retain absolute priority');
  assert.deepEqual([...chunks],before,'the retirement plan leaves visible owners untouched during staging');
  assert.throws(()=>planVeilreachRetirement(chunks,new Set(keys),player,incoming,()=>true),/residency budgets/);
});

test('temporal remeshing replaces the same physical slot at the upper and total residency limits',()=>{
  const player={x:575.5,feet:152,z:521.5},section=runtimeSectionForY(player.feet);
  const chunks=new Map();
  for(let x=31;x<39;x++){
    const key=runtimeMeshKey(x,32,section);
    chunks.set(key,{x,z:32,section,count:24576,waterCount:0});
  }
  for(let x=22;x<39;x++){
    const key=runtimeMeshKey(x,32,0);
    chunks.set(key,{x,z:32,section:0,count:30,waterCount:0});
  }
  const wanted=new Set(chunks.keys()), before=[...chunks];
  assert.equal(chunks.size,25);
  assert.deepEqual(planVeilreachRetirement(chunks,wanted,player,
    {key:runtimeMeshKey(36,32,section),section,bytes:884736}),[]);
  assert.deepEqual(planVeilreachRetirement(chunks,wanted,player,
    {key:runtimeMeshKey(36,32,0),section:0,bytes:1080}),[]);
  assert.throws(()=>planVeilreachRetirement(chunks,wanted,player,
    {key:runtimeMeshKey(39,32,section),section,bytes:1080}),/residency budgets/);
  assert.deepEqual([...chunks],before);
});

test('natural trunks and foliage remove transactionally without overwriting player edits',()=>{
  const seed=180,plan=createSkylands(seed);
  const {x,z}=plan.region(0,0)[0];
  const base=new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_V1_GENERATOR));
  const world=new Pack2LiveWorld(base);
  let root=null,canopy;
  outer:for(let tx=x-12;tx<x+12;tx++)for(let tz=z-12;tz<z+12;tz++){
    const top=plan.topAt(tx,tz);
    if(base.get(tx,top+1,tz)!==BLOCK.WOOD)continue;
    const candidates=base.upperSupportedCells(tx,top+1,tz);
    if(candidates.length<12)continue;
    const hit=raycast(world,[tx-1.01,top+1.5,tz+.5],[1,0,0],2)?.hit;
    if(hit?.[0]!==tx||hit[1]!==top+1||hit[2]!==tz)continue;
    root=[tx,top+1,tz];
    canopy=candidates.filter(c=>base.get(...c)===BLOCK.LEAVES);
    break outer;
  }
  assert.ok(root&&canopy.length>2);
  assert.ok(world.set(...canopy[0],BLOCK.STONE));
  const [rx,ry,rz]=root;
  const edit=rebuild=>applyBlockAction(world,[rx-1.01,ry+.5,rz+.5],[1,0,0],'mine',
    BLOCK.STONE,{x:rx-1.01,feet:ry-1,z:rz+.5},rebuild);
  const rejected=edit(()=>{throw Error('artificial staging fault');});
  assert.equal(rejected.ok,false);
  assert.match(rejected.error,/artificial staging fault/);
  assert.equal(world.get(...root),BLOCK.WOOD);
  assert.equal(world.get(...canopy[1]),BLOCK.LEAVES);
  const removed=edit(()=>{});
  assert.ok(removed.ok,removed.reason);
  assert.ok(removed.affectedCells.length>12);
  assert.equal(world.get(...canopy[0]),BLOCK.STONE);
  assert.equal(world.get(...canopy[1]),BLOCK.AIR);
  const restored=inspectM2WorldExport(exportM2World(world)).world;
  assert.equal(restored.get(...canopy[0]),BLOCK.STONE);
  assert.equal(restored.get(...canopy[1]),BLOCK.AIR);
});

test('distance mesh leaves detailed chunk interiors clear and stays within its buffer cap',()=>{
  const terrain=createSkylands(179),crown=terrain.region(0,0)[0];
  const cx=Math.floor(crown.x/16),cz=Math.floor(crown.z/16);
  const box={min:[cx*16,30,cz*16],max:[(cx+1)*16,232,(cz+1)*16]};
  const ground=farSkyMesh(terrain,0,0);
  const clipped=farSkyMesh(terrain,crown.x,crown.z,[box]);
  assert.ok(ground.length&&clipped.length);
  assert.ok(ground.byteLength<=VEILREACH_DISTANCE_MAX_BYTES);
  assert.ok(clipped.byteLength<=VEILREACH_DISTANCE_MAX_BYTES);
  const materialTags=new Set();
  for(let i=0;i<clipped.length;i+=27){
    const commonAxes=[0,1,2].filter(axis=>clipped[i+axis]===clipped[i+9+axis]&&
      clipped[i+axis]===clipped[i+18+axis]);
    assert.equal(commonAxes.length,1,'each triangle lies on a single voxel-face plane');
    materialTags.add(clipped[i+8]-VEILREACH_DISTANCE_OFFSET);
    for(let axis=0,inside=true;axis<3;axis++){
      const k=i+axis,middle=(clipped[k]+clipped[k+9]+clipped[k+18])/3;
      inside&&=middle>box.min[axis]+1e-4&&middle<box.max[axis]-1e-4;
      if(axis===2)assert.equal(inside,false);
    }
  }
  assert.ok(materialTags.has(1)&&materialTags.has(19)&&materialTags.has(3));
});

test('a distant forest contains trunks at resolved source anchors before physical streaming',()=>{
  const terrain=createSkylands(180);
  const mesh=farSkyMesh(terrain,16,16);
  const woodXZ=new Set();
  let canopyVertices=0;
  for(let i=0;i<mesh.length;i+=9){
    const tag=mesh[i+8]-VEILREACH_DISTANCE_OFFSET;
    if(tag===4)woodXZ.add(mesh[i]+','+mesh[i+2]);
    if(tag===18)canopyVertices++;
  }
  const source=terrain.vegetationCells(3,2).filter(({cell,id})=>
    id===BLOCK.WOOD&&terrain.get(...cell)===id);
  assert.ok(source.length>0);
  assert.ok(source.every(({cell:[x,,z]})=>woodXZ.has(x+','+z)));
  assert.ok(canopyVertices>500);
});

test('finer distance tiers keep the same native trees already visible at lower detail',()=>{
  const terrain=createSkylands(180,VEILREACH_SOURCE_V2);
  const onlyTrees=new Set();
  for(let cx=0;cx<=7;cx++)for(let cz=-1;cz<=6;cz++){
    for(const {owner} of terrain.vegetationCells(cx,cz))if(owner.startsWith('tree:'))onlyTrees.add(owner);
  }
  const trees=[...onlyTrees];
  let previous=[];
  for(const spacing of [48,40,32,24,16,12]){
    const present=new Set(trees.filter(tree=>terrain.treeRepresentative(tree,spacing)));
    assert.ok(present.size>0,`forest still represented at spacing ${spacing}`);
    assert.deepEqual(previous.filter(tree=>!present.has(tree)),[],`trees lost at finer spacing ${spacing}`);
    previous=[...present];
  }
  assert.ok(previous.length>=20);
});

test('signed distant terrain keeps mined and placed blocks authoritative after export',()=>{
  const seed=180,terrain=createSkylands(seed);
  const {x,z}=terrain.region(-1,0)[0],y=terrain.topAt(x,z);
  const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_V1_GENERATOR)));
  assert.equal(world.get(x,y+1,z),BLOCK.AIR);
  assert.equal(terrain.topAt(x+1,z),y);
  assert.ok(world.set(x,y,z,BLOCK.AIR));
  assert.ok(world.set(x,y+4,z,BLOCK.STONE));
  const standalone=[x-106,y,z-80];
  assert.equal(terrain.topAt(standalone[0],standalone[2]),null);
  assert.ok(world.set(...standalone,BLOCK.STONE));
  const restored=inspectM2WorldExport(exportM2World(world)).world;
  const mesh=farSkyMesh(terrain,x,z,[],restored);
  const tops=terrainTops(mesh);
  const hasTop=(px,py,pz)=>tops.some(face=>face.y===py&&topContains(face,px,pz));
  assert.ok(!hasTop(x+.5,y+1,z+.5),'the mined surface stays absent');
  assert.ok(hasTop(x+.5,y,z+.5),'the block below the mined surface is exposed');
  assert.ok(hasTop(x+.5,y+5,z+.5),'the placed block remains visible');
  assert.ok(hasTop(x+1.5,y+1,z+.5),'the adjacent natural surface remains visible');
  assert.ok(hasTop(standalone[0]+.5,y+1,standalone[2]+.5),'construction in open sky remains visible');
  assert.ok(mesh.byteLength<=VEILREACH_DISTANCE_MAX_BYTES);
});

test('a busy v2 distance atlas keeps the nearest saved build and mine cut',()=>{
  const seed=180,terrain=createSkylands(seed,VEILREACH_SOURCE_V2);
  const {x,z}=terrain.region(0,0)[0],y=terrain.topAt(x,z);
  const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,VEILREACH_GENERATOR)));
  assert.ok(world.set(x,y,z,BLOCK.AIR));
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)
    assert.ok(world.set(x+dx,y+16,z+dz,BLOCK.STONE));
  // Compete with thirty distinct authored tiles within the atlas radius.
  for(let cx=-5;cx<=0;cx++)for(let cz=-5;cz<=-1;cz++)
    assert.ok(world.set(cx*16+8,222,cz*16+8,BLOCK.STONE));
  const restored=inspectM2WorldExport(exportM2World(world)).world;
  const mesh=farSkyMesh(terrain,x,z,[],restored),tops=terrainTops(mesh);
  const topAt=(px,py,pz)=>tops.some(face=>face.y===py&&topContains(face,px+.5,pz+.5));
  assert.ok(!topAt(x,y+1,z),'the nearest mined block remains absent');
  assert.ok(topAt(x,y,z),'the cut exposes its actual underlying surface');
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)
    assert.ok(topAt(x+dx,y+17,z+dz),'the full nearby build retains a visible top');
  assert.ok(veilreachAtlasStorageBytes(mesh.length/9)<=VEILREACH_DISTANCE_MAX_BYTES);
});

test('visual ownership changes only change draw ranges, retaining the staged section data',()=>{
  const owners=[{key:'a',first:0,count:6},{key:'b',first:6,count:18},{key:'c',first:24,count:6}];
  assert.deepEqual(veilreachDrawRanges(owners,new Set()),[{first:0,count:30}]);
  assert.deepEqual(veilreachDrawRanges(owners,new Set(['b'])),[{first:0,count:6},{first:24,count:6}]);
  assert.deepEqual(veilreachDrawRanges(owners,new Set(['a','b'])),[{first:24,count:6}]);
  assert.deepEqual(veilreachDrawRanges(owners,new Set(['a','b','c'])),[]);
  assert.deepEqual(veilreachDrawRanges(owners,new Set()),[{first:0,count:30}]);
});

test('cold v2 background preparation cancels cleanly and leaves uploads in the render loop',async()=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document');
  Object.defineProperty(globalThis,'document',{configurable:true,value:{hidden:false}});
  let allocations=0;
  const gl={canvas:{dataset:{}},isContextLost:()=>false,createBuffer(){allocations++;return {};}};
  const renderer=createVeilreachDistanceRenderer(gl);
  const source=createVeilreachSource(180,VEILREACH_GENERATOR);
  const world={upperSourceProfile:source.profile,get:source.get,upperNaturalOccupied:source.occupied};
  const options={world,player:{x:.5,feet:100,z:.5},caveShade:0};
  const draw=()=>{
    renderer.draw({...options,chunks:new Map()});
    return JSON.parse(gl.canvas.dataset.veilreachAtlas);
  };
  const allowTasks=()=>new Promise(resolve=>setTimeout(resolve,25));
  try{
    renderer.prepare(options);
    renderer.invalidate();
    await allowTasks();
    assert.equal(draw().preparedTiles,0);
    renderer.prepare(options);
    await allowTasks();
    assert.ok(draw().backgroundPreparationMs>0);
    assert.equal(allocations,0);
  }finally{
    renderer.invalidate();
    if(prior)Object.defineProperty(globalThis,'document',prior);
    else delete globalThis.document;
  }
});

test('distance publication keeps the previous buffer if a replacement upload fails',async()=>{
  let current=null,error=0,reject=false,busy=true,failures=0,largestTransfer=0,allocations=0;
  const deleted=new Set(),drawn=[],fences=new Set();
  const gl={
    canvas:{dataset:{}},ARRAY_BUFFER:1,STATIC_DRAW:2,TRIANGLES:3,FLOAT:4,ELEMENT_ARRAY_BUFFER:5,
    UNSIGNED_SHORT:6,UNSIGNED_BYTE:7,NO_ERROR:0,
    SYNC_GPU_COMMANDS_COMPLETE:37143,ALREADY_SIGNALED:37146,TIMEOUT_EXPIRED:37147,
    isContextLost:()=>false,createBuffer:()=>({}),
    fenceSync:()=>{const sync={};fences.add(sync);return sync;},
    clientWaitSync:(_sync,_flags,timeout)=>{
      assert.equal(timeout,0);
      return busy?gl.TIMEOUT_EXPIRED:gl.ALREADY_SIGNALED;
    },
    deleteSync:sync=>fences.delete(sync),flush:()=>{},
    bindBuffer:(target,buffer)=>{if(target===gl.ARRAY_BUFFER)current=buffer;},
    bufferData:(target,size)=>{
      assert.equal(typeof size,'number');
      if(target===gl.ARRAY_BUFFER)allocations++;
    },
    bufferSubData:(_target,_offset,piece)=>{
      largestTransfer=Math.max(largestTransfer,piece.byteLength);
      if(reject){error=1285;failures++;}
    },
    getError:()=>{const result=error;error=0;return result;},
    deleteBuffer:buffer=>deleted.add(buffer),
    vertexAttribPointer:(index,...args)=>assert.deepEqual(args,[
      [3,gl.FLOAT,false,28,0], [3,gl.UNSIGNED_BYTE,true,28,20],
      [2,gl.FLOAT,false,28,12], [1,gl.UNSIGNED_SHORT,false,28,24]
    ][index]),
    drawElements:(mode,count,type,offset)=>{
      assert.equal(mode,gl.TRIANGLES);
      assert.equal(count%6,0);
      assert.equal(offset%12,0);
      assert.equal(type,gl.UNSIGNED_SHORT);
      drawn.push(current);
    }
  };
  const world=new FourRegionWorld(180,fourRegionProfile(180,VEILREACH_V1_GENERATOR));
  const renderer=createVeilreachDistanceRenderer(gl);
  const player={x:.5,feet:100,z:.5};
  const draw=()=>{
    renderer.prepare({world,player,caveShade:0});
    renderer.draw({world,chunks:new Map(),caveShade:0,atPos:0,atColor:1,atUv:2,atMat:3});
    renderer.finishFrame();
  };
  for(let i=0;i<800;i++){
    draw();
    if(JSON.parse(gl.canvas.dataset.veilreachAtlas).rebuilds>0)break;
  }
  const first=JSON.parse(gl.canvas.dataset.veilreachAtlas);
  assert.ok(first.bytes>0);
  assert.equal(first.gpuDeferredFrames,0,'first visibility does not wait for replacement headroom');
  busy=false;
  for(let i=0;i<800;i++){
    draw();
    if(JSON.parse(gl.canvas.dataset.veilreachAtlas).pending===false)break;
  }
  const before=JSON.parse(gl.canvas.dataset.veilreachAtlas);
  assert.equal(before.pending,false);
  assert.ok(before.bytes>0&&before.bytes<=VEILREACH_DISTANCE_MAX_BYTES);
  for(const [cx,cz,section] of [[2,4,5],[3,4,5]]){
    assert.ok(meshChunk(world,cx,cz,section).length>900*9);
    assert.ok(renderer.hasVisual(runtimeMeshKey(cx,cz,section)),
      'thin occupied cliff sections retain a distance owner before physical retirement');
  }
  const visible=drawn.at(-1);
  assert.ok(visible&&!deleted.has(visible));
  player.x=90;
  reject=true;
  busy=true;
  const beforeReplacement=allocations;
  for(let i=0;i<800;i++){
    draw();
    if(JSON.parse(gl.canvas.dataset.veilreachAtlas).gpuDeferredFrames>before.gpuDeferredFrames)break;
  }
  assert.ok(JSON.parse(gl.canvas.dataset.veilreachAtlas).gpuDeferredFrames>before.gpuDeferredFrames);
  assert.equal(allocations,beforeReplacement,'a replacement waits before allocating its staged vertex buffer');
  assert.equal(failures,0);
  assert.equal(drawn.at(-1),visible);
  const beforeWait=allocations;
  await new Promise(resolve=>setTimeout(resolve,40));
  draw();
  assert.equal(allocations,beforeWait,'a pending GPU fence stays authoritative across a slow frame');
  assert.equal(failures,0,'a slow frame does not force a staged transfer');
  assert.equal(drawn.at(-1),visible);
  busy=false;
  for(let i=0;i<800&&allocations===beforeReplacement;i++)draw();
  assert.equal(allocations,beforeReplacement+1);
  busy=true;
  for(let i=0;i<800&&!failures;i++)draw();
  assert.equal(failures,1);
  assert.equal(largestTransfer,65536);
  assert.equal(drawn.at(-1),visible);
  assert.equal(deleted.has(visible),false);
  assert.equal(JSON.parse(gl.canvas.dataset.veilreachAtlas).rebuilds,before.rebuilds);
  renderer.invalidate();
  assert.equal(deleted.has(visible),true);
  assert.equal(fences.size,0);
});
