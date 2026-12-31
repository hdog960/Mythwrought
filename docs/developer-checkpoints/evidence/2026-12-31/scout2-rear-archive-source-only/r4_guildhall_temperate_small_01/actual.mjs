import {stepPlayer} from './src/physics.mjs';
import{collides}from'./src/voxel.mjs';
import{buildReviewedHearthOverlay}from'./src/civilization/reviewed-hearth-overlay.mjs';
import {placeVillageTrade} from './src/civilization/trade-materializer.mjs';
import{placeHouse}from'./src/civilization/hearth-materializer.mjs';
import{originalModuleStaticPlacements}from'./src/civilization/settlement-materializer.mjs';
import{sourceLocalFixtureMount}from'./src/civilization/combined-source-local-registry.mjs';
import{inspectOriginalBlacksmithWorkplace}from'./src/civilization/original-blacksmith-workplace.mjs';
import{familyForgeForId}from'./src/civilization/original-blacksmith-family-candidates.mjs';
import{pack2WorldVertices,pack2RayHit,pack2ShapeOf,pack2BodyIntersects}from'./src/pack2-integration.mjs';
import{UPPER_MIN_Y}from'./src/world-height.mjs';

import{raycastShapes}from'./src/voxel-shape-interactions.mjs';
import{CHUNK_SIZE}from'./src/voxel.mjs';
import{runtimeSectionForY}from'./src/world-height.mjs';

import fs from'node:fs';
import assert from'node:assert/strict';
import{createHash}from'node:crypto';
import{execFileSync}from'node:child_process';
import{FourRegionWorld,fourRegionProfile,restoreFourRegionWorld}from'./src/manual-biomes/profile-world.mjs';
import{saveWorldSafe,saveFingerprint}from'./src/persistence.mjs';
import{villagePlacementSaveKeys}from'./src/civilization/placement-save-repair.mjs';
import{prepareManual14Expansion,manual14ExpandedKeys,openManual14ExpandedStore}from'./src/builder-assets/manual14-expanded-store.mjs';
import{resolveOriginalManual14Construction}from'./src/civilization/manual14-expanded-world.mjs';
import{fingerprintManual14Rows}from'./src/builder-assets/manual14-expanded-documents.mjs';
import{openManual14ConstructionWorldStorage}from'./src/civilization/manual14-construction-world-storage.mjs';
import{mountSettlementConstruction}from'./src/civilization/settlement-materializer.mjs';
import{loadPack2LiveWorld,savePack2LiveWorldWithRebuild,readPack2SaveGeneration}from'./src/pack2-world.mjs';
import{createPack3LiveBridge}from'./src/builder-assets/pack3-live.mjs';
import{withVerifiedClearance}from'./src/civilization/settlement-fit.mjs';
import{resolveHearthCell}from'./src/civilization/hearth-materializer.mjs';
import{inventoryWorktableOverrides}from'./src/civilization/reviewed-hearth-overlay.mjs';
import{inventoryInspectionFor}from'./src/civilization/original-inventory-inspection.mjs';
import{fittedBearingRuntime as fit}from'./src/civilization/fitted-bearing-runtime.mjs';
import{meshManual14Chunk,manual14ChunkKey}from'./src/builder-assets/manual14-mesh.mjs';
import{BLOCK}from'./src/voxel.mjs';
import{traverseRetainedDescent as travel}from'./src/living-underworld/retained-switchback-descent-route.mjs';

import {openStructuralIntake} from './src/civilization/fitted-yard-source.mjs'
import {openUnifiedBuildingCatalog} from './src/building-pool/unified/catalog.mjs'
import {physical,read,hash,desk,boxes as stockGeometry} from './base.mjs'

