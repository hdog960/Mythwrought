import {fittedBearingRuntime as fit} from '../civilization/fitted-bearing-runtime.mjs';
import {sourceLocalSource,mountSourceLocalWindow} from '../civilization/combined-source-local-registry.mjs';
import {markMobSourceMutation} from '../mobs/source-edit-epoch.mjs';
// Integrator-owned physical construction adapter for MANUAL Block Packs 1 and 4.
// Source geometry comes from the independent pack builders. This adapter never
// allocates biome130 IDs, writes schema-1, or registers candidate blocks in VoxelWorld.
import {BLOCK} from '../voxel.mjs';
import {PHYSICAL_MIN_Y as WORLD_MIN_Y,PHYSICAL_MAX_Y as WORLD_MAX_Y,runtimeMeshKey,UpperIndexedMap} from '../world-height.mjs';
import {mountainV8Material} from '../manual-biomes/mountain-v8-materials.mjs';
import {isBiome130BlockId,biome130Block} from '../biome130-registry.mjs';
import {isPack2LiveId,pack2ShapeOf} from '../pack2-integration.mjs';
import {raycastShapes} from '../voxel-shape-interactions.mjs';
import {inspectBodyFit} from '../voxel-shape-fit.mjs';
import {saveConstructionPair,saveFingerprint} from '../persistence.mjs';
import {MANUAL_FIVE_PACK_CATALOG,resolveManualFivePackAsset} from './manual-five-pack.mjs';
import {manual14ChunkKey,validateManual14ChunkBudgets,Manual14ChunkBudgetExceeded} from './manual14-mesh.mjs';
import {MASONRY_IDS} from '../block-packs/pack-1/core-masonry.mjs';
import {INSET_STONE_BEARING,PAIRED_STONE_SLAB} from '../block-packs/pack-1/stone-shapes.mjs';
import{insetPilotSource,insetPilotRow}from'../civilization/inset-mason-pilot.mjs';
import{miningMarkerAt}from'../civilization/mining-inset-source-lineage.mjs';
const miningMarkerRows=new WeakSet();
import {OPEN_FLUE_MASONRY,PACK4_CIVIC_IDS} from '../block-packs/pack-4/hearth-civic.mjs';

export const MANUAL14_FORMAT='mythwrought.manual-block-packs-1-and-4.v1';
export const MANUAL14_MAX_CELLS=2048;
export const MANUAL14_EXPANDED_MAX_CELLS=4*MANUAL14_MAX_CELLS;
export const MANUAL14_STORAGE_PREFIX='mythwrought.manual14.seed.';
const choices=new Map(MANUAL_FIVE_PACK_CATALOG.filter(x=>x.pack===1||x.pack===4)
  .map(x=>[x.numericId,x]));
if(choices.size!==53)throw Error('Expected all 30 Pack1 + 23 Pack4 authored numeric variants');
const key=c=>c.join(',');
const coordinate=c=>Array.isArray(c)&&c.length===3&&c.every(Number.isSafeInteger);
const bounded=c=>coordinate(c)&&c[1]>=WORLD_MIN_Y&&c[1]<=WORLD_MAX_Y;
const emptySection=Object.freeze([]);
const pointIn=(body,box)=>[0,1,2].every(i=>body[i]<box[i+3]-1e-8&&body[i+3]>box[i]+1e-8);
const worldBox=(box,at)=>box.map((v,i)=>v+at[i%3]);
const isBody=body=>Array.isArray(body)&&body.length===6&&body.every(Number.isFinite)&&
  [0,1,2].every(i=>body[i]<body[i+3]);
