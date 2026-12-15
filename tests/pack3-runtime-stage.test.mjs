import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {BLOCK,VoxelWorld,collides} from '../src/voxel.mjs';
import {ENVIRONMENT_GROUND} from '../src/environment-ground.mjs';
import {VEILREACH_GRASS_ID} from '../src/veilreach/flora.mjs';
import {createPack3RuntimeStage,meshPack3PhysicalAsset,PACK3_RUNTIME_FORMAT,PACK3_RUNTIME_LIVE} from '../src/builder-assets/pack3-runtime.mjs';
import {PACK3_BUILDER_SYMBOLS} from '../src/builder-assets/pack3.mjs';
import {COMPACT_PACK3_ROOF_MATERIAL, compactPack3Surface, withCompactPack3RoofSampling} from '../src/builder-assets/pack3-roof-compaction.mjs';
import {composeTerrainMesh} from '../src/terrain-mesh-composition.mjs';
const empty=(seed=179)=>({seed,edits:new Map(),get:()=>BLOCK.AIR});

test('all 56 approved physical orientations produce exposed, nondegenerate nine-float vertices',()=>{
  let total=0;
  for(const symbol of PACK3_BUILDER_SYMBOLS){
    const turns=Number(symbol.slice(-3))<=26?[0]:[0,1,2,3];
    for(const yaw of turns){
      const m=meshPack3PhysicalAsset(symbol,yaw);
      assert.ok(m.exposedQuads>0);
      assert.equal(m.vertexCount,m.exposedQuads*6);
      assert.equal(m.triangleCount,m.exposedQuads*2);
      assert.ok(m.vertexCount<=30000);
      assert.equal(m.vertices.length%9,0);
      for(let i=0;i<m.vertices.length;i+=9){
        assert.ok([...m.vertices.slice(i,i+3)].every(v=>v>=0&&v<=1),'local vertex outside cell');
        assert.ok([...m.vertices.slice(i,i+9)].every(Number.isFinite),'non-finite physical vertex');
        assert.equal(m.vertices[i+8],3);
      }
      total++;
    }
  }
  assert.equal(total,56);
});

test('the authored mesh classifier preserves every original Pack 3 vertex byte',()=>{
  const digest=createHash('sha256');
  for(const asset of PACK3_BUILDER_SYMBOLS)for(const yaw of [0,1,2,3]){
    const {vertices}=meshPack3PhysicalAsset(asset,yaw,true);
    digest.update(Buffer.from(vertices.buffer,vertices.byteOffset,vertices.byteLength));
  }
  assert.equal(digest.digest('hex'),'b6777129300f3c6529ab40005174907184de726048c24fa2d6a2ea70e39e549f');
});

test('builder facade places rotated physical block, picks its surface and keeps an empty legacy save unchanged',()=>{
  const saved=new VoxelWorld(179).save(),w=empty(),runtime=createPack3RuntimeStage(w,{worldId:'village-preview'});
  assert.equal(runtime.placeMany([{at:[1,12,1],asset:'pack3:069',orientation:'east'}]),1);
  assert.equal(runtime.get([1,12,1]).id,116);
  assert.equal(runtime.get([1,12,1]).yaw,1);
  assert.ok(runtime.readShape(1,12,1).boxes.length>1);
  // Aim through the rotated wall's *solid base* (not its open arrow slit).
  const hit=runtime.target([1.5,12.1,-2],[0,0,1],6);
  assert.deepEqual(hit?.cell,[1,12,1]);
  assert.equal(runtime.size(),1);
  assert.equal(runtime.liveGameRegistered,false);
  assert.equal(PACK3_RUNTIME_LIVE,false);
  assert.deepEqual(new VoxelWorld(179).save(),saved);
});

test('real shaped collision differs from the full-cube placeholder for an arched or slit opening',()=>{
  const rt=createPack3RuntimeStage(empty());
  rt.placeMany([{at:[0,10,0],asset:'pack3:069',orientation:0}]);
  const voidBody=[.45,10.45,.35,.55,10.70,.65];
  const pierBody=[.16,10.45,.35,.25,10.70,.65];
  assert.equal(rt.playerFits(voidBody).fits,true,'slit should be empty');
  assert.equal(rt.playerFits(pierBody).fits,false,'stone pier must be solid');
  assert.equal(rt.playerFits(voidBody,{overlayOnly:true}).fits,true);
  assert.equal(rt.playerFits(pierBody,{overlayOnly:true}).fits,false);
});

