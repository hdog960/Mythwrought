import {fitExactMarketLegs} from '../civilization/scout3-market-existing-legs.mjs';
import {adaptSeatedPack5Descriptor} from './seated-stock-descriptor.mjs';
import {fittedBearingRuntime as fitted} from '../civilization/fitted-bearing-runtime.mjs';
import {graniteglowFixtureParts,graniteglowFixtureRows,graniteglowReserved} from '../civilization/graniteglow-seat-source.mjs';
import {moonwovenJoint,towerStructure} from './moonwoven-tower.mjs';
import {biome130Block} from '../biome130-registry.mjs';
import {markMobSourceMutation} from '../mobs/source-edit-epoch.mjs';
/**
 * Opt-in builder construction layer for the 18 REAL physical Pack 5 families.
 * No VoxelWorld.set(), no legacy ID allocation, no localStorage writes.
 * Hosts may render the returned meshes and persist the VERSIONED SIDECAR
 * separately. Until host renderer/input wiring is reviewed, this is NOT
 * the playable game's registered Build palette.
 */
import {BLOCK,raycast as raycastLegacy} from '../voxel.mjs';
import {WORLD_MIN_Y,WORLD_MAX_Y} from '../depth.mjs';
import {PHYSICAL_MAX_Y,UPPER_MIN_Y} from '../world-height.mjs';
import {pack2ShapeOf} from '../pack2-integration.mjs';
import {buildPack5UpperSections,pack5UpperMesh,Pack5UpperIndex} from './upper-sections.mjs';
import {makePack5Fixture,orientedParts,rotateCellOffset,pack5FloorSupports} from '../block-packs/pack-5/fixture.mjs';
import {PACK5_BUILDER_FAMILIES,PACK5_BUILDER_CATALOG,resolvePack5BuilderAsset} from './catalog.mjs';

export const PACK5_BUILDER_SIDECAR='mythwrought.pack5.builder-layer.v1';
export const PACK5_BUILDER_MAX_INSTANCES=4096;
const validCell=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isSafeInteger);
const cellKey=v=>v.join(',');
const offset=(a,b)=>a.map((n,i)=>n+b[i]);
const within=(cell)=>validCell(cell)&&cell[1]>=WORLD_MIN_Y&&cell[1]<=WORLD_MAX_Y;
const overlap=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
const worldBox=(box,cell)=>box.map((v,i)=>v+cell[i%3]);
const pack2PlankId=59;
const fullCell=[0,0,0,1,1,1];
const fullCollision=boxes=>boxes.some(box=>box.length===fullCell.length&&box.every((value,index)=>value===fullCell[index]));
function seatedDescriptor(world,cell,record,descriptor){const kind=fitted.seat(world,cell,record.symbolicId);if(!kind)return fitExactMarketLegs(world,record.anchor,record.rotation,descriptor);if(record.rotation!==0||record.anchor.some((v,i)=>v!==cell[i])||descriptor.parts.length!==1)throw Error('Wrong seated Pack5 fixture owner');return adaptSeatedPack5Descriptor(record,descriptor,kind);}
export const PACK5_FIRED_BRICK='pack5:080';
function firedBrickBackingAt(fixture,cell){
  const record=fixture.cell(cell);
  if(record?.symbolicId!==PACK5_FIRED_BRICK)return false;
  const {descriptor}=resolvePack5BuilderAsset(record.symbolicId,record.variant);
  return descriptor.attachment==='none'&&orientedParts(descriptor,record.rotation).some(part=>
    offset(record.anchor,part.cell).every((coordinate,axis)=>coordinate===cell[axis])&&fullCollision(part.collisionBoxes));
}

