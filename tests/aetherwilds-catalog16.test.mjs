import assert from 'node:assert/strict';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {architecture16,MATERIAL16} from '../src/aetherwilds/architecture-sixteen.mjs';
import {catalog16,normalizedShape16,auditCatalog16} from '../src/aetherwilds/catalog-sixteen.mjs';
let checks=0,cells=0,walk=0,aerial=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;};
for(let b=0;b<6;b++)for(let k=0;k<5;k++){const a=architecture16(b,k),v=auditBuilding9(a);ok(v.cells===v.grounded,a.id+' support');ok(v.walkable===v.reachable,a.id+' walk '+JSON.stringify(v));ok(v.exit,a.id);for(const c of a.cells)ok(MATERIAL16.some(m=>m[0]===c.material));cells+=v.cells;walk+=v.walkable;aerial+=+a.aerial;}
const all=catalog16(),report=auditCatalog16(all);eq(all.length,174);eq(new Set(all.map(v=>v.id)).size,174);eq(aerial,6);
const a=architecture16(0,0);eq(normalizedShape16(a),normalizedShape16({...a,cells:a.cells.map(c=>({...c,x:-c.z+17,z:c.x-11,y:c.y+8}))}));
ok(report.duplicates.every(g=>g.every(id=>!id.startsWith('aw:architecture16:'))));
console.log(JSON.stringify({checks,cells,walk,aerial,report}));