test('body fit reads native terrain once per sampled cell',()=>{
  const reads=[];
  const runtime=createPack3RuntimeStage({...empty(),get(x,y,z){
    reads.push([x,y,z]);
    return y===10?BLOCK.AIR:BLOCK.STONE;
  }});
  const fit=runtime.playerFits([.2,10.8,.2,.8,11.1,.8]);
  assert.equal(fit.fits,false);
  assert.deepEqual(fit.cell,[0,11,0]);
  assert.deepEqual(reads,[[0,10,0],[0,11,0]]);
});

test('distant construction keeps generated slate solid and Veil grass passable',()=>{
  const world={...empty(),get(x,y,z){
    if(z!==0)return BLOCK.AIR;
    if(x===0&&y===6)return ENVIRONMENT_GROUND.slate;
    if(x===0&&y===7)return VEILREACH_GRASS_ID;
    if(x===1&&y===7)return 99999;
    return BLOCK.AIR;
  }};
  const contact=7-1e-6;
  assert.equal(collides(world,.5,contact,.5),false);
  const runtime=createPack3RuntimeStage(world);
  world.pack3Runtime=runtime;
  runtime.placeMany([{at:[16,7,0],asset:'pack3:023'}]);
  // A distant foundation adds a Pack 3 overlay without changing local terrain contact.
  assert.equal(collides(world,.5,contact,.5),false);
  assert.equal(collides(world,.5,contact-.04,.5),true);
  assert.equal(collides(world,.5,7,.5),false);
  const contactBody=[.22,contact,.22,.78,contact+1.78,.78];
  assert.deepEqual(runtime.playerFits(contactBody),{fits:false,cell:[0,6,0],box:[0,6,0,1,7,1]});
  assert.equal(runtime.playerFits(contactBody,{overlayOnly:true}).fits,true);
  assert.deepEqual(runtime.target([.5,6.5,-2],[0,0,1])?.cell,[0,6,0]);
  assert.deepEqual(runtime.target([.31,7.2,-2],[0,0,1])?.cell,[0,7,0]);
  assert.throws(()=>runtime.readShape(1,7,0),/Unknown live block identity/);
});

test('construction plan is atomic and never overwrites existing player saves or world edit cells',()=>{
  const w=empty();w.edits.set('3,10,3',0);
  const rt=createPack3RuntimeStage(w,{maxCells:3});
  assert.throws(()=>rt.placeMany([{at:[0,10,0],asset:'pack3:023'},{at:[3,10,3],asset:'pack3:027'}]),/Occupied/);
  assert.equal(rt.size(),0);
  assert.throws(()=>rt.placeMany([{at:[1,10,1],asset:'pack3:023'},{at:[1,10,1],asset:'pack3:027'}]),/Duplicate/);
  assert.equal(rt.size(),0);
  assert.equal(rt.placeMany([{at:[0,10,0],asset:'pack3:023'}]),1);
  assert.throws(()=>rt.placeMany([{at:[0,10,0],asset:'pack3:024'}]),/Occupied/);
  assert.equal(rt.get([0,10,0]).id,109);
  assert.equal(rt.remove([0,10,0]),true);
  assert.equal(rt.size(),0);
});

test('4-turn orientation persists independently of unchanged schema-1 world edits',()=>{
  const w=empty(19);w.edits.set('99,10,99',BLOCK.STONE);
  const rt=createPack3RuntimeStage(w,{worldId:'town:02'});
  rt.placeMany([{at:[-1,10,2],asset:'pack3:027',orientation:'west'},
                {at:[1,11,2],asset:'pack3:077',orientation:'east'}]);
  const raw=rt.serialize(),doc=JSON.parse(raw);
  assert.equal(doc.format,PACK3_RUNTIME_FORMAT);
  assert.deepEqual(doc.entries.map(x=>x.orientation),[3,1]);
  const next=createPack3RuntimeStage(w,{worldId:'town:02'});
  assert.equal(next.restore(raw),2);
  assert.deepEqual(next.entries(),rt.entries());
  assert.equal(w.edits.get('99,10,99'),BLOCK.STONE);
  assert.throws(()=>createPack3RuntimeStage(empty(21),{worldId:'town:02'}).restore(raw),/Foreign/);
  assert.throws(()=>createPack3RuntimeStage(w,{worldId:'another'}).restore(raw),/Foreign/);
});

test('mesh emissions preserve actual shaped geometry, chunk ownership and nine-float shader format',()=>{
  const rt=createPack3RuntimeStage(empty());
  rt.placeMany([{at:[16,10,0],asset:'pack3:027',orientation:2},
                {at:[16,-8,0],asset:'pack3:076',orientation:0}]);
  const surface=rt.chunkMesh(1,0,0),depth=rt.chunkMesh(1,0,-1);
  assert.ok(surface.length>0&&depth.length>0);
  assert.equal(surface.length%9,0);
  assert.equal(depth.length%9,0);
  assert.equal(rt.chunkMesh(0,0,0).length,0);
  for(let i=0;i<surface.length;i+=9){
    assert.ok(surface[i]>=16&&surface[i]<=17);
    assert.ok(surface[i+1]>=10&&surface[i+1]<=11);
  }
});