function decodeRecord(row,{allowInset=false}={}){
 if(!row||typeof row!=='object'||Array.isArray(row)||!bounded(row.at))
  throw TypeError('Invalid manual 1/4 placement coordinates');
 const id=row.numericId,source=choices.get(id);
 if(!source||row.asset!==source.symbol)throw RangeError('Unknown or mismatched manual 1/4 family ID');
 const turn=row.orientation??0;
 if(!Number.isInteger(turn)||turn<0||turn>3)throw RangeError('Invalid manual 1/4 orientation');
 const variant=row.variant??(source.pack===1?'lower':null);
 if(variant===INSET_STONE_BEARING&&!allowInset)throw Error('Inset masonry requires its authenticated original source');
 if(source.pack===4&&variant!==null&&variant!==OPEN_FLUE_MASONRY)
  throw Error('Pack4 alternate artwork uses an explicit numeric ID');
 const shape=resolveManualFivePackAsset(source.symbol,{numericId:id,orientation:turn,variant});
 const supportAt=row.supportAt??null;
 if(supportAt!==null&&!bounded(supportAt))throw TypeError('Invalid explicit supporting cell');
 if(shape.supportPolicy==='vertical-face'){
  if(!supportAt||Math.abs(supportAt[0]-row.at[0])+
    Math.abs(supportAt[2]-row.at[2])!==1||supportAt[1]!==row.at[1])
   throw Error('Pack1 wall-mounted foliage requires an explicit adjacent wall support');
 }else if(supportAt!==null&&
   !shape.supportOffsets.some(offset=>offset.every((v,i)=>row.at[i]+v===supportAt[i])))
   throw Error('Explicit support does not match the authored mount orientation');
 const anchors=shape.supportOffsets.map(o=>row.at.map((v,i)=>v+o[i]));
 if(supportAt)anchors.push(supportAt);
 if(anchors.some(x=>!bounded(x)))throw Error('Supporting cell is outside playable world');
 return Object.freeze({at:Object.freeze([...row.at]),numericId:id,asset:source.symbol,
   sourcePack:source.pack,orientation:turn,variant,supportAt:supportAt?Object.freeze([...supportAt]):null,
   supports:Object.freeze(anchors.map(x=>Object.freeze(x))),shape});
}
function asRecord(e){return {asset:e.asset,numericId:e.numericId,at:[...e.at],
 orientation:e.orientation,...(e.variant!==null?{variant:e.variant}:{}),
 ...(e.supportAt?{supportAt:[...e.supportAt]}:{})};}
