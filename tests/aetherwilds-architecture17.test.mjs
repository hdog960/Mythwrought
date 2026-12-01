import assert from 'node:assert/strict';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {catalog16,auditCatalog16} from '../src/aetherwilds/catalog-sixteen.mjs';
import {architecture17} from '../src/aetherwilds/architecture-seventeen.mjs';
let checks=0,cells=0,walk=0,aerial=0;const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b)=>{assert.deepEqual(a,b);checks++;},rows=[];
for(let b=0;b<6;b++)for(let k=0;k<6;k++){const a=architecture17(b,k),v=auditBuilding9(a);ok(v.cells===v.grounded,a.id+' support');ok(v.walkable===v.reachable,a.id+' access '+JSON.stringify(v));ok(v.exit,a.id);cells+=v.cells;walk+=v.walkable;aerial+=+a.aerial;rows.push(a);}
const report=auditCatalog16([...catalog16(),...rows]);eq(report.total,210);eq(report.unique,210);eq(report.duplicates,[]);eq(aerial,6);
console.log(JSON.stringify({checks,cells,walk,aerial,report}));
