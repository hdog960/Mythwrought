import assert from 'node:assert/strict';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {dungeonRoom12,dungeonGraph12,dungeonAdvance12,LEGENDARIES12,legendaryIntent12} from '../src/aetherwilds/dungeons-twelve.mjs';
let checks=0,cells=0,walk=0;const ok=v=>{assert.ok(v);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},shapes=new Set();
for(let b=0;b<6;b++){for(let k=1;k<=3;k++){const a=dungeonRoom12(b,k),v=auditBuilding9(a);eq(v.grounded,v.cells);eq(v.walkable,v.reachable);ok(v.exit);cells+=v.cells;walk+=v.walkable;shapes.add(JSON.stringify(a.cells.map(c=>[c.x,c.y,c.z]).sort()));}
 const g=dungeonGraph12(b);eq(g.rooms.length,4);eq(g.edges.length,3);
 for(const e of g.edges){const v={...e,dimension:'aetherwilds_v1',resident:true,revision:2,pending:false,ownerProof:true};ok(dungeonAdvance12(b,v));eq(dungeonAdvance12(b,{...v,ownerProof:false}),null);eq(dungeonAdvance12(b,{...v,to:g.rooms[0]}),null);eq(dungeonAdvance12(b,{...v,pending:true}),null);}
}
eq(shapes.size,18);eq(LEGENDARIES12.length,6);
for(const d of LEGENDARIES12){for(const p of d.body)ok(p.w>0&&p.h>0&&p.d>0);const v={resident:true,biome:d.biome,arenaBound:true,distance:3};eq(legendaryIntent12(d.id,v).kind,'reposition');eq(legendaryIntent12(d.id,{...v,[d.condition]:true}).kind,'prepare-'+d.style);eq(legendaryIntent12(d.id,{...v,[d.condition]:true,windupComplete:true}).kind,'request-owner-legendary-attack');eq(legendaryIntent12(d.id,{...v,arenaBound:false}),null);}
console.log(JSON.stringify({checks,cells,walk,rooms:shapes.size,legendary:LEGENDARIES12.length}));