function chimneyCoursesTouch(lower,upper){
 return lower.shape.collisionBoxes.some(base=>base[4]===1&&upper.shape.collisionBoxes.some(course=>course[1]===0&&
  Math.min(base[3],course[3])-Math.max(base[0],course[0])>1e-6&&
  Math.min(base[5],course[5])-Math.max(base[2],course[2])>1e-6));
}
// Only an explicitly anchored pair can use a Manual 1 brick instead of world
// stone. decodeRecord checks the downward offset. Read the actual backing
// from the same candidate generation, including unloaded sections on restore.
function hasStoneBrickBearing(entry,read){
 if(![PAIRED_STONE_SLAB,INSET_STONE_BEARING].includes(entry.variant)||!entry.supportAt)return false;
 const brick=read(entry.supportAt);
 if(brick?.numericId!==MASONRY_IDS.STONE_BRICKS||brick.asset!=='pack1:002')return false;
 const boxes=brick.shape.collisionBoxes;
 return boxes.length===1&&[0,0,0,1,1,1].every((v,i)=>boxes[0][i]===v);
}
function groupSections(entries){
 const groups=new Map();
 for(const entry of entries){
  const name=manual14ChunkKey(entry.at);
  let rows=groups.get(name);
  if(!rows)groups.set(name,rows=[]);
  rows.push(entry);
 }
 return groups;
}
function verifyPhysicalRecords(world, rows, read, {externalCell=null,externalBacking=null,playerBody=null}={}){
 if(playerBody!==null&&!isBody(playerBody))throw TypeError('Invalid physical player bounds');
 const externalAt=at=>Boolean(externalCell?.([...at]))||
  Boolean(world.pack3Runtime?.get?.(at))||Boolean(world.pack5Layer?.cell?.(at));
 function solidAt(at){
  const own=read(at);
  if(own)return own.shape.collisionBoxes.length>0;
  if(world.pack5Layer?.firedBrickBackingAt?.(at)||world.pack5Layer?.structuralFloorBackingAt?.(at)||externalBacking?.(at)===true)return true;
  if(world.pack3Runtime?.get?.(at))
   return Boolean(world.pack3Runtime.readShape(...at)?.boxes?.length);
  const id=world.get(...at);
  if(id===BLOCK.AIR)return false;
  if(id>0&&id<=BLOCK.DEEPSTONE)return true;
  if(mountainV8Material(id))return mountainV8Material(id).solid;
  if(isBiome130BlockId(id))
   return biome130Block(id,world.rotationAt?.(...at)??0).solid===true;
  if(isPack2LiveId(id)){
   if(id===76)return false;
   const state=world.getPack2State?.(...at);
   return Boolean(state&&pack2ShapeOf(id,state).boxes.length);
  }
  return false;
 }
 for(const entry of rows){
  if(world.ownsForgottenDepthsConstructionCell?.(...entry.at)||world.get(...entry.at)!==BLOCK.AIR||externalAt(entry.at))
   throw Error('Blocked by an existing saved/foreign physical cell');
  for(const support of entry.supports)if(world.ownsForgottenDepthsConstructionCell?.(...support)||!solidAt(support))
   throw Error('Missing certified structural mount at '+key(support));
  if(entry.shape.supportPolicy==='stone-bearing'&&entry.supports.some(support=>world.get(...support)!==BLOCK.STONE)&&
     !hasStoneBrickBearing(entry,read))
   throw Error('The paired stone slab requires its stone bearing');
  if(entry.variant===INSET_STONE_BEARING){
   const [x,y,z]=entry.at,below=[x,y-1,z],above=read([x,y+1,z]);
   if(!entry.supportAt||key(entry.supportAt)!==key(below)||!hasStoneBrickBearing(entry,read)||!above||(![15,18].includes(above.numericId)&&!(miningMarkerRows.has(entry)&&above.numericId===170&&above.asset==='pack4:057'&&above.orientation===0))||
      ![above.shape.visibleBoxes,above.shape.collisionBoxes].every(boxes=>boxes.some(b=>b[1]===0&&b[0]<=.33&&b[2]<=.33&&b[3]>=.67&&b[5]>=.67)))throw Error('Inset masonry lacks exact stone base or overhead stock contact');
  }
  if(entry.numericId===PACK4_CIVIC_IDS.ASHEN_CHIMNEY){
   const [x,y,z]=entry.at, below=read([x,y-1,z]);
   if((entry.variant===OPEN_FLUE_MASONRY||below?.variant===OPEN_FLUE_MASONRY)&&
      !(below?.variant===OPEN_FLUE_MASONRY&&chimneyCoursesTouch(below,entry)))
     throw Error('Original open chimney lacks a load-bearing masonry joint at '+key(entry.at));
  }
  if(playerBody&&entry.shape.collisionBoxes.some(b=>pointIn(playerBody,worldBox(b,entry.at))))
   throw Error('Physical placement intersects player');
 }
}
export function createManual14Layer(world,{maxCells=MANUAL14_MAX_CELLS,externalCell=null,externalBacking=null,allowCompactPack1=false}={}){
 if(!world||!Number.isSafeInteger(world.seed)||typeof world.get!=='function'||
   !Number.isSafeInteger(maxCells)||maxCells<1||maxCells>MANUAL14_MAX_CELLS||
   (externalCell!==null&&typeof externalCell!=='function')||
   (externalBacking!==null&&typeof externalBacking!=='function')||typeof allowCompactPack1!=='boolean')
   throw TypeError('Invalid manual 1/4 layer host');
 let placed=new UpperIndexedMap(),sections=new Map(),upperRevision=0;
 let backingCells=null;
 function commitPlaced(next,nextSections){
  // New map snapshots are atomic; monotonic revision survives replacement.
  if([...placed.values()].some(e=>e.at[1]>19)||[...next.values()].some(e=>e.at[1]>19))upperRevision++;
  markMobSourceMutation(world);
  placed=next;
  sections=nextSections;
  backingCells=null;
 }
 function verifyEntries(entries,{playerBody=null}={}){
  if(entries.size>maxCells)throw RangeError('Manual14 cell count exceeds budget');
  verifyPhysicalRecords(world,entries.values(),at=>entries.get(key(at)),{externalCell,externalBacking,playerBody});
 }
 function placeMany(records,options={}){
  if(!Array.isArray(records)||!records.length||placed.size+records.length>maxCells)
   throw RangeError('Invalid manual 1/4 blueprint batch');
  const future=new UpperIndexedMap(placed),added=[];
  for(const raw of records){
   const entry=decodeRecord(raw),k=key(entry.at);
   if(future.has(k))throw Error('Overlapping manually authored construction '+k);
   future.set(k,entry);
   added.push(entry);
  }
  verifyEntries(future,options); // fail closed before any mutation
  const nextSections=new Map(sections);
  for(const [name,rows] of groupSections(added)){
   const updated=[...(sections.get(name)??emptySection),...rows];
   // All shapes in a touched section contribute to the same GPU limit,
   // including existing placements and sections outside the stream window.
   validateManual14ChunkBudgets(updated,{allowCompactPack1});
   nextSections.set(name,Object.freeze(updated));
  }
  commitPlaced(future,nextSections);
  return records.length;
 }
 function remove(at){
  if(!bounded(at))throw TypeError('Invalid removal cell');
  const k=key(at),found=placed.get(k);
  if(!found)return false;
  if(world.pack5Layer?.supportsLegacyCell?.(at))throw Error('Remove the furnishing before its backing block');
  for(const entry of placed.values())if(entry!==found&&entry.supports.some(c=>key(c)===k))
   throw Error('Remove mounted dependent objects before their backing block');
  const next=new UpperIndexedMap(placed),nextSections=new Map(sections);
  const name=manual14ChunkKey(at),remaining=sections.get(name).filter(entry=>entry!==found);
  if(remaining.length)nextSections.set(name,Object.freeze(remaining));
  else nextSections.delete(name);
  next.delete(k);
  commitPlaced(next,nextSections);
  return true;
 }
 function get(at){if(!coordinate(at))throw TypeError('Invalid physical cell');return placed.get(key(at))??null;}
 function readShape(x,y,z,kind='selection'){
  const row=get([x,y,z]);if(!row)return null;
  const boxes=kind==='collision'?row.shape.collisionBoxes:row.shape.selectionBoxes;
  return boxes.length?{boxes}:null;
 }
 function target(eye,dir,reach=6){return raycastShapes(eye,dir,(x,y,z)=>readShape(x,y,z),reach);}
 function supportsLegacyCell(at){
  if(!bounded(at))throw TypeError('Invalid backing query');
  if(!backingCells){
   backingCells=new Set();
   for(const entry of placed.values())for(const cell of entry.supports)backingCells.add(key(cell));
  }
  return backingCells.has(key(at));
 }
 function collision(body){
  if(!isBody(body))throw TypeError('Invalid manual 1/4 body bounds');
  return !inspectBodyFit(body,(x,y,z)=>readShape(x,y,z,'collision')).fits;
 }
 function snapshot(){return Object.freeze({format:MANUAL14_FORMAT,seed:world.seed,
   entries:[...placed.values()].sort((a,b)=>a.at[1]-b.at[1]||a.at[2]-b.at[2]||a.at[0]-b.at[0])
     .map(asRecord)});
 }
 function restore(doc){
  if(!doc||doc.format!==MANUAL14_FORMAT||doc.seed!==world.seed||
    !Array.isArray(doc.entries)||doc.entries.length>maxCells)
   throw Error('Foreign, damaged or oversized manual 1/4 sidecar');
  const rebuilt=new UpperIndexedMap();
  for(const row of doc.entries){
   const item=decodeRecord(row),k=key(item.at);
   if(rebuilt.has(k))throw Error('Duplicate saved physical cell');
   rebuilt.set(k,item);
  }
  for(const [k,previous] of placed){
   const next=rebuilt.get(k);
    if(world.pack5Layer?.towerBearing?.(previous.at)&&(!next||next.asset!==previous.asset||
       next.variant!==previous.variant||next.orientation!==previous.orientation))
      throw Error('The saved wall supports a Moonwoven deck');
   if((!next||JSON.stringify(next.shape.collisionBoxes)!==JSON.stringify(previous.shape.collisionBoxes))&&
      world.pack5Layer?.supportsLegacyCell?.(previous.at))
    throw Error('The saved block supports an existing furnishing');
  }
  verifyEntries(rebuilt);
  validateManual14ChunkBudgets([...rebuilt.values()],{allowCompactPack1});
  const restoredSections=groupSections(rebuilt.values());
  for(const rows of restoredSections.values())Object.freeze(rows);
  commitPlaced(rebuilt,restoredSections);return rebuilt.size;
 }
 return Object.freeze({world,allowCompactPack1,placeMany,remove,get,target,collision,readShape,
   snapshot,restore,supportsLegacyCell,size:()=>placed.size,
   upperOccupied:key=>placed.upperOccupied(key),get upperRevision(){return upperRevision;},
   entries:()=>Object.freeze([...placed.values()]),
   sectionKeys:()=>sections.keys(),
   entriesInSection:(cx,cz,section)=>sections.get([cx,cz,section].join(','))??emptySection});
}

