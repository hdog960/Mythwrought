import assert from 'node:assert/strict';
import {architecture21,catalog21,census21} from '../src/aetherwilds/architecture-twentyone.mjs';
import {auditBuilding9} from '../src/aetherwilds/architecture-nine.mjs';
import {auditCatalog16} from '../src/aetherwilds/catalog-sixteen.mjs';
import {allocation17} from '../src/aetherwilds/materials-seventeen.mjs';
let checks=0,cells=0,walk=0,stations=0;
const ok=(v,m)=>{assert.ok(v,m);checks++;},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++;};
for(let b=0;b<6;b++)for(let k=0;k<6;k++){
 const a=architecture21(b,k),v=auditBuilding9(a),map=new Set(a.cells.map(c=>[c.x,c.y,c.z].join(','))),palette=new Set(allocation17()[b].ids);
 eq(v.cells,v.grounded,a.id+' ground');eq(v.walkable,v.reachable,a.id+' access');ok(v.exit,a.id+' exit');
 for(const c of a.cells)ok(palette.has(c.material),a.id+' material');
 for(const s of a.stations){const {x,y,z}=s.approach;ok(map.has([x,0,z].join(',')),a.id+' station floor');ok(!map.has([x,y,z].join(','))&&!map.has([x,y+1,z].join(',')),a.id+' station clearance');ok(map.has([s.fixture.x,1,s.fixture.z].join(',')),a.id+' station geometry');stations++;}
 cells+=v.cells;walk+=v.walkable;
}
const report=auditCatalog16(catalog21()),census=census21();eq(report.total,354);eq(report.unique,354);eq(report.duplicates,[]);
eq(census.map(c=>[c.ordinary,c.aerial,c.underground,c.skull,c.camp]),[[40,10,8,0,0],[40,10,8,0,0],[40,10,8,0,0],[40,10,8,0,0],[40,10,8,0,0],[40,10,8,3,3]]);
console.log(JSON.stringify({checks,cells,walk,stations,report,census}));