const sandstoneFloorId='pack5:081',sandstoneFloorVariant='moonwoven-glaze-sandstone-backed';
const isSandstoneFloor=(symbolicId,variant)=>symbolicId===sandstoneFloorId&&variant===sandstoneFloorVariant;
function actualWindSandstone(world,cell){
 const source=biome130Block('biome130:006');
 return world.get(...cell)===source.blockId&&source.solid===true&&fullCollision(source.boxes);
}
const structures=new WeakMap();
function towerSeat(fixture,world,at){
  return structures.get(fixture)?.seats.has(cellKey(at))&&world.get(at[0],at[1]-1,at[2])===BLOCK.STONE;
}
function structuralFloorBackingAt(fixture,world,cell){
 const row=fixture.cell(cell);
 if(!row||!isSandstoneFloor(row.symbolicId,row.variant)||cellKey(row.anchor)!==cellKey(cell)||
    !(towerSeat(fixture,world,cell)||fitted.stoneAt(world,[cell[0],cell[1]-1,cell[2]])||actualWindSandstone(world,[cell[0],cell[1]-1,cell[2]])))return false;
 const {descriptor}=resolvePack5BuilderAsset(row.symbolicId,row.variant);
 return descriptor.attachment==='floor'&&descriptor.parts.length===1&&fullCollision(descriptor.parts[0].collisionBoxes);
}
const coupledBackingRow=row=>row?.[3]===PACK5_FIRED_BRICK||isSandstoneFloor(row?.[3],row?.[5]);
function attachmentCells(descriptor,anchor,rotation,parts){
  if(descriptor.attachment==='floor')return pack5FloorSupports(descriptor,rotation,anchor);
  if(descriptor.attachment==='ceiling')return [offset(anchor,[0,1,0])];
  if(descriptor.attachment==='wall')return [offset(anchor,rotateCellOffset([0,0,-1],rotation))];
  return [];
}
// Exact ray/AABB math matches the canonical Pack 5 fixture; only discovery
// changes, from scanning ALL furnishings to probing nearby occupied cells.
function hitBox(origin,unit,box){
  let lo=-Infinity,hi=Infinity;
  for(let i=0;i<3;i++){
    const d=unit[i];
    if(Math.abs(d)<1e-12){
      if(origin[i]<box[i]||origin[i]>box[i+3])return null;
      continue;
    }
    const a=(box[i]-origin[i])/d,b=(box[i+3]-origin[i])/d;
    lo=Math.max(lo,Math.min(a,b));
    hi=Math.min(hi,Math.max(a,b));
    if(hi<lo)return null;
  }
  return hi<0?null:Math.max(0,lo);
}
function checkBox(box){
  if(!Array.isArray(box)||box.length!==6||!box.every(Number.isFinite)||
     box.slice(0,3).some((x,i)=>x>=box[i+3]))throw Error('Invalid physical bounds');
}

