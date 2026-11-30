import assert from 'node:assert/strict';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {dungeonRoom15,dungeonGraph15,optionalTransition15} from '../src/aetherwilds/dungeon-fifteen.mjs';
import {MATERIAL15} from '../src/aetherwilds/architecture-fifteen.mjs';
let checks=0,cells=0,walk=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},shapes=new Set(),ids=new Set();
for(let b=0;b<6;b++){for(let k=0;k<4;k++){const a=dungeonRoom15(b,k),v=auditBuilding9(a);ok(v.cells===v.grounded,a.id);ok(v.walkable===v.reachable,a.id);ok(v.exit,a.id);for(const c of a.cells)ok(MATERIAL15.some(m=>m[0]===c.material));cells+=v.cells;walk+=v.walkable;shapes.add(JSON.stringify(a.cells.map(c=>[c.x,c.y,c.z]).sort()));}
 const g=dungeonGraph15(b);eq(g.rooms.length,12);eq(g.edges.length,15);for(const id of g.rooms){ok(!ids.has(id));ids.add(id);}const reach=new Set([g.rooms[0]]);for(let k=0;k<12;k++)for(const e of g.edges)if(reach.has(e.from))reach.add(e.to);eq(reach.size,12);
 for(const e of g.edges.slice(9)){const v={...e,dimension:'aetherwilds_v1',resident:true,pending:false,ownerProof:true,revision:2};ok(optionalTransition15(b,v));eq(optionalTransition15(b,{...v,ownerProof:false}),null);eq(optionalTransition15(b,{...v,pending:true}),null);}}
eq(shapes.size,24);eq(ids.size,72);
console.log(JSON.stringify({checks,cells,walk,rooms:shapes.size,graphIdentities:ids.size}));
