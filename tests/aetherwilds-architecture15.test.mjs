import assert from 'node:assert/strict';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {architecture15,MATERIAL15} from '../src/aetherwilds/architecture-fifteen.mjs';
let checks=0,cells=0,walk=0,underground=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},shapes=new Set();
for(let b=0;b<6;b++)for(let k=0;k<6;k++){const a=architecture15(b,k),v=auditBuilding9(a);ok(v.grounded===v.cells,a.id+' grounded');ok(v.walkable===v.reachable,a.id+' access '+JSON.stringify(v));ok(v.exit,a.id);for(const c of a.cells)ok(MATERIAL15.some(m=>m[0]===c.material));cells+=v.cells;walk+=v.walkable;underground+=+a.underground;shapes.add(JSON.stringify(a.cells.map(c=>[c.x,c.y,c.z]).sort()));}eq(shapes.size,36);eq(underground,6);
console.log(JSON.stringify({checks,cells,walk,structures:shapes.size,underground,surface:shapes.size-underground}));