test('failing validation never spills into legacy save schema or claims live deployment',()=>{
  const w=new VoxelWorld(179),before=JSON.stringify(w.save());
  const rt=createPack3RuntimeStage(w);
  assert.throws(()=>rt.placeMany([{at:[0,300,0],asset:'pack3:023'}]),RangeError);
  assert.throws(()=>rt.placeMany([{at:[0,16,0],asset:'pack3:023',orientation:3}]),RangeError);
  assert.throws(()=>rt.restore('malformed'),TypeError);
  assert.equal(JSON.stringify(w.save()),before);
  assert.equal(rt.size(),0);
});

test('shared authored roof corners retain source winding, color, and interpolated UV coordinates',()=>{
  const packedVertices={
    'pack3:023':[82,78,82,78], 'pack3:024':[70,60,70,60],
    'pack3:025':[64,62,64,62], 'pack3:026':[100,84,100,84],
  };
  for(const symbol of ['pack3:023','pack3:024','pack3:025','pack3:026'])for(const turn of [0,1,2,3]){
    const original=meshPack3PhysicalAsset(symbol,turn,true).vertices;
    const {vertices,indices}=compactPack3Surface(original);
    assert.equal(indices.length,original.length/9);
    assert.equal(vertices.length/9,packedVertices[symbol][turn]);
    for(let index=0;index<indices.length;index+=3){
      const face=indices[index+2]*9;
      const material=vertices[face+8];
      assert.equal(Math.floor(material),COMPACT_PACK3_ROOF_MATERIAL);
      const axes=(material-COMPACT_PACK3_ROOF_MATERIAL)*32;
      const uAxis=axes%3,vAxis=Math.floor(axes/3)%3,corner=Math.floor(axes/9);
      const before=[0,1,2].map(offset=>[...original.subarray((index+offset)*9,(index+offset+1)*9)]);
      const recovered=[0,1,2].map(offset=>{
        const vertex=indices[index+offset]*9;
        const [x,y,z]=vertices.subarray(vertex,vertex+3);
        const u=corner+(vertices[vertex+uAxis]-vertices[face+uAxis])/vertices[face+6];
        const v=corner+(vertices[vertex+vAxis]-vertices[face+vAxis])/vertices[face+7];
        return [x,y,z,...vertices.subarray(face+3,face+6),u,v,3];
      });
      assert.ok(before.some((_,start)=>recovered.every((vertex,offset)=>vertex.every((value,field)=>
        Math.abs(value-before[(start+offset)%3][field])<1e-6))));
    }
  }
});

test('civic and standard roofs compact within the inherited vertex, triangle and byte budgets',()=>{
  const cells=Array.from({length:80},(_,index)=>({at:[index%16,18,Math.floor(index/16)],asset:'pack3:024',orientation:0}));
  const unindexed=createPack3RuntimeStage(empty());
  assert.throws(()=>unindexed.placeMany(cells),/Pack 3 physical chunk GPU budget exceeded/);
  assert.equal(unindexed.size(),0);
  const standard=createPack3RuntimeStage(empty(),{allowIndexed:true});
  assert.equal(standard.placeMany(cells),80);
  assert.ok(JSON.parse(standard.serialize()).entries.every(cell=>cell.authoredRoof===undefined));
  const live=createPack3RuntimeStage(empty(),{allowIndexed:true});
  const authored=cells.map(cell=>({...cell,authoredRoof:true}));
  assert.equal(live.placeMany(authored,{allowAuthoredRoofs:true}),80);
  const mesh=composeTerrainMesh(new Float32Array(),live,new Float32Array(),null,0,0,0);
  assert.deepEqual(standard.compactChunkMesh(0,0),mesh);
  assert.equal(mesh.indices.length,80*meshPack3PhysicalAsset('pack3:024').vertexCount);
  assert.ok(mesh.indices.length<=24000 && mesh.vertices.length/9<=12000);
  assert.ok(mesh.vertices.byteLength+mesh.indices.byteLength<=12000*36);
  const raw=live.serialize();
  const recovered=createPack3RuntimeStage(empty(),{allowIndexed:true});
  assert.equal(recovered.restore(raw),80);
  assert.deepEqual(recovered.compactChunkMesh(0,0),mesh);
  const additional=Array.from({length:16},(_,index)=>({at:[index,18,5],asset:'pack3:024',orientation:0,authoredRoof:true}));
  assert.equal(recovered.placeMany(additional,{allowAuthoredRoofs:true}),16);
  const fan=recovered.compactChunkMesh(0,0);
  assert.equal(fan.fanIndexOffset,0);
  assert.ok(fan.indices.length<=24000&&fan.vertices.length/9<=12000);
  assert.ok(fan.vertices.byteLength+fan.indices.byteLength<=12000*36);
  const fanSave=recovered.serialize();
  const over=Array.from({length:32},(_,index)=>({at:[index%16,18,6+Math.floor(index/16)],asset:'pack3:024',orientation:0,authoredRoof:true}));
  assert.throws(()=>recovered.placeMany(over,{allowAuthoredRoofs:true}),/Pack 3 physical chunk GPU budget exceeded/);
  assert.equal(recovered.serialize(),fanSave);
});