/** A host supplies the REAL read-only voxel world. */
export function createPack5ConstructionLayer(world,{upperRebuild=null}={}){
  if(!world||typeof world.get!=='function'||!Number.isSafeInteger(world.seed))
    throw Error('Builder layer requires a seeded, readable voxel world');
  const seed=world.seed;
  const fitMarketLeg=(a,r,d)=>fitExactMarketLegs(world,a,r,d);
  let fixture=makePack5Fixture(PACK5_BUILDER_FAMILIES,fitMarketLeg),upperIndex=new Pack5UpperIndex(),upperRevision=0;
  // Lazily project exactly the backing cells of the currently visible fixture.
  // Invalidate before an upper callback can observe a mutation, and again if
  // it rolls back. Restore callbacks still see the old fixture until its swap.
  let backingCells=null, mounting=null;
  let desertRevision=0;
  const fixtureChanged=()=>{backingCells=null;desertRevision++;markMobSourceMutation(world);};
  const upperEnabled=typeof upperRebuild==='function';
  const withinHost=cell=>validCell(cell)&&cell[1]>=WORLD_MIN_Y&&cell[1]<=(upperEnabled?PHYSICAL_MAX_Y:WORLD_MAX_Y);
  function publishUpper(next,affected=new Set([...upperIndex.keys(),...next.keys()])){
    if(affected.size)upperRebuild(next,affected);
    upperIndex=next;if(affected.size)upperRevision++;
  }
  // Both registered structural materials must fill the actual support cell.
  const supportSolid=cell=>{
    if(!withinHost(cell))return false;
    const masonry=world.manual14Layer?.get?.(cell);
    if(masonry?.sourcePack===1&&fullCollision(masonry.shape.collisionBoxes))return true;
    const id=world.get(...cell);
    if(!Number.isSafeInteger(id)||id<=BLOCK.AIR)return false;
    if(id<=BLOCK.DEEPSTONE)return true;
    if(id===pack2PlankId){
      const state=world.getPack2State?.(...cell);
      if(state?.id===id&&fullCollision(pack2ShapeOf(id,state).boxes))return true;
    }
    return typeof world.pack5StructuralSupport==='function'&&
      world.pack5StructuralSupport([...cell],id)===true;
  };
  // Collision against other registered shapes is the combined host's job.
  // Never accidentally turn a decorative registered plant into a full cube.
  const legacySolid=cell=>withinHost(cell)&&
    Number.isSafeInteger(world.get(...cell))&&
    world.get(...cell)>BLOCK.AIR&&world.get(...cell)<=BLOCK.DEEPSTONE;
  const supportsFor=(into,descriptor,anchor,rotation,parts)=>{
    const need=attachmentCells(descriptor,anchor,rotation,parts);
    if(need.some(cell=>world.ownsForgottenDepthsConstructionCell?.(...cell)))return false;
    const structure=structures.get(into);
    if(structure&&isSandstoneFloor(descriptor.symbolicId,descriptor.variant)&&structure.members.has(cellKey(anchor))){
      if(moonwovenJoint(into,descriptor.symbolicId,anchor,rotation,descriptor.variant))return true;
      const [p]=need;
      if(!p||need.length!==1||!withinHost(p))return false;
      const prior=into.cell(p);
      const supported=towerSeat(into,world,anchor)||structure.walls.has(cellKey(p))||
        structure.inset.has(cellKey(anchor))&&prior?.symbolicId===sandstoneFloorId&&prior.variant===sandstoneFloorVariant;
      if(supported)into.setSupport(p,true);
      return supported;
    }
    // The reviewed backed floor is a full real cube over its own sandstone, so a floor-standing fixture may rest on it.
    const supported=cell=>isSandstoneFloor(descriptor.symbolicId,descriptor.variant)?withinHost(cell)&&(actualWindSandstone(world,cell)||fitted.stoneAt(world,cell)):
      supportSolid(cell)||descriptor.attachment==='floor'&&structuralFloorBackingAt(into,world,cell);
    for(const cell of need)into.setSupport(cell,supported(cell));
    return need.every(supported);
  };
  const attempt=(into,id,anchor,rotation=0,variant=null,playerBox=null)=>{
    if(!validCell(anchor)||!Number.isInteger(rotation)||rotation<0||rotation>3)
      throw Error('Invalid Pack 5 placement coordinates or orientation');
    if(playerBox!==null)checkBox(playerBox);
    const asset=resolvePack5BuilderAsset(id,variant);
    const parts=orientedParts(asset.descriptor,rotation).map(p=>({
      ...p,cell:offset(anchor,p.cell)
    }));
    // Cross the new upper-section seams, but retain the separate historical
    // surface renderer: no mixed legacy/upper instance is admitted yet.
    if(parts.some(p=>(p.cell[1]>=UPPER_MIN_Y)!==(anchor[1]>=UPPER_MIN_Y)))return {ok:false,reason:'Pack5 instance crosses legacy renderer boundary'};
    const oldOwner=fitted.desertOwner(world);
    const exactRestoringOwner=into!==fixture&&parts.length===1&&parts[0].cell.every((v,i)=>v===anchor[i])&&((oldOwner&&id==='pack5:080'&&variant==='hearth-running-bond'&&rotation===0&&fitted.seat(world,anchor,id)==='brick')||fitted.exactAuthenticatedPack5RestoreOwner(world,anchor,id,rotation,variant));
    if(parts.some(p=>(fitted.reserved(world,...p.cell)&&!exactRestoringOwner)||!withinHost(p.cell)||world.ownsForgottenDepthsConstructionCell?.(...p.cell)||world.get(...p.cell)!==BLOCK.AIR||
      world.manual14Layer?.get?.(p.cell)||world.pack3Runtime?.get?.(p.cell)))
      return {ok:false,reason:'Legacy or cross-pack physical cell occupied or outside editable bounds'};
    if(playerBox&&parts.some(p=>p.collisionBoxes.some(b=>overlap(worldBox(b,p.cell),playerBox))))
      return {ok:false,reason:'Player collision'};
    if(!supportsFor(into,asset.descriptor,anchor,rotation,parts))
      return {ok:false,reason:'Missing world attachment'};
    return into.place(id,anchor,rotation,asset.variant);
  };
  const readRows=()=>{
    const rows=fixture.snapshot().entries;
    return rows.map(r=>Object.freeze({anchor:Object.freeze(r.slice(0,3)),symbolicId:r[3],
      rotation:r[4],variant:r[5]??null}));
  };
  const api={
    catalog:PACK5_BUILDER_CATALOG,
    get seed(){return seed;},
    get desertRevision(){return desertRevision;},
    count(){return fixture.count();},
    list(){return readRows();},
    sundriedPartition(){return fitted.sundriedPartition(world,api);},
    pageFitting(record){return fitted.pageFitting(world,record);},
    towerBearing(cell){return structures.get(fixture)?.walls.has(cellKey(cell))??false;},
    supportsLegacyCell(cell){
      if(!validCell(cell))throw Error('Invalid Pack 5 backing query');
      if(backingCells===null){
        const structure=structures.get(fixture),cells=new Set(structure?.walls);
        for(const row of readRows()){
          if(structure?.upper.has(cellKey(row.anchor)))continue;
          const {descriptor}=resolvePack5BuilderAsset(row.symbolicId,row.variant);
          const parts=orientedParts(descriptor,row.rotation).map(part=>({cell:offset(row.anchor,part.cell)}));
          for(const required of attachmentCells(descriptor,row.anchor,row.rotation,parts))
            cells.add(cellKey(required));
        }
        backingCells=cells;
      }
      return backingCells.has(cell[0]+','+cell[1]+','+cell[2]);
    },
    cell(cell){return fixture.cell(cell);},
    firedBrickBackingAt(cell){return firedBrickBackingAt(fixture,cell);},
    structuralFloorBackingAt(cell){return structuralFloorBackingAt(mounting??fixture,world,cell);},
    place(id,anchor,rotation=0,variant=null,{playerBox=null}={}){
      if(fixture.count()>=PACK5_BUILDER_MAX_INSTANCES)
        return {ok:false,reason:'Pack 5 builder instance budget reached'};
      const result=attempt(fixture,id,anchor,rotation,variant,playerBox);
      if(result.ok)fixtureChanged();
      if(result.ok&&anchor[1]>=UPPER_MIN_Y){
        try{const record=fixture.cell(anchor);const update=upperIndex.withAdded([...record.anchor,record.symbolicId,record.rotation,record.variant],null,fitMarketLeg);publishUpper(update.index,update.affected);}
        catch(error){fixture.remove(anchor);fixtureChanged();return {ok:false,reason:String(error.message||error)};}
      }
      return result;
    },
    remove(cell){
      if(fitted.reserved(world,...cell)||graniteglowReserved(world,cell)||structures.get(fixture)?.members.has(cellKey(cell)))return false;
      const record=fixture.cell(cell);if(!record)return false;
      if((firedBrickBackingAt(fixture,cell)||structuralFloorBackingAt(fixture,world,cell))&&world.manual14Layer?.supportsLegacyCell?.(cell))return false;
      if(structuralFloorBackingAt(fixture,world,cell)&&api.supportsLegacyCell(cell))return false;
      const prior=record.anchor[1]>=UPPER_MIN_Y?record:null;
      const removed=fixture.remove(cell);
      if(removed)fixtureChanged();
      if(removed&&prior){try{const update=upperIndex.withRemoved(prior.anchor);publishUpper(update.index,update.affected);}
        catch(error){const restored=attempt(fixture,prior.symbolicId,prior.anchor,prior.rotation,prior.variant);if(!restored.ok)throw Error('Pack5 removal rollback failed');fixtureChanged();return false;}}
      return removed;
    },
    upperOccupied:key=>upperIndex.has(key),get upperRevision(){return upperRevision;},
    upperMesh:key=>pack5UpperMesh(upperIndex,key),
    upperSection:key=>upperIndex.section(key),
    /** Shape-exact hit, with legacy solid-world occlusion checked first. */
    raycast(origin,direction,maxDistance=6){
      // For low density, retain the source-exact reference behavior.
      let hit;
      if(fixture.count()<=64||maxDistance>8){
        hit=fixture.raycast(origin,direction,maxDistance);
      }else{
        // Legacy ray semantics and validation remain unchanged.
        if(!Array.isArray(origin)||!Array.isArray(direction)||
          origin.length!==3||direction.length!==3||
          ![...origin,...direction,maxDistance].every(Number.isFinite)||
          maxDistance<0||direction.every(v=>v===0))
          throw Error('Invalid Pack 5 ray');
        const length=Math.hypot(...direction);
        if(!Number.isFinite(length)||length===0)throw Error('Invalid Pack 5 ray length');
        const unit=direction.map(v=>v/length);
        const end=origin.map((n,i)=>n+unit[i]*maxDistance);
        const min=origin.map((n,i)=>Math.floor(Math.min(n,end[i])-1e-8));
        const max=origin.map((n,i)=>Math.floor(Math.max(n,end[i])+1e-8));
        if([...min,...max].some(n=>!Number.isSafeInteger(n)))
          hit=fixture.raycast(origin,direction,maxDistance);
        else{
          hit=null;
          for(let x=min[0];x<=max[0];x++)
            for(let y=min[1];y<=max[1];y++)
              for(let z=min[2];z<=max[2];z++){
                const cell=[x,y,z],record=fixture.cell(cell);
                if(!record)continue;
                const {descriptor}=resolvePack5BuilderAsset(record.symbolicId,record.variant);
                for(const p of orientedParts(descriptor,record.rotation)){
                  const at=offset(record.anchor,p.cell);
                  if(at[0]!==x||at[1]!==y||at[2]!==z)continue;
                  for(const b of p.boxes){
                    const t=hitBox(origin,unit,worldBox(b,cell));
                    if(t!==null&&t<=maxDistance&&(!hit||t<hit.distance))
                      hit={symbolicId:record.symbolicId,anchor:[...record.anchor],
                        cell:[...cell],distance:t};
                  }
                }
              }
        }
      }
      for(const {cell,record,parts} of graniteglowFixtureRows(world)) {const length=Math.hypot(...direction),unit=direction.map(v=>v/length);for(const part of parts){const t=hitBox(origin,unit,worldBox(part.box,cell));if(t!==null&&t<=maxDistance&&(!hit||t<hit.distance))hit={symbolicId:record.symbolicId,anchor:[...record.anchor],cell:[...cell],distance:t};}}
      const unit=direction.map(v=>v/Math.hypot(...direction));
      const end=origin.map((n,i)=>n+unit[i]*maxDistance);
      for(const cell of fitted.worldCells(world,'pack5:')){
        const record=fixture.cell(cell);
        if(!record)throw Error('Missing fitted Pack5 owner');
        // Every exact kiln return is contained by its own cell, even after seating.
        // Preserve stock target ordering and inclusive contacts at integral boundaries.
        if(record.symbolicId==='pack5:080'&&fitted.courtyardKiln(world,cell)&&
           cell.some((v,i)=>v>Math.max(origin[i],end[i])+1e-8||v+1<Math.min(origin[i],end[i])-1e-8))continue;
        for(const p of [...(fitted.worldParts(world,cell,record.symbolicId)??[]),...(fitted.seat(world,cell,record.symbolicId)?seatedDescriptor(world,cell,record,resolvePack5BuilderAsset(record.symbolicId,record.variant).descriptor).parts[0].boxes.map(box=>({box})):[])]){const t=hitBox(origin,unit,worldBox(p.box,cell));if(t!==null&&t<=maxDistance&&(!hit||t<hit.distance))hit={symbolicId:record.symbolicId,anchor:[...record.anchor],cell:[...cell],distance:t};}}
      if(!hit)return null;
      const obstruction=raycastLegacy(world,origin,direction,maxDistance);
      return obstruction&&obstruction.distance<=hit.distance+1e-8?null:hit;
    },
    removeRay(origin,direction,maxDistance=6){
      const hit=api.raycast(origin,direction,maxDistance);
      return hit?api.remove(hit.cell):false;
    },
    // Spatial shape collision: do not scan every distant decoration on each
    // mobile physics substep. Inspect only occupied cells intersecting the box.
    collidesPack5(box){
      checkBox(box);
      if(box.slice(0,3).some((v,i)=>box[i+3]-v>8))
        throw Error('Pack 5 collision probe exceeds eight-cell budget');
      const eps=1e-7;
      for(let x=Math.floor(box[0]+eps);x<=Math.floor(box[3]-eps);x++)
        for(let y=Math.floor(box[1]+eps);y<=Math.floor(box[4]-eps);y++)
          for(let z=Math.floor(box[2]+eps);z<=Math.floor(box[5]-eps);z++){
            const cell=[x,y,z],record=fixture.cell(cell);
            if(!record)continue;
            const asset=resolvePack5BuilderAsset(record.symbolicId,record.variant);
            if(graniteglowFixtureParts(world,cell,record).some(p=>overlap(worldBox(p.box,cell),box))||(fitted.worldParts(world,cell,record.symbolicId)??[]).some(p=>overlap(worldBox(p.box,cell),box)))return true;
            for(const part of orientedParts(seatedDescriptor(world,cell,record,asset.descriptor),record.rotation)){
              const at=offset(record.anchor,part.cell);
              if(at[0]!==x||at[1]!==y||at[2]!==z)continue;
              if(part.collisionBoxes.some(b=>overlap(worldBox(b,cell),box)))return true;
            }
          }
      return false;
    },
    /** Collision against Pack 5 partial shapes AND legacy solid cubes. */
    collides(box){
      checkBox(box);
      if(fixture.collides(box)||fitted.worldCells(world,'pack5:').some(c=>{const r=fixture.cell(c);return r&&fitted.seat(world,c,r.symbolicId)==='desk'&&seatedDescriptor(world,c,r,resolvePack5BuilderAsset(r.symbolicId,r.variant).descriptor).parts[0].collisionBoxes.some(b=>overlap(worldBox(b,c),box));})||graniteglowFixtureRows(world).some(r=>r.parts.some(p=>overlap(worldBox(p.box,r.cell),box)))||fitted.worldCells(world,'pack5:').some(cell=>{const r=fixture.cell(cell);if(!r)throw Error('Missing fitted Pack5 owner');return (fitted.worldParts(world,cell,r.symbolicId)??[]).some(p=>overlap(worldBox(p.box,cell),box));}))return true;
      if(box.some((v,i)=>i<3&&box[i+3]-v>8))
        throw Error('Collision probe exceeds 8-voxel budget');
      const eps=1e-6;
      for(let x=Math.floor(box[0]+eps);x<=Math.floor(box[3]-eps);x++)
        for(let y=Math.floor(box[1]+eps);y<=Math.floor(box[4]-eps);y++)
          for(let z=Math.floor(box[2]+eps);z<=Math.floor(box[5]-eps);z++)
            if(legacySolid([x,y,z]))return true;
      return false;
    },
    /** Upload-ready authored triangle buffers for exactly one placed instance. */
    fittedExtraBytes(record){return fitted.snowExtras(world,record);},
    meshAt(cell){
      const record=fixture.cell(cell);
      if(!record)return null;
      const {descriptor,mesh}=resolvePack5BuilderAsset(record.symbolicId,record.variant);
      const extra=graniteglowFixtureParts(world,record.anchor,record);
      const scoped=extra.length?{...descriptor,parts:descriptor.parts.map(p=>({...p,boxes:[...p.boxes,...extra.map(x=>x.box)],collisionBoxes:[...p.collisionBoxes,...extra.map(x=>x.box)]})),art:descriptor.art.map(a=>({...a,details:[...a.details,...extra]}))}:descriptor;
      const result=mesh(seatedDescriptor(world,record.anchor,record,scoped),{rotation:record.rotation});
      if(!result||result.vertexCount<1||result.vertexCount>6144||
         !result.positions||!result.indices||!result.colors||
         result.positions.length!==result.vertexCount*3 ||
         result.colors.length!==result.vertexCount*4 ||
         result.indices.length%3!==0)throw Error('Invalid authored Pack 5 GPU mesh');
      const translated=new Float32Array(result.positions.length);
      for(let i=0;i<translated.length;i++)translated[i]=result.positions[i]+record.anchor[i%3];
      const parts=fitted.worldParts(world,record.anchor,record.symbolicId);
      if(parts?.length){if(record.anchor[1]>=UPPER_MIN_Y)throw Error('Fitted upper Pack5 not implemented');const packed=fitted.appendPacked(new Float32Array(0),parts,record.anchor),n=packed.length/9,total=result.vertexCount+n;if(total>6144)throw Error('Fitted Pack5 authored mesh budget');const positions=new Float32Array(total*3),colors=new Float32Array(total*4),indices=new Uint16Array(result.indices.length+n);positions.set(translated);colors.set(result.colors);indices.set(result.indices);for(let i=0;i<n;i++){positions.set(packed.subarray(i*9,i*9+3),(result.vertexCount+i)*3);colors.set([...packed.subarray(i*9+3,i*9+6),1],(result.vertexCount+i)*4);indices[result.indices.length+i]=result.vertexCount+i;}return{symbolicId:record.symbolicId,variant:record.variant,anchor:[...record.anchor],rotation:record.rotation,positions,colors,indices,vertexCount:total,triangles:indices.length/3};}
      return {symbolicId:record.symbolicId,variant:record.variant,
        anchor:[...record.anchor],rotation:record.rotation,
        positions:translated,colors:result.colors,indices:result.indices,
        vertexCount:result.vertexCount,triangles:result.indices.length/3};
    },
    /** Bounded chunk-builder interface; callers decide streaming/upload schedule. */
    meshes({limit=64}={}){
      if(!Number.isInteger(limit)||limit<1||limit>256)
        throw Error('Mesh extraction budget must be 1..256 instances');
      return readRows().slice(0,limit).map(r=>api.meshAt(r.anchor));
    },
    snapshot(){
      return {format:PACK5_BUILDER_SIDECAR,seed,
        entries:fixture.snapshot().entries.map(row=>[...row])};
    },
    /** Atomic: on rejected incoming state, the old layer remains intact. */
    restore(snapshot,{mountManual14=null,towerOrigin=null,towerPlot=null}={}){
      if(!snapshot||typeof snapshot!=='object'||snapshot.schema!==undefined||
         snapshot.format!==PACK5_BUILDER_SIDECAR||snapshot.seed!==seed||
         !Array.isArray(snapshot.entries)||snapshot.entries.length>PACK5_BUILDER_MAX_INSTANCES)
        throw Error('Invalid or cross-seed Pack 5 builder sidecar');
      fitted.requireExactFittedFixtureSnapshot(world,snapshot);
      const mountedMoonthread=fitted.moonthreadPack5RestoreBinding(world);if(mountedMoonthread&&JSON.stringify(snapshot)!==JSON.stringify(mountedMoonthread.snapshot()))throw Error('Exact authenticated Moonthread saved source rows required');
      const mountedSundried=fitted.sundriedPartition(world,world.pack5Layer);
      if(mountedSundried&&JSON.stringify(snapshot)!==JSON.stringify(world.pack5Layer.snapshot()))throw Error('Exact authenticated Sundried saved source rows required');
      const desert=fitted.desertOwner(world);
      if(desert){const rows=new Map(snapshot.entries.map(row=>[row.slice(0,3).join(','),row]));if(rows.size!==snapshot.entries.length||desert.cells.some(a=>{const r=rows.get(a.join(','));return !r||r[3]!=='pack5:080'||r[4]!==0||r[5]!=='hearth-running-bond';}))throw Error('Exact Desert saved source rows required');}
      const replacement=makePack5Fixture(PACK5_BUILDER_FAMILIES,fitMarketLeg);
      function placeRow(row){
        if(!Array.isArray(row)||(row.length!==5&&row.length!==6))
          throw Error('Invalid Pack 5 builder sidecar row');
        const placed=attempt(replacement,row[3],row.slice(0,3),row[4],row[5]??null);
        if(!placed.ok)throw Error('Invalid Pack 5 builder sidecar placement: '+placed.reason);
      }
      const previous=structures.get(fixture);
      const structure=towerStructure(snapshot.entries,p=>actualWindSandstone(world,p),previous?.origin??towerOrigin,
        previous?.version,towerPlot);
      if(structure)structures.set(replacement,structure);
      const member=row=>structure && structure.members.get(row.slice(0,3).join())===row;
      const previousManual14=world.manual14Layer;
      let restoredManual14;
      try{
        if(structure)for(const row of structure.floors)placeRow(row);
        if(mountManual14){
          for(const row of snapshot.entries)if(!member(row)&&coupledBackingRow(row))placeRow(row);
          if(structure)mounting=replacement;
          // This projection only exposes the validated independent masonry while the coupled save is prepared.
          restoredManual14=mountManual14({occupied:cell=>Boolean(replacement.cell(cell)),
            backing:cell=>firedBrickBackingAt(replacement,cell)||structuralFloorBackingAt(replacement,world,cell)});
          mounting=null;
          world.manual14Layer=restoredManual14.layer;
        }
        const mountedFirst=row=>mountManual14?coupledBackingRow(row):isSandstoneFloor(row?.[3],row?.[5]);
        if(!mountManual14)for(const row of snapshot.entries)if(!member(row)&&mountedFirst(row))placeRow(row);
        structure?.finish(replacement,world,placeRow);
        for(const row of snapshot.entries)if(!member(row)&&!mountedFirst(row))placeRow(row);
        for(const row of readRows())if((row.symbolicId===PACK5_FIRED_BRICK||isSandstoneFloor(row.symbolicId,row.variant))&&
          world.manual14Layer?.supportsLegacyCell?.(row.anchor)&&!firedBrickBackingAt(replacement,row.anchor)&&!structuralFloorBackingAt(replacement,world,row.anchor))
          throw Error('The saved masonry supports a mounted Pack 1/4 object');
        if(upperEnabled)publishUpper(buildPack5UpperSections(replacement.snapshot().entries,structure?.upper,fitMarketLeg));
        fixture=replacement;
        fixtureChanged();
        return restoredManual14??true;
      }finally{
        mounting=null;
        if(mountManual14)world.manual14Layer=previousManual14;
      }
    }
  };
  return Object.freeze(api);
}
