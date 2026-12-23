import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {openM2World,planM2WorldChoice} from '../src/manual-biomes/m2-runtime-bridge.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../src/civilization/placement-save-repair.mjs';
import {inspectSettlementSnowPowder,inspectTerrainPreparationCell} from '../src/civilization/terrain-preparation-protection.mjs';
import {settlementCellProtected,settlementBiomeAt} from '../src/civilization/site-discovery.mjs';
import {inspectInitialSnowCover} from '../tools/civilization/initial-prestige-snow-cover.mjs';

// Real pristine v120 banks. This test checks source ownership only, without
// issuing a settlement plan, applying edits or granting a site.
const seed=-1763390187;
const before={"base":["{\"schema\":1,\"seed\":-1763390187,\"edits\":[]}","{\"version\":1,\"seed\":-1763390187,\"checksum\":\"c0361afb\",\"raw\":\"{\\\"schema\\\":1,\\\"seed\\\":-1763390187,\\\"edits\\\":[]}\"}",null],"profile":["{\"version\":1,\"checksum\":\"f9d304fa\",\"raw\":\"{\\\"kind\\\":\\\"mythwrought-generation-profile\\\",\\\"version\\\":1,\\\"generator\\\":\\\"mythwrought-world-ascension-v120\\\",\\\"seed\\\":-1763390187}\"}","{\"version\":1,\"checksum\":\"f9d304fa\",\"raw\":\"{\\\"kind\\\":\\\"mythwrought-generation-profile\\\",\\\"version\\\":1,\\\"generator\\\":\\\"mythwrought-world-ascension-v120\\\",\\\"seed\\\":-1763390187}\"}"],"pack2":[null,null,null],"manual14":[null,null],"pack5":[null,null,null],"pack3":[null,null]};
const site={"id":"civ:surface-v1:-1763390187:3:1","classification":"village","biome":"snow","center":[2750,9,1142],"radius":16,"minY":4,"maxY":10,"bearingSamples":22,"surfaceMaterials":[3,272],"waterSamples":0};
test('Snowbud preserves the landmark and rejects even one protected cell in a native crown',()=>{
  const storage=draftVillagePlacementStorage(seed,before);
  const {world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
  assert.equal(source,'primary');
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const banks=()=>readVillagePlacementSave(storage,seed,{includePack3:true});
  const current=()=>createHash('sha256').update(JSON.stringify(banks())).digest('hex')===
    '4fef0c05dd68a92a44d9e1b7952852327d72926b36a32e633d87233dc3899948';
  const reservedAt=(x,y,z)=>settlementBiomeAt(x,z,seed)!=='snow'||settlementCellProtected(world,x,y,z);
  const args={world,site,before,current,footprint:{min:[2765,1084],max:[2788,1109]},padY:9,clearHeight:16,reservedAt};
  const powder=[2764,10,1084],needle=[2764,12,1083],landmark=[2774,9,1082];
  const ids=()=>[powder,needle,landmark].map(p=>world.get(...p));
  assert.deepEqual(ids(),[271,407,3]);
  assert.equal(inspectTerrainPreparationCell(world,powder,'cut',{reservedAt}).ok,false);
  assert.equal(inspectSettlementSnowPowder(world,powder,{reservedAt}).ok,true);
  assert.equal(inspectSettlementSnowPowder(world,needle,{reservedAt}).ok,false);
  assert.equal(inspectSettlementSnowPowder(world,powder,{reservedAt:()=>undefined}).ok,false);
  const positive=inspectInitialSnowCover(args);
  assert.equal(positive.ok,true,JSON.stringify(positive));
  assert.deepEqual(Object.fromEntries(positive.record.snowS17.candidates.map(c=>[c.source,[c.root,c.cells.length]])),
    {s17:[[2764,9,1082],46],'frostbound-surface':[[2760,9,1096],98]});
  assert.equal(positive.removed.size,145);
  assert.ok(!positive.removed.has(landmark.join(',')));
  assert.equal(positive.removed.has('2764,9,1082'),false);
  const branch=[2764,13,1080];
  const reserved=inspectInitialSnowCover({...args,reservedAt:(...at)=>at.join(',')===branch.join(',')||reservedAt(...at)});
  assert.equal(reserved.ok,false);
  assert.match(reserved.reason,/reserved/);
  assert.equal(reserved.removed,undefined);
  assert.equal(inspectInitialSnowCover({...args,current:()=>false}).ok,false);
  const check=inspectTerrainPreparationCell(world,[2774,9,1083],'fill',{reservedAt});
  assert.equal(check.reason,'legacy-landmark');
  assert.deepEqual(check.at,landmark);
  assert.deepEqual(ids(),[271,407,3]);
  assert.deepEqual(banks(),before);
  assert.equal(world.edits.size,0);
});