test('literal roof art and pigment share the original interpolated coordinates',()=>{
  const fragment=withCompactPack3RoofSampling(`void main(){
    vec2 vUv=vTextureUv;
    float near=veilreachArtFilter(vTextureUv);
  }`);
  assert.match(fragment,/roofArtUv=vTextureUv;[\s\S]*if\(compactRoof\)\{/);
  assert.match(fragment,/if\(compactRoof&&vRoofAxes==20\)\{[\s\S]*roofArtUv=vec2\(vRoofUvChannels/);
  assert.match(fragment,/vUv=roofArtUv;\s*}else if\(compactRoof\)\{/);
  assert.match(fragment,/vec3 relative=vSkyWorld-vRoofAnchor;/);
  assert.match(fragment,/roofArtUv=vec2\(corner\)\+vec2\(relative\[uAxis\],relative\[vAxis\]\)\/vRoofFaceSize;/);
  assert.match(fragment,/vUv=clamp\(roofArtUv,vec2\(0\),vec2\(1\)\);\s*}\s*float near=veilreachArtFilter\(roofArtUv\);/);
});

test('compact roof edge extrapolation retains the original pigment hash cells',()=>{
  // Native projection of the authenticated upper fixture at framebuffer
  // [190, 21]. Both interpolants fall slightly outside the authored face.
  const source=-0.00011288053792668507, compact=-0.00011301040649414062;
  const hashCells=uv=>[4,11,14].map(scale=>Math.floor(Math.fround(uv*scale)));
  assert.deepEqual(hashCells(source),[-1,-1,-1]);
  assert.deepEqual(hashCells(compact),hashCells(source));
  assert.deepEqual(hashCells(Math.max(0,compact)),[0,0,0]);
});

test('camera-relative roof coordinates retain the source art cell at an upper hash boundary',()=>{
  // The authenticated upper clay fixture has a material edge of length .15625
  // at y=52.125. The shader's source art hashes floor(vUv * 14.0).
  const float=Math.fround, anchor=52.125, size=.15625, eye=float(54.56857142857143);
  const sample=anchor+size*(1/14-3e-7), cell=uv=>Math.floor(float(uv*14));
  const source=cell(float((sample-anchor)/size));
  const world=cell(float(float(float(sample)-anchor)/size));
  const relative=cell(float(float(float(sample-eye)-float(anchor-eye))/size));
  assert.deepEqual([source,world,relative],[0,1,0]);
});

test('touching roof bases drop only concealed faces within a section and retain their collision on restore',()=>{
  const cells=Array.from({length:84},(_,index)=>({at:[index%16,18,Math.floor(index/16)],asset:'pack3:024',orientation:0}));
  const stage=createPack3RuntimeStage(empty(),{allowIndexed:true});
  const original=84*meshPack3PhysicalAsset('pack3:024').vertexCount;
  assert.ok(original>24000);
  assert.equal(stage.placeMany(cells),84);
  const compact=stage.compactChunkMesh(0,0,0);
  assert.ok(compact.indices.length<original&&compact.indices.length<=24000);
  assert.ok(compact.vertices.length/9<=12000&&compact.vertices.byteLength+compact.indices.byteLength<=12000*36);
  const reopened=createPack3RuntimeStage(empty(),{allowIndexed:true});
  assert.equal(reopened.restore(stage.serialize()),84);
  assert.deepEqual(reopened.compactChunkMesh(0,0,0),compact);
  assert.deepEqual(reopened.readShape(...cells[0].at),stage.readShape(...cells[0].at));
  assert.ok(reopened.target([.5,19,.5],[0,-1,0]).cell.every((coordinate,axis)=>coordinate===cells[0].at[axis]));
});
