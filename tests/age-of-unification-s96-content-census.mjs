import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {catalog21} from '../aw-source/src/aetherwilds/architecture-twentyone.mjs';
import {SYMBOLS} from '../aw-source/src/aetherwilds/material-port.mjs';
import {BIOMES} from '../aw-source/src/aetherwilds/provider.mjs';
import {censusAWContent} from '../src/age-of-integration/aw-symbolic-content-census.mjs';
let assertions=0;const eq=(a,b)=>{assertions++;assert.deepEqual(a,b);},sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const rows=catalog21(),c=censusAWContent(rows,SYMBOLS,BIOMES);
eq(c.plans.length,354);eq(c.registered,false);eq(c.placed,false);
const planHashes=c.plans.map(({id,tuples,...p})=>({id,...p,sha256:sha(tuples)}));
eq(new Set(planHashes.map(p=>p.sha256)).size,354);
let independentCells=0,materialIncidences=0;const independent=new Map();
for(const r of rows){const p=c.plans.find(p=>p.id===r.id);eq(p.cells,r.cells.length);const tally=Object.create(null);for(const v of r.cells){independentCells++;tally[v.material]=(tally[v.material]??0)+1;independent.set(v.material,(independent.get(v.material)??0)+1);}eq(Object.fromEntries(p.materialCounts),{...tally});materialIncidences+=Object.keys(tally).length;}
for(const m of c.materials)eq(m.cells,independent.get(m.id));
eq(c.regions.reduce((n,r)=>n+r.cells,0),independentCells);eq(c.materials.reduce((n,r)=>n+r.cells,0),independentCells);eq(c.materials.reduce((n,r)=>n+r.plans,0),materialIncidences);
const reverse=censusAWContent(rows.slice().reverse().map(r=>({...r,cells:r.cells.slice().reverse()})),SYMBOLS,BIOMES);
eq(sha(reverse),sha(c));eq(c.regions.map(r=>r.buildings),[58,58,58,58,58,64]);
for(const r of [{...rows[0],cells:[...rows[0].cells,rows[0].cells[0]]},{...rows[0],cells:[{...rows[0].cells[0],material:'aw:unregistered-fixture'}]},{...rows[0],cells:[{...rows[0].cells[0],material:'aw:air'}]}]){assert.throws(()=>censusAWContent([r],SYMBOLS,BIOMES));assertions++;}
console.log('S96 AW symbolic content census',JSON.stringify({assertions,plans:planHashes.length,distinctMaterialGeometryHashes:new Set(planHashes.map(p=>p.sha256)).size,independentCells,materialIncidences,usedSymbols:c.materials.length,unreferencedSymbols:c.unreferencedSymbols.length,regions:c.regions.map(r=>({...r,materials:r.materials.length})),stationRoles:c.stationRoles,censusHash:sha(c),planManifestHash:sha(planHashes),materials:c.materials,registered:false,placed:false}));