import {biome130Block} from './src/biome130-registry.mjs'
export async function actual({s:x,layers:session,p,source,bp,contract,to,doorCells,r,origin,id,mode}){
const fp=p,eq=assert.deepStrictEqual,roof=r.filter(t=>t.asset.startsWith('pack3:')),player=[50,42,50];
for(const t of r){
 const a=to(t.at)
 if(t.asset==='live:wood')eq(x.world.get(...a),BLOCK.WOOD)
 else if(t.asset==='live:stone')eq(x.world.get(...a),BLOCK.STONE)
 else if(t.asset.startsWith('biome130:'))eq(x.world.get(...a),biome130Block(t.asset).blockId)
 else if(t.asset.startsWith('pack3:')){const row=x.world.pack3Runtime.get(a);eq(row.asset,t.asset);eq(row.yaw,0)}
 else if(/^pack[14]:/.test(t.asset)){let row=session.manual14.layer.get(a);eq(row.asset,t.asset);eq(row.orientation,resolveHearthCell(t).orientation)}
 else if(t.asset.startsWith('pack2:'))eq(x.world.getPack2State(...a).id,resolveHearthCell(t).numericId)
 else throw Error(t.asset)
}
const sites=new Map(p.sites.map(u=>[u.at.join(),u.parts]))
const contacts={}
for(const k of ['visible','collision']){
 const t=physical(r,k,sites);eq(t.missing.length,0);contacts[k]={parts:t.parts,rooted:t.rooted,geometry:t.geometry,links:t.links}
}
const layer=session.manual14.layer;
eq(layer.size(),p.manualRows);
eq(x.world.pack3Runtime.size(),roof.length);
eq(x.world.get(...player),61);
let parts=0;
const boxes=[],witnesses=[],meshes=new Map(),vertexKey=(x,y,z)=>[x,y,z].map(v=>Math.round(v*1000)).join(),makeVertices=arrays=>{const set=new Set();
for(const [arr,stride]of arrays){if(!arr)continue;
for(let i=0;
i<arr.length;
i+=stride)set.add(vertexKey(arr[i],arr[i+1],arr[i+2]));
}return set;
};

for(const f of fp.sites){const a=to(f.at),manual=/^pack[14]:/.test(f.stock.asset);
let ps,stockBoxes,rayFn,verts,shape;

 if(f.stock.asset.startsWith('pack3:')||f.stock.asset.startsWith('biome130:')){
const runtime=x.world.pack3Runtime;
ps=fit.worldParts(x.world,a,f.stock.asset);
stockBoxes=stockGeometry(f.stock,'collision');
if(f.stock.asset.startsWith('pack3:'))eq(runtime.readShape(...a).boxes,[...stockBoxes,...f.parts]);else eq(fit.biomeParts(x.world,a),ps);
rayFn=(eye,dir)=>runtime.target(eye,dir,.006);
const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];
verts=meshes.get(key.join());
if(!verts){const mesh=meshManual14Chunk(layer,...key);verts=makeVertices([[mesh.opaque,9],[mesh.transparent,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);meshes.set(key.join(),verts)}
}
else if(manual){const row=layer.get(a);
assert(row?.fittedParts?.length===f.parts.length);
ps=row.fittedParts;
stockBoxes=row.fittedStockShape.selectionBoxes;
eq(row.shape.collisionBoxes.slice(-f.parts.length),f.parts);
eq(row.shape.selectionBoxes.slice(-f.parts.length),f.parts);
eq(row.shape.visibleBoxes.slice(-f.parts.length),f.parts);
rayFn=(eye,dir)=>layer.target(eye,dir,.006);
const key=[Math.floor(a[0]/CHUNK_SIZE),Math.floor(a[2]/CHUNK_SIZE),runtimeSectionForY(a[1])];
verts=meshes.get(key.join());
if(!verts){const mesh=meshManual14Chunk(layer,...key);
verts=makeVertices([[mesh.opaque,9],[mesh.transparent,9],[mesh.indexedOpaque?.vertices,9],[mesh.packedOpaque?.vertices,8],[mesh.indexedTransparent?.vertices,9]]);
meshes.set(key.join(),verts);
}}
 else if(f.stock.asset.startsWith('pack2:')){const state=x.world.getPack2State(...a);
assert(state);
ps=fit.pack2Parts(state,a);
stockBoxes=pack2ShapeOf(state.id,state).boxes;
rayFn=(eye,dir)=>{const h=pack2RayHit(state.id,state,eye,dir,a,.006);
return h?{...h,cell:a}:null};
verts=makeVertices([[pack2WorldVertices(state.id,state,a),9]]);
}
 else if(f.stock.asset.startsWith('pack5:')){const state=x.world.pack5Layer.cell(a);
assert(state);
ps=fit.worldParts(x.world,a,state.symbolicId);
shape=resolveHearthCell(f.stock);
stockBoxes=['curio-arcade-stack','festival-curio-stack'].includes(f.stock.variant)?stockGeometry(f.stock,'visible'):shape.selectionBoxes;
rayFn=(eye,dir)=>x.world.pack5Layer.raycast(eye,dir,.006);
const mesh=x.world.pack5Layer.meshAt(a);
assert(mesh);
verts=makeVertices([[mesh.positions,3]]);
if(f.seat==='desk'){
 eq(fit.seat(x.world,a,state.symbolicId),'desk');
 for(const b of desk(f.stock,'visible').slice(6,13)){
  const corner=a.map((v,j)=>v+b[j]);assert(verts.has(vertexKey(...corner)),'Desk vertex '+corner);
  const c=a.map((v,i)=>v+(b[i]+b[i+3])/2);c[1]=a[1]+b[1]+.0003;if(b[2]===.27)c[2]=a[2]+.285;
  assert(x.world.pack5Collision([...c.map(n=>n-.0001),...c.map(n=>n+.0001)]));
  const ray=rayFn([a[0]+b[0]-.002,c[1],c[2]],[1,0,0]);assert(ray&&ray.cell.join()===a.join()&&Math.abs(ray.distance-.002)<1e-6,'Desk ray '+JSON.stringify([b,ray]));
 }
}

}
 else throw Error('Unsupported fitted owner '+f.stock.asset);

 assert(ps?.length===f.parts.length);
eq(ps.map(x=>x.box),f.parts);
eq(ps.map(x=>x.material),f.material);
assert(fit.reserved(x.world,...a));
parts+=f.parts.length;
boxes.push({at:a,parts:f.parts});
for(const b of f.parts){const c=a.map((v,i)=>v+(b[i]+b[i+3])/2),body=[...c.map(v=>v-.0001),...c.map(v=>v+.0001)];
assert(f.stock.asset.startsWith('biome130:')?!x.world.pack3Runtime.playerFits(body).fits:f.stock.asset.startsWith("pack3:")?!x.world.pack3Runtime.playerFits(body,{overlayOnly:true}).fits:manual?x.world.manual14Collision(body):f.stock.asset.startsWith("pack5:")?x.world.pack5Collision(body):pack2BodyIntersects(x.world.getPack2State(...a).id,x.world.getPack2State(...a),a,{x:c[0],z:c[2],feet:c[1]-.0001,radius:.0001,height:.0002}),"Missing actual fitted body collision "+a);
let witness=null;probe:
for(const axis of [0,2,1])for(const sign of [1,-1])for(const spread of (f.stock.asset.startsWith('biome130:')?(p.biome==='snow'?[.01,.99,.07,.93,.5]:[.01,.99,.07,.93,.5,.25,.75,.15,.85,.32,.68]):[.01,.99,.25,.5,.75])){const point=b.slice(0,3).map((v,i)=>v+(b[i+3]-v)*spread),face=sign===1?b[axis]:b[axis+3];
point[axis]=face-sign*.003;
if(point.some(v=>v<0||v>1))continue;
const eye=point.map((v,i)=>a[i]+v),dir=[0,0,0];
dir[axis]=sign;
const h=rayFn(eye,dir),stock=stockBoxes.map(box=>raycastShapes(eye,dir,(x,y,z)=>[x,y,z].join()===a.join()?{boxes:[box]}:null,.006)).filter(Boolean).sort((a,b)=>a.distance-b.distance)[0];
if(h&&h.cell.join()===a.join()&&Math.abs(h.distance-.003)<1e-6&&(!stock||stock.distance>h.distance+.0005)){witness={eye,dir,distance:h.distance,stockDistance:stock?.distance??null};
break probe;
}}assert(witness,'No actual fitted pad-distinct stock selection ray '+a.join()+' '+JSON.stringify(b));
for(let i=0;
i<8;
i++){const corner=a.map((v,k)=>v+b[k+3*((i>>k)&1)]);
assert(verts.has(vertexKey(...corner)),'Missing actual composed fitted vertex '+corner.join());
}witnesses.push({at:a,box:b,owner:f.stock.asset,ray:witness,visibleCorners:8});
}}
return {parts,sites:boxes.length,distinctRays:witnesses.length,rayHash:hash(witnesses),meshCorners:witnesses.length*8,contacts,doorCells:doorCells.length}
}