const expandedPageCells=MANUAL14_MAX_CELLS/2;
// Keep room for one candidate page and one cross-section backing lookup
// while the previous generation remains readable.
const expandedCacheCells=MANUAL14_MAX_CELLS-expandedPageCells-1;

/** Physical read view over one authenticated, immutable construction generation. */
export function createManual14SectionView(world,{directory,readRows,readRow,readSourceRow=null,sources=[],generation},{
  allowCompactPack1=false,externalCell=null,externalBacking=null,
}={}){
 if(!Number.isSafeInteger(world?.seed)||typeof world.get!=='function'||!(directory instanceof Map)||
    typeof readRows!=='function'||typeof readRow!=='function'||!Number.isSafeInteger(generation)||generation<0||
    typeof allowCompactPack1!=='boolean'||(externalCell!==null&&typeof externalCell!=='function')||
    (externalBacking!==null&&typeof externalBacking!=='function'))
  throw TypeError('Invalid Manual 1/4 section view');
 const decode=raw=>{const allowed=raw?.variant===INSET_STONE_BEARING&&Array.isArray(sources)&&sources.filter(s=>insetPilotRow(s,raw)).length===1&&typeof readSourceRow==='function'&&JSON.stringify(readSourceRow(raw.at))===JSON.stringify(raw);const row=decodeRecord(raw,{allowInset:allowed});if(allowed&&miningMarkerAt(sources,row))miningMarkerRows.add(row);return mountSourceLocalWindow(row,raw,world,sources,readSourceRow,readRow);};
 const counts=new Map(),upper=new Set(),backing=new Set(),cache=new Map();
 let count=0,cachedRows=0,peakDecodedRows=0;
 for(const [name,value] of directory){
  const [cx,cz,section]=typeof name==='string'?name.split(',').map(Number):[];
  if(![cx,cz,section].every(Number.isSafeInteger)||name!==[cx,cz,section].join(',')||
     !Number.isSafeInteger(value?.count)||value.count<1||value.count>expandedPageCells)
   throw RangeError('Invalid Manual 1/4 decoded section bound');
  count+=value.count;
  counts.set(name,value.count);
  if(section>0)upper.add(runtimeMeshKey(cx,cz,section));
 }
 function get(at){
  if(!coordinate(at))throw TypeError('Invalid physical cell');
  if(!bounded(at))return null;
  const name=manual14ChunkKey(at);
  if(!counts.has(name))return null;
  const resident=cache.get(name);
  if(resident)return resident.get(key(at))??null;
  const row=readRow(at);
  if(row===null)return null;
  if(!row||!coordinate(row.at)||key(row.at)!==key(at))throw Error('Invalid authenticated Manual 1/4 cell lookup');
  return decode(row);
 }
 function decodePage(name){
  const records=readRows(name);
  if(!Array.isArray(records)||counts.get(name)!==records.length)
   throw Error('Missing or incomplete authenticated Manual 1/4 page '+name);
  const page=new Map();
  for(const raw of records){
   const row=decode(raw),identity=key(row.at);
   if(manual14ChunkKey(row.at)!==name||page.has(identity))
    throw Error('Invalid or duplicate authenticated Manual 1/4 page cell '+identity);
   page.set(identity,row);
  }
  return page;
 }
 // Mount observes and validates every owned section, including dormant
 // collision and support, before exposing any part of the generation.
 for(const name of counts.keys()){
  const page=decodePage(name),rows=[...page.values()];
  peakDecodedRows=Math.max(peakDecodedRows,rows.length+1);
  for(const row of rows){
   const lookup=get(row.at);
   if(!lookup||JSON.stringify(asRecord(lookup))!==JSON.stringify(asRecord(row)))
    throw Error('Authenticated Manual 1/4 page and cell index disagree');
   for(const at of row.supports)backing.add(key(at));
  }
  verifyPhysicalRecords(world,rows,at=>page.get(key(at))??get(at),{externalCell,externalBacking});
  validateManual14ChunkBudgets(rows,{allowCompactPack1});
 }
 function entriesInSection(cx,cz,section){
  const name=[cx,cz,section].join(','),size=counts.get(name);
  if(size===undefined)return emptySection;
  let page=cache.get(name);
  if(page){
   cache.delete(name);
   cache.set(name,page);
  }else{
   while(cachedRows+size>expandedCacheCells&&cache.size){
    const oldest=cache.keys().next().value;
    cachedRows-=cache.get(oldest).size;
    cache.delete(oldest);
   }
   page=decodePage(name);
   peakDecodedRows=Math.max(peakDecodedRows,cachedRows+size+1);
   if(size<=expandedCacheCells){
    cache.set(name,page);
    cachedRows+=size;
   }
  }
  return Object.freeze([...page.values()]);
 }
 function* entries(){
  for(const name of counts.keys()){
   const rows=readRows(name);
   if(!Array.isArray(rows)||rows.length!==counts.get(name))
    throw Error('Missing or incomplete authenticated Manual 1/4 page '+name);
   for(const row of rows)yield decode(row);
  }
 }
 function readShape(x,y,z,kind='selection'){
  const row=get([x,y,z]);
  const empty=!row?fit.emptyParts(world,[x,y,z]):null;
  if(!row&&!empty)return null;
  const boxes=row?(kind==='collision'?row.shape.collisionBoxes:row.shape.selectionBoxes):empty.map(p=>p.box);
  return boxes.length?{boxes}:null;
 }
 return Object.freeze({world,allowCompactPack1,get,readShape,entries,entriesInSection,size:()=>count,
  upperRevision:generation,upperOccupied:key=>upper.has(key)||[...fit.worldCells(world,'pack3:'),...fit.worldCells(world,'local:'),...fit.worldCells(world,'biome130:')].some(at=>{const [cx,cz,section]=manual14ChunkKey(at).split(',').map(Number);return runtimeMeshKey(cx,cz,section)===key;}),
  supportsLegacyCell(at){
   if(!bounded(at))throw TypeError('Invalid backing query');
   return backing.has(key(at));
  },
  target:(eye,dir,reach=6)=>raycastShapes(eye,dir,(x,y,z)=>readShape(x,y,z),reach),
  collision(body){
   if(!isBody(body))throw TypeError('Invalid manual 1/4 body bounds');
   return !inspectBodyFit(body,(x,y,z)=>readShape(x,y,z,'collision')).fits;
  },
  residency:()=>({cachedRows,peakDecodedRows,sections:counts.size,logicalRows:count}),
 });
}

