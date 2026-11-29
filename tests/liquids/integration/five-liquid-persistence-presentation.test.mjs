// Actual inherited five-liquid owner, persistence and draw composition.
// Controlled callbacks only; not mounted gameplay or GPU qualification.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiquidEngine} from '../../../src/liquids/core/engine.mjs';
import {WATER_DEFINITION} from '../../../src/liquids/water/physics/definition.mjs';
import {LAVA_DEFINITION,lavaQuantities} from '../../../src/liquids/lava/physics/definition.mjs';
import {ACID_DEFINITION,acidQuantities} from '../../../src/liquids/acid/physics/definition.mjs';
import {AMBER_SAP_DEFINITION} from '../../../src/liquids/amber-sap/physics/definition.mjs';
import {RESONANCE_DEFINITION,resonanceQuantities} from '../../../src/liquids/liquid-resonance/physics/definition.mjs';
import {physicalRegionAt} from '../../../src/world-height.mjs';
import {createLiquidOwnerHandoff} from '../../../src/liquids/core/owner-handoff.mjs';
import {createLiquidPersistence} from '../../../src/liquids/core/persistence.mjs';
import {buildLiquidMesh} from '../../../src/liquids/presentation/mesh.mjs';
import {planLiquidDraws} from '../../../src/liquids/presentation/draw-plan.mjs';
import {WATER_MATERIAL} from '../../../src/liquids/water/content/material.mjs';
import {LAVA_MATERIAL} from '../../../src/liquids/lava/content/material.mjs';
import {ACID_PRESENTATION_MATERIAL} from '../../../src/liquids/acid/content/presentation.mjs';
import {AMBER_SAP_RENDER_MATERIAL} from '../../../src/liquids/amber-sap/content/sites.mjs';
import {RESONANCE_MATERIAL} from '../../../src/liquids/liquid-resonance/content/presentation.mjs';

const defs=[WATER_DEFINITION,LAVA_DEFINITION,ACID_DEFINITION,AMBER_SAP_DEFINITION,RESONANCE_DEFINITION];
const quantities=[{},lavaQuantities(8,79),acidQuantities(8,600),{},resonanceQuantities(8,731)];
const materials=Object.fromEntries([WATER_MATERIAL,LAVA_MATERIAL,ACID_PRESENTATION_MATERIAL,AMBER_SAP_RENDER_MATERIAL,RESONANCE_MATERIAL].map(m=>[m.id,m]));
for(const y of [-210,-20,-4,-3,19,20,35,255,256])test('five-liquid detach, persistence, attach and mesh at Y='+y,()=>{
  const pts=defs.map((_,i)=>[-16+i,y,-1]),owner=physicalRegionAt(...pts[0]);
  let loaded=true;
  const cfg={definitions:defs,isLoaded:()=>loaded,isOpen:()=>true};
  const e=createLiquidEngine(cfg);
  for(let i=0;i<5;i++)assert.ok(e.insert(...pts[i],defs[i].id,8,quantities[i]));
  const initial=e.save(),handoff=createLiquidOwnerHandoff({...cfg,isOwnerLoaded:()=>loaded});
  const codec=createLiquidPersistence({worldId:'world-a',policyId:'five-v1',definitions:defs});
  const starting={version:1,resident:initial,parked:[]};
  loaded=false;
  const d=handoff.stage({state:starting,owner,mode:'detach'});
  assert.ok(d);assert.equal(d.movedCells,5);assert.equal(d.movedUnits,40);
  assert.equal(d.state.resident.cells.length,0);
  assert.deepEqual(d.state.parked[0].snapshot.cells,initial.cells);
  assert.equal(handoff.stage({state:d.state,owner,mode:'detach'}),null);
  assert.equal(handoff.stage({state:d.state,owner,mode:'attach'}),null);
  const side={...codec.migrateEngineSnapshot(initial),resident:d.state.resident,parked:d.state.parked,revision:1};
  const encoded=codec.encode(side),decoded=codec.decode(encoded);
  assert.equal(codec.encode(decoded),encoded);
  assert.deepEqual(decoded.parked[0].snapshot.cells,initial.cells);
  assert.throws(()=>codec.validate({...decoded,worldId:'other'}));
  assert.throws(()=>codec.validate({...decoded,parked:[...decoded.parked,...decoded.parked]}));
  loaded=true;
  const a=handoff.stage({state:{version:1,resident:decoded.resident,parked:decoded.parked},owner,mode:'attach'});
  assert.ok(a);assert.deepEqual(a.state.resident.cells,initial.cells);
  assert.equal(a.state.parked.length,0);assert.equal(handoff.stage({state:a.state,owner,mode:'attach'}),null);
  const e2=createLiquidEngine({...cfg,snapshot:a.state.resident});
  const m=buildLiquidMesh({engine:e2,isLoaded:()=>true,isOpen:()=>true,cells:pts,origin:pts[0]});
  assert.deepEqual(m.groups.map(g=>g.id),defs.map(d=>d.id));
  for(const g of m.groups){
    assert.ok(g.indices.length>0);assert.equal(g.positions.length/3,g.normals.length/3);
    assert.ok([...g.positions].every(Number.isFinite));
    assert.ok([...g.indices].every(i=>i<g.positions.length/3));
  }
  assert.deepEqual(e2.save(),a.state.resident);
});
for(let units=1;units<=8;units++)test('five actual materials and complete draw coverage at fill '+units,()=>{
  const engine=createLiquidEngine({definitions:defs,isLoaded:()=>true,isOpen:()=>true});
  const cells=defs.map((_,i)=>[i*2,0,0]);
  for(let i=0;i<5;i++)assert.ok(engine.insert(...cells[i],defs[i].id,units));
  const before=JSON.stringify(engine.save());
  const mesh=buildLiquidMesh({engine,isLoaded:()=>true,isOpen:()=>true,cells,origin:[0,0,0]});
  assert.equal(mesh.faceCount,30);
  for(const forward of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0]]){
    const p=planLiquidDraws({batches:[{id:'a',revision:1,mesh}],materials,camera:[0,3,0],forward});
    assert.equal(p.faces,30);assert.ok(p.opaque.every(x=>x.liquid==='lava'));
    assert.ok(p.transparent.every(x=>x.liquid!=='lava'));
    assert.equal(p.opaque.reduce((s,x)=>s+x.indexCount,0),36);
    assert.equal(p.transparent.reduce((s,x)=>s+x.indexCount,0),144);
    const seen=new Set();
    for(const c of [...p.opaque,...p.transparent])for(let j=c.firstIndex;j<c.firstIndex+c.indexCount;j+=6){
      const key=c.liquid+':'+j;assert.ok(!seen.has(key));seen.add(key);
    }
    assert.equal(seen.size,30);
  }
  assert.equal(JSON.stringify(engine.save()),before);
});
