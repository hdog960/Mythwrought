import assert from 'node:assert/strict';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {dungeonRoom14,dungeonGraph14,optionalTransition14} from '../src/aetherwilds/dungeon-fourteen.mjs';
import {SYMBOLS,CANDIDATE_MATERIALS} from '../src/aetherwilds/material-port.mjs';
import {MATERIAL14} from '../src/aetherwilds/architecture-fourteen.mjs';
let checks=0,cells=0,walk=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},shapes=new Set();
for(let b=0;b<6;b++){for(let k=0;k<2;k++){const a=dungeonRoom14(b,k),v=auditBuilding9(a);eq(v.cells,v.grounded);eq(v.walkable,v.reachable);ok(v.exit,a.id);for(const c of a.cells)ok(SYMBOLS.includes(c.material));cells+=v.cells;walk+=v.walkable;shapes.add(JSON.stringify(a.cells.map(c=>[c.x,c.y,c.z]).sort()));}
 const g=dungeonGraph14(b);eq(g.rooms.length,8);eq(g.edges.length,9);for(const e of g.edges.slice(6)){const v={...e,dimension:'aetherwilds_v1',resident:true,pending:false,ownerProof:true,revision:2};ok(optionalTransition14(b,v));eq(optionalTransition14(b,{...v,ownerProof:false}),null);eq(optionalTransition14(b,{...v,pending:true}),null);}}
eq(shapes.size,12);eq(new Set(SYMBOLS).size,SYMBOLS.length);for(const m of MATERIAL14)ok(CANDIDATE_MATERIALS.some(v=>v.id===m[0]&&v.solid));
console.log(JSON.stringify({checks,cells,walk,rooms:shapes.size,blocks:CANDIDATE_MATERIALS.length}));