/** Stock editing and rendering read one verified expanded view at a time.
 * The store owns persistence and exact generation publication.
 */
export function createManual14ExpandedBridge(world,store,{
  allowCompactPack1=false,externalCell=null,externalBacking=null,rebuild,preparedOriginal,
}={}){
 // Only a pristine, single-source draft can take this path. A normal edit
 // or a source with overrides must never substitute for the prepared rows.
 if(preparedOriginal&&(store.view.revision!==0||store.view.count!==0||store.view.sources.length||
    preparedOriginal.revision!==1||preparedOriginal.sources.length!==1||preparedOriginal.pages.length||
    preparedOriginal.sources[0].count!==preparedOriginal.count||preparedOriginal.count<=MANUAL14_EXPANDED_MAX_CELLS&&!insetPilotSource(preparedOriginal.sources[0])&&!sourceLocalSource(preparedOriginal.sources[0])))
  throw Error('Expected one unmodified Manual 1/4 original and an empty draft');
 const physical=owner=>createManual14SectionView(world,{
  directory:owner.directory,readRows:owner.readRows,readRow:owner.readRow,readSourceRow:owner.readSourceRow,sources:owner.sources,generation:owner.revision,
 },{allowCompactPack1,externalCell,externalBacking});
 let view=physical(store.view),redrawFailure=null;
 const layer=Object.freeze({world,allowCompactPack1,
  get upperRevision(){return view.upperRevision;},
  get:at=>view.get(at),readShape:(...args)=>view.readShape(...args),
  entries:()=>view.entries(),entriesInSection:(...args)=>view.entriesInSection(...args),
  snapshot:()=>store.view,
  size:()=>view.size(),residency:()=>view.residency(),upperOccupied:key=>view.upperOccupied(key),
  supportsLegacyCell:at=>view.supportsLegacyCell(at),
  collision:body=>view.collision(body),target:(...args)=>view.target(...args),
 });
 const blocked=()=>redrawFailure??(!store.writable?'Protected expanded Manual 1/4 save; reload before editing':null);
 function replaceRows(changes,playerBody=null,original=null){
  const reason=blocked();
  if(reason)return {ok:false,reason};
  const prior=view,affected=changes.map(({at})=>at),bySection=new Map();
  let activated=false;
  try{
   const current=store.view;
   const pages=new Map(current.pages.map(page=>[page.key,page]));
   if(!original)for(const change of changes){
    const {at,row}=change, name=manual14ChunkKey(at);
    let edits=bySection.get(name);
    if(!edits){
     edits=new Map((pages.get(name)?.changes??[]).map(edit=>[key(edit.at),edit]));
     bySection.set(name,edits);
    }
    const identity=key(at);
    if(row===null&&!current.readSourceRow(at))edits.delete(identity);
    else edits.set(identity,change);
   }
   for(const [name,edits] of bySection){
    if(edits.size)pages.set(name,{key:name,changes:[...edits.values()]});
    else pages.delete(name);
   }
   const candidate=original??store.prepareEdits([...pages.values()]);
   const ready=physical(candidate);
   if(playerBody!==null&&ready.collision(playerBody))throw Error('Physical placement intersects player');
   const published=store.publish(candidate,{afterWrite(){
    if(typeof rebuild!=='function')return;
    view=ready;
    activated=true;
    rebuild(affected);
   }});
   if(!published.ok)throw Error(published.reason??'Expanded Manual 1/4 save was refused');
   view=ready;
   markMobSourceMutation(world);
   return {ok:true,count:ready.size(),seed:world.seed};
  }catch(error){
   view=prior;
   if(activated){
    try{rebuild(affected);}
    catch{redrawFailure='Expanded Manual 1/4 rollback mesh is unresolved; reload before editing';}
   }
   return {ok:false,reason:redrawFailure??String(error.message??error),
    ...(error instanceof Manual14ChunkBudgetExceeded&&{layoutConstraint:true,sectionKey:error.sectionKey})};
  }
 }
 function placeMany(records,{playerBody=null}={}){
  const original=store.view.revision===0?preparedOriginal:null;
  if(!Array.isArray(records)||!records.length||
     (original?records.length!==original.count:records.length>MANUAL14_EXPANDED_MAX_CELLS))
   return {ok:false,reason:'Invalid manual 1/4 blueprint batch'};
  try{
   const changes=records.map(raw=>{
    const entry=decodeRecord(raw,{allowInset:Boolean(original&&insetPilotSource(original.sources[0]))});
    if(view.get(entry.at))throw Error('Overlapping manually authored construction '+key(entry.at));
    const row=asRecord(entry);
    if(original&&JSON.stringify(original.readSourceRow(entry.at))!==JSON.stringify(row))
     throw Error('Original Manual 1/4 placement differs from its source');
    return {at:[...entry.at],row};
   });
   if(new Set(changes.map(({at})=>key(at))).size!==changes.length)
    throw Error('Overlapping manually authored construction in placement batch');
   return replaceRows(changes,playerBody,original);
  }catch(error){return {ok:false,reason:String(error.message??error)};}
 }
 function remove(at){
  if(!bounded(at))return {ok:false,reason:'Invalid removal cell'};
  if(!view.get(at))return {ok:false,reason:'No physical change'};
  if(world.pack5Layer?.supportsLegacyCell?.(at))
   return {ok:false,reason:'Remove the furnishing before its backing block'};
  if(view.supportsLegacyCell(at))
   return {ok:false,reason:'Remove mounted dependent objects before their backing block'};
  return replaceRows([{at:[...at],row:null}]);
 }
 return Object.freeze({layer,key:MANUAL14_STORAGE_PREFIX+world.seed,placeMany,remove,
  get blocked(){return blocked();},get lastRaw(){return store.view.raw;},
  snapshot:()=>store.view,target:layer.target,supportsLegacyCell:layer.supportsLegacyCell,collision:layer.collision,
 });
}

