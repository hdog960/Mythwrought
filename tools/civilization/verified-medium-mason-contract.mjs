import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {stonemasonForPlot} from '../../src/civilization/original-stonemasons.mjs';
import {resolveManualFivePackAsset} from '../../src/builder-assets/manual-five-pack.mjs';
// A known-source contract is not a source admission or a replacement for raw source/witness verification.
// Keep medium cases explicitly pinned; other sizes retain the existing small-fixture policy.
const known=new Map([
 ['r3a:stonemason:temperate:medium:1',{version:'f800c04400e30dfa0dc05a8fd8a086a63d014767998d2e349e73a9f9292c28ad',contract:'8fa1914e33e9ab2a443377be5865eab7a63c0d41a6f6141f3b34d1eefe5540fa',biome:'temperate',route:28,fixtures:[[6,2,5],[19,2,21]]}],
 ['r3a:stonemason:desert:medium:1',{version:'969b037d3461e2ff77daeaa748afef8acfc8b5c48dff529707b9a3e96972aa02',contract:'f43fef95bafa872bf7b94da47da93af6eb1140ea9acac32f6bf19af8b11fd444',biome:'desert',route:31,fixtures:[[6,2,5],[21,2,22]]}],
]);
export function verifiedMediumMasonContract(row,blueprint){
 const k=known.get(row?.canonicalId);if(!k)return null;
 assert.deepEqual([row.sourceVersion,row.placementContractSha256,row.biome,row.occupation,row.classification,row.turns],[k.version,k.contract,k.biome,'stonemason','town',0]);
 assert.deepEqual([blueprint.id,blueprint.type,blueprint.biome,blueprint.size],[row.canonicalId,'stonemason',k.biome,'medium']);
 assert.equal(row.route.length,k.route);
 assert.deepEqual(row.fixtures.map(f=>[f.at,f.numericId,f.orientation,f.variant]),k.fixtures.map(at=>[at,15,0,'lower']));
 const selected=k.fixtures.map(at=>blueprint.modules.flatMap(m=>m.cells).filter(c=>c.slice(0,3).join()===at.join()));
 assert(selected.every(x=>x.length===1),'exact stock fixture cell required');
 for(const [c]of selected)assert(c[3]==='pack1:007'&&c[4]?.orientation==='north'&&Object.keys(c[4].state??{}).length===0);
 return Object.freeze({size:'medium',route:k.route,fixtureKeys:Object.freeze(k.fixtures.map(at=>at.join()))});
}
// Exact large source remains independently pinned; this metadata gate never
// qualifies a job. The enclosing reader authenticates raw source, full native,
// installed workday and cold custody before producing a functional receipt.
const desertLarge=Object.freeze({id:'r3a:stonemason:desert:large:1',version:'5f9a671e9209e2701faa41bcc6a8a7f7c6bb65ccbd900c34c6a23ac8ca64425a',contract:'d644f2d9e8ef8fbb1963d073f0d9120effc8128ac3564930f853d5808c949dbd',biome:'desert',route:40,fixtures:Object.freeze([{at:Object.freeze([6,2,5]),numericId:15,asset:'pack1:007'},{at:Object.freeze([28,2,24]),numericId:18,asset:'pack1:010'}].map(Object.freeze))});
const snowLarge=Object.freeze({id:'r3a:stonemason:snow:large:1',version:'be588d6e733301204942767d7b404c141309ea189dd05efe36934dba25d949c3',contract:'9c30ecfbe86be6277e1e570b4733ca886e86f713080ad42e3844f4ecc89f6919',biome:'snow',route:45,fixtures:Object.freeze([{at:Object.freeze([6,2,5]),numericId:15,asset:'pack1:007'},{at:Object.freeze([28,2,29]),numericId:15,asset:'pack1:007'}].map(Object.freeze))});
const temperateLarge=Object.freeze({id:'r3a:stonemason:temperate:large:1',version:'d07c250a95fa40f0ea6476a8208573f873e5bd684c1628e6aa10c7b67bb3cfeb',contract:'d86005e5d787d80daae9ddb421985f556fb9355bf993195ddef41945cb301928',biome:'temperate',route:44,fixtures:Object.freeze([{at:Object.freeze([6,2,6]),numericId:15,asset:'pack1:007'},{at:Object.freeze([26,2,31]),numericId:15,asset:'pack1:007'}].map(Object.freeze))});
export function verifiedRegisteredMasonShape(row,blueprint){
 if(row?.sourceLineage==='stock-preserving-overhead-capital-successor'){
  const registered=stonemasonForPlot({canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,turns:0});
  assert.deepEqual(row,registered);assert.equal(row.priorRoleCredit,false);assert.equal(row.priorPlacementCredit,false);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'),row.sourceVersion);
  assert.deepEqual([blueprint.id,blueprint.type,blueprint.biome,blueprint.size],[row.producerId??row.canonicalId,'stonemason',row.biome,row.canonicalId.split(':')[3]]);
  const cells=blueprint.modules.flatMap(m=>m.cells),fixtureAssets={};
  assert(row.fixtures.length>0);
  for(const f of row.fixtures){const selected=cells.filter(c=>c.slice(0,3).join()===f.at.join());assert.equal(selected.length,1);const c=selected[0];assert(c[4]?.orientation==='north'&&Object.keys(c[4].state??{}).length===0&&f.orientation===0&&f.variant==='lower');const actual=resolveManualFivePackAsset(c[3],{orientation:f.orientation,variant:f.variant});assert.equal(actual.numericId,f.numericId);fixtureAssets[f.at.join()]=Object.freeze({numericId:f.numericId,asset:c[3]});}
  return Object.freeze({size:blueprint.size,route:row.route.length,fixtureKeys:Object.freeze(Object.keys(fixtureAssets)),fixtureAssets:Object.freeze(fixtureAssets)});
 }
 const large=[desertLarge,snowLarge,temperateLarge].find(x=>x.id===row?.canonicalId);
 if(!large){const m=verifiedMediumMasonContract(row,blueprint);return m&&Object.freeze({...m,fixtureAssets:Object.freeze(Object.fromEntries(m.fixtureKeys.map(k=>[k,Object.freeze({numericId:15,asset:'pack1:007'})]))) });}
 assert.deepEqual([row.sourceVersion,row.placementContractSha256,row.biome,row.occupation,row.classification,row.turns],[large.version,large.contract,large.biome,'stonemason','town',0]);
 assert.deepEqual([blueprint.id,blueprint.type,blueprint.biome,blueprint.size],[large.id,'stonemason',large.biome,'large']);
 assert.equal(row.route.length,large.route);
 assert.deepEqual(row.fixtures.map(f=>[f.at,f.numericId,f.orientation,f.variant]),large.fixtures.map(f=>[f.at,f.numericId,0,'lower']));
 const cells=blueprint.modules.flatMap(m=>m.cells);
 for(const f of large.fixtures){const selected=cells.filter(c=>c.slice(0,3).join()===f.at.join());assert.equal(selected.length,1,'exact large fixture cell required');const c=selected[0];assert(c[3]===f.asset&&c[4]?.orientation==='north'&&Object.keys(c[4].state??{}).length===0);}
 return Object.freeze({size:'large',route:large.route,fixtureKeys:Object.freeze(large.fixtures.map(f=>f.at.join())),fixtureAssets:Object.freeze(Object.fromEntries(large.fixtures.map(f=>[f.at.join(),Object.freeze({numericId:f.numericId,asset:f.asset})])))});
}