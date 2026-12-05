// FD5 preliminary interior voxel features and FD2/FD4 gate sockets. Detached read-only proposal; no live authority.
const CELL=Object.freeze({outside:0,masonry:1,air:2});
import {ambushFor,ambushCell} from './ambush-geometry.mjs';
import {architectureFor,templateCell} from './architecture.mjs';
import {themeFor,themeCell,themeFeatureCell,monumentThemeCell} from './themes.mjs';
import {structureFor,structureCell} from './monuments.mjs';
import {pitFor,pitCell,breakawayFor,breakawayCell,falseFloorFor,falseFloorCell} from './structural-traps.mjs';

import {ceilingRelief} from './ceiling-reliefs.mjs';
import {corridorReliefs} from './corridor-reliefs.mjs';

export function furnishDungeon(base,{architectureVersion=4}={}){
 if(![4,5,6].includes(architectureVersion))throw Error("unknown architecture version");
 if(!base||base.version!==1||typeof base.cell!=="function"||!Array.isArray(base.rooms)||!Array.isArray(base.stairs)||!Array.isArray(base.corridors))throw Error("invalid geometry");
 const theme=themeFor(base.dungeonId);
 const gates=[],byCell=new Map(),roomSlots=new Map(),templates=[],structures=[],pits=[],walkways=[],falseFloors=[],ambushes=[],b=base.reservation;
 const key=(x,y,z)=>`${x},${y},${z}`;
 for(const q of base.rooms){const pit=pitFor(q,base.dungeonId),structure=structureFor(q,base.dungeonId),template=architectureFor(q,base.dungeonId);const walkway=breakawayFor(q,base.dungeonId);if(walkway)walkways.push(walkway);const falseFloor=falseFloorFor(q,base.dungeonId);if(falseFloor)falseFloors.push(falseFloor);const ambush=ambushFor(q,base.dungeonId);if(ambush)ambushes.push(ambush);if(pit)pits.push(pit);roomSlots.set(`${q.floor},${q.x},${q.z}`,{room:q,template,structure,pit,walkway,falseFloor,ambush});if(template)templates.push(Object.freeze({roomId:q.id,templateId:template.id,applied:!structure}));if(structure)structures.push(Object.freeze({roomId:q.id,structureId:structure.id,category:structure.category}));}
 function add(id,kind,keyId,cells){
  if(gates.some(g=>g.id===id)||cells.length>16)throw Error("invalid gate");
  const frozen=Object.freeze(cells.map(p=>Object.freeze(p)));
  for(const p of frozen){const k=key(...p);if(byCell.has(k)||base.cell(...p)!==CELL.air)throw Error("gate socket not clear");byCell.set(k,id);}
  gates.push(Object.freeze({id,kind,keyId,cells:frozen}));
 }
 for(const e of base.corridors){if(e.kind!=="hidden")continue;const [x,y,z]=e.gate,c=[];for(let dy=0;dy<4;dy++)for(let side=-1;side<=1;side++)c.push([x+(e.axis==="z"?side:0),y+dy,z+(e.axis==="x"?side:0)]);add(e.id,"concealed-door",null,c);}
 for(const s of base.stairs){const c=[];for(let i=9;i<=11;i++)for(let side=-1;side<=1;side++)c.push([s.x-7+i,s.y+12,s.z+side]);add(s.id,"stair-hatch",s.keyId,c);}
 const gateIds=new Set(gates.map(g=>g.id)),reliefs=[],reliefCells=new Map();
 if(architectureVersion>=5)for(const q of base.rooms){
  const room=roomSlots.get(`${q.floor},${q.x},${q.z}`);
  // Preserve every authored monument and trap footprint. Only unused overhead
  // cells are added; existing lower furnishings and all protected cells win.
  if(room.structure||room.pit||room.walkway||room.falseFloor||room.ambush)continue;
  const spec=ceilingRelief(q,theme,base);if(!spec)continue;
  const rows=spec.cells.filter(({cell:p})=>!byCell.has(key(...p))&&!templateCell(q,room.template,...p)&&!themeCell(q,theme,...p)&&!themeFeatureCell(q,theme,...p));
  if(!rows.length)continue;
  for(const row of rows)reliefCells.set(key(...row.cell),row.material);
  reliefs.push(Object.freeze({...spec,cells:Object.freeze(rows)}));
 }
 const vaults=architectureVersion===6?corridorReliefs(base,theme):Object.freeze([]);
 for(const vault of vaults)for(const row of vault.cells){
  const k=key(...row.cell);
  if(byCell.has(k)||reliefCells.has(k))throw Error("corridor relief overlap");
  reliefCells.set(k,row.material);
 }
 function view(openIds=[]){
  if(!Array.isArray(openIds)||openIds.length>gates.length||new Set(openIds).size!==openIds.length||openIds.some(id=>!gateIds.has(id)))throw Error("unknown or duplicate gate");
  const open=new Set(openIds);
  function classify(x,y,z){
   const original=base.cell(x,y,z);if(original===CELL.outside)return "outside";
   if(original===CELL.masonry)return "protected-masonry";
   const gate=byCell.get(key(x,y,z));if(gate&&!open.has(gate))return "closed-gate";
   const f=Math.floor((b.y1-y)/12),cx=b.x0+16+30*Math.round((x-b.x0-16)/30),cz=b.z0+16+30*Math.round((z-b.z0-16)/30);
   const room=roomSlots.get(`${f},${cx},${cz}`);
   const pit=room?pitCell(room.pit,x,y,z):null;if(pit!==null)return pit?"ordinary-interior":"interior-air";
   const deck=room?breakawayCell(room.walkway,x,y,z):null;if(deck!==null)return deck?"ordinary-interior":"interior-air";
   const falseDeck=room?falseFloorCell(room.falseFloor,x,y,z):null;if(falseDeck!==null)return falseDeck?"ordinary-interior":"interior-air";
   const alcove=room?ambushCell(room.ambush,x,y,z):null;if(alcove!==null)return alcove?"ordinary-interior":"interior-air";
   if(room&&(room.structure?(structureCell(room.room,room.structure,x,y,z)||monumentThemeCell(room.room,theme,x,y,z)):templateCell(room.room,room.template,x,y,z)||themeCell(room.room,theme,x,y,z)||themeFeatureCell(room.room,theme,x,y,z)))return "ordinary-interior";
   if(reliefCells.has(key(x,y,z)))return "ordinary-interior";
   return "interior-air";
  }
  function cell(x,y,z){const c=classify(x,y,z);return c==="outside"?CELL.outside:c==="interior-air"?CELL.air:CELL.masonry;}
  function materialAt(x,y,z){const c=classify(x,y,z);if(c==='outside')return null;if(c==='interior-air')return 0;if(c==='closed-gate')return theme.wall;if(c==='ordinary-interior')return reliefCells.get(key(x,y,z))??((Math.abs(x+y+z)%5===0)?theme.accent:theme.feature);return theme.wall;}
  function page(cx,cz,sy){
   const p=base.page(cx,cz,sy);
   for(let i=0;i<p.length;i++)if(p[i]===CELL.air){const x=cx*16+i%16,y=sy*16-3+Math.floor(i/256),z=cz*16+Math.floor(i%256/16);p[i]=cell(x,y,z);}
   return p;
  }
  // Proposal only: ordinary construction and player-owned cells go to original authority.
  function edit(x,y,z,action,playerOwned=false){
   if(!["mine","place","damage"].includes(action))return "defer";
   const c=classify(x,y,z);if(c==="protected-masonry"||c==="closed-gate")return "deny";
   if(playerOwned||c==="ordinary-interior"||c==="interior-air")return "delegate";
   return "defer";
  }
  return Object.freeze({cell,page,classify,edit,materialAt});
 }
 return Object.freeze({gates:Object.freeze(gates),templates:Object.freeze(templates),structures:Object.freeze(structures),pits:Object.freeze(pits),walkways:Object.freeze(walkways),falseFloors:Object.freeze(falseFloors),ambushes:Object.freeze(ambushes),theme,architectureVersion,reliefs:Object.freeze(reliefs),vaults,view});
}

export function verifyGatePlanes(base,furnished){
 const closed=furnished.view(),open=furnished.view(furnished.gates.map(g=>g.id));let checked=0,planes=0;
 for(const g of furnished.gates)for(const p of g.cells){if(closed.cell(...p)!==CELL.masonry||open.cell(...p)!==CELL.air||closed.edit(...p,"mine")!=="deny"||open.edit(...p,"place")!=="delegate")throw Error("gate parity");checked++;}
 for(const s of base.stairs){
  const q=base.rooms.find(r=>r.id===s.upper),y=q.y;
  for(let x=q.outer.x0;x<=q.outer.x1;x++)for(let z=q.outer.z0;z<=q.outer.z1;z++){if(closed.cell(x,y,z)!==CELL.masonry)throw Error("closed stair plane bypass");planes++;}
 }
 return {gates:furnished.gates.length,checked,planes};
}
