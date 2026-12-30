import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {exactStockWorkshop} from '../src/civilization/exact-stock-workshop-lineage.mjs';
import {historicalMaterialWorkshops,materialWorkshops,materialWorkshopForPlot} from '../src/civilization/original-material-workshops.mjs';
import {frozenAlphaBuildingDisposition,allowsNewAlphaBuilding} from '../src/civilization/alpha-building-scope.mjs';
import {deriveStockWorkshop,requireStockWorkshopSuccessor} from '../tools/civilization/exact-stock-workshop.mjs';
const ids=['r3a:carpenter:desert:small:1','r3a:carpenter:enchanted-forest:medium:1','r3a:carpenter:desert:small:2','r3a:carpenter:enchanted-forest:small:2','r3a:carpenter:mountain:small:2'];
test('only exact new source can enter new preparation, old binding remains historical with no credit',()=>{
 assert.equal(materialWorkshops.length,historicalMaterialWorkshops.length);
 for(const id of ids){
  const s=exactStockWorkshop(id),old=historicalMaterialWorkshops.find(r=>r.canonicalId===id),next=materialWorkshops.find(r=>r.canonicalId===id);
  assert.equal(old.sourceVersion,s.old);assert.equal(old.placementContractSha256,s.oldContract);
  assert.equal(frozenAlphaBuildingDisposition(id,s.old),'alpha');assert.equal(frozenAlphaBuildingDisposition(id,s.next),undefined);
  assert(!allowsNewAlphaBuilding(old));assert(allowsNewAlphaBuilding(next));assert.equal(next.sourceVersion,s.next);
  assert.equal(next.priorRoleCredit,false);assert.equal(next.priorPlacementCredit,false);
  assert.equal(materialWorkshopForPlot({...next,turns:0}),next);
  assert.equal(materialWorkshopForPlot({...old,turns:0}),undefined);
  assert.equal(materialWorkshopForPlot({...next,turns:1}),undefined);
  assert.deepEqual(next.route,old.route);assert.deepEqual(next.fixtures,old.fixtures);
  assert(!allowsNewAlphaBuilding({...next,sourceVersion:'0'.repeat(64)}));
 }
 assert.equal(exactStockWorkshop('r3a:carpenter:desert:small:3'),undefined);
 assert.equal(exactStockWorkshop('r3a:carpenter:snow:large:1'),undefined);
});
const snapshots=process.env.STOCK_WORKSHOP_SNAPSHOTS;
const builder=process.env.BUILDER;
test('exact transfer rejects wrong ID, wrong source, missing brace, stale or foreign contract',{skip:!snapshots&&!builder},async()=>{
 let inherited,createPlacementContract,originalModulePlacement;
 if(builder){const {openPinnedBuilderSources}=await import('../tools/civilization/pinned-builder-sources.mjs');({inherited}=await openPinnedBuilderSources(builder));({createPlacementContract}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs'))));({originalModulePlacement}=await import('../src/civilization/original-module-placement-contract.mjs'));}
 for(const [i,id] of ids.entries()){
  const s=exactStockWorkshop(id),old=snapshots?JSON.parse(readFileSync(resolve(snapshots,'original-'+[302,305,303,307,312][i]+'.json'))):(await inherited.inspectPlacementSource(id,s.old)).blueprint;
  const next=deriveStockWorkshop(id,old);
  const actualContract=(b,sourceVersion)=>{const {width,height,depth}=b.envelope,foundations=b.modules.find(m=>m.role==='foundation').cells.map(([x,,z])=>[x,z]);return{canonicalId:b.id,sourceVersion,dimensions:[width,height,depth],foundations,entrances:b.openings.map(({x,y,z,facing})=>({at:[x,y,z],facing,road:true})),orientations:[0],surfaceKinds:[b.biome],setbacks:1,maxFoundationDepth:4,maxFoundationCells:foundations.length*4,maxSurfaceRise:4};};
  const contract=builder?createPlacementContract(originalModulePlacement(next,s.next,next.biome)):actualContract(next,s.next);
  requireStockWorkshopSuccessor(id,next,contract);
  assert.throws(()=>deriveStockWorkshop('wrong',old));
  assert.throws(()=>deriveStockWorkshop(id,next));
  const altered=structuredClone(old);altered.modules.find(m=>m.id===s.stock[0].module).cells[s.stock[0].row][3]='pack2:013';
  assert.throws(()=>deriveStockWorkshop(id,altered));
  const missing=structuredClone(next);missing.modules.find(m=>m.id===s.braces.at(-1).module).cells.pop();
  assert.throws(()=>requireStockWorkshopSuccessor(id,missing,contract));
  assert.throws(()=>requireStockWorkshopSuccessor(id,next,{...contract,maxFoundationDepth:8}));
  assert.throws(()=>requireStockWorkshopSuccessor(id,next,{...contract,sourceVersion:s.old}));
  assert.throws(()=>requireStockWorkshopSuccessor('wrong',next,contract));
 }
});