// Stronger than an unverified localStorage write: stale-tab detection,
// previous-good readback, atomic in-memory rollback and read-only damaged saves.
export function createManual14SavedBridge(world,storage,opts={}){
 if(!storage||!['getItem','setItem','removeItem'].every(k=>typeof storage[k]==='function'))
  throw TypeError('A readback-capable storage device is required');
 const layer=createManual14Layer(world,opts),id=MANUAL14_STORAGE_PREFIX+world.seed;
 const backupKey=id+':previous-good';
 let readOnly=null,lastRaw=null;
 try{
  lastRaw=storage.getItem(id);
  if(lastRaw!==null){
   if(typeof lastRaw!=='string'||lastRaw.length>500000)throw Error('Oversized physical sidecar');
   layer.restore(JSON.parse(lastRaw));
  }
 }catch(err){readOnly='Protected manual 1/4 sidecar: '+String(err?.message||err);}
 function change(action,cells=[]){
  if(readOnly)return {ok:false,reason:readOnly};
  const before=layer.snapshot(),oldRaw=lastRaw;
  // Failing a stale-tab check must NEVER "roll back" somebody else's data:
  // this adapter has not written anything yet.
  try{
   if(storage.getItem(id)!==oldRaw){
    readOnly='External tab edited manual 1/4 save; reload before editing';
    return {ok:false,reason:readOnly};
   }
  }catch(err){
   readOnly='Manual 1/4 storage cannot be read safely: '+String(err);
   return {ok:false,reason:readOnly};
  }
  let changed=false,redrawAttempted=false;
  try{
   const outcome=action();
   if(!outcome)return {ok:false,reason:'No physical change'};
   changed=true;
   const next=JSON.stringify(layer.snapshot());
   if(next.length>500000)throw Error('Manual 1/4 save budget exceeded');
   saveConstructionPair(storage,{key:id,backupKey,previous:oldRaw,next,
    staleSave:'External manual 1/4 save changed during construction',
    backupMismatch:'Previous-good manual 1/4 save verification failed',
    primaryMismatch:'Manual 1/4 sidecar readback failed',
    rollbackUnverified:'Manual 1/4 rollback cannot be verified; editing disabled',
    afterWrite:typeof opts.rebuild==='function'?()=>{
     redrawAttempted=true;
     opts.rebuild(cells);
    }:undefined});
   lastRaw=next;
   return {ok:true,count:layer.size(),seed:world.seed};
  }catch(err){
   try{
    // Restore the resident view only after a physical mutation reached the layer.
    if(changed)layer.restore(before);
    if(err.rollbackVerified===false)readOnly=err.message;
    else if(redrawAttempted)opts.rebuild(cells);
   }catch(rollback){
    readOnly='Manual 1/4 rollback cannot be verified; editing disabled: '+String(rollback);
   }
   const layoutConstraint=!readOnly&&!changed&&err instanceof Manual14ChunkBudgetExceeded;
   return {ok:false,reason:readOnly??String(err?.message||err),
    ...(layoutConstraint?{layoutConstraint,sectionKey:err.sectionKey}:{})};
  }
 }
 return Object.freeze({layer,key:id,
   placeMany:(a,o)=>change(()=>layer.placeMany(a,o),a.map(row=>row.at)),
   remove:at=>change(()=>layer.remove(at),[at]),get blocked(){return readOnly;},
   get lastRaw(){return lastRaw;},
   snapshot:()=>layer.snapshot(),target:(...a)=>layer.target(...a),
   supportsLegacyCell:at=>layer.supportsLegacyCell(at),
   collision:b=>layer.collision(b)});
}

export function prepareManual14MasonryRecovery(world,storage,previous,options){
  if(!previous?.blocked?.includes('Missing certified structural mount at '))return null;
  return projection=>{
    let staged=projection;
    try{
      const bridge=createManual14SavedBridge(world,storage,{...options,
        externalCell:at=>staged?.occupied(at)===true,externalBacking:at=>staged?.backing(at)===true});
      if(bridge.blocked)throw Error(bridge.blocked);
      return bridge;
    }finally{staged=null;}
  };
}
