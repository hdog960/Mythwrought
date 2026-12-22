import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {fixtureOverlays} from '../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {housePositions} from '../src/civilization/hearth-materializer.mjs';
import {resolvePack2BuilderAsset} from '../src/builder-assets/pack2.mjs';
import {openVillagePlacementStage} from '../src/civilization/placement-stage.mjs';
const h=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),sha=b=>createHash('sha256').update(b).digest('hex');
const id='r1:lighthouse:enchanted-forest:large:004',sourceVersion='d228b347a329887337269b0ddde9d6d364095962f7ed576abdd3b2170862b98e',doorPin='c73cdb3d980f5dc1116f532cc400b7ae4c4e4c1b44be2bf0817aa02852d7518f';
const evidence=new URL('../docs/developer-checkpoints/evidence/2026-12-22/briarwatch-forest-towns-260/artifacts/',import.meta.url);
const assets=new URL('../assets/civilization/',import.meta.url);
const raw=p=>{const b=fs.readFileSync(new URL(p,evidence));assert.equal(sha(b),p);return JSON.parse(b);};
const inputs=[
 ['a43e9ef690cb041ab4e94873ce68837b531828cca0f452306c79e1c373f633f9','06568b76704f4f1ca635edcc7384bb549466cb5aa5a1bcc5c745d69115b479ca','44c2005e4d60883c9851e42c25af3ac48cb4f712ffedcbe0189d4dd39ac47390'],
 ['9264d6d831e202ca59e8c5263dca6bd9b6a8e2708344d9b3da86bc3e81e1a57d','7ca607b83a4d65bad39d349a425365156bc2ee065767240661c62a7e78f9f86d','9e0b08bd6cda72c22724856290a43b4559812c86d6b3fe6989fefc5061e5a1a7'],
];
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async p=>new Response(fs.readFileSync(new URL(new URL(p).pathname.slice(1),assets)))});
test('current production source selects authentic authored Forest Town beacon, exact frozen paired door, both retained saved stages',async()=>{
 assert(stock.qualifiedVersions>=260);
 const row=stock.catalog.get(id);assert.deepEqual(row.settlements,['town']);assert.equal(row.sourceVersion,sourceVersion);assert.deepEqual(row.placement.orientations,[1]);assert(stock.catalog.query({biome:'enchanted-forest',settlement:'town',category:'lighthouse'}).includes(row));
 assert.equal(h(fixtureOverlays[id].pairedDoors),doorPin);
 for(const [request,pair,report] of inputs){
  const {site}=raw(request),p=raw(pair),r=raw(report);
  const bound=await stock.inspectReviewedForestTownBeacon({site,canonicalId:id,sourceVersion,turns:1});assert(bound);
  assert.equal(bound.state,'reviewed-town-source-ready');assert.equal(bound.placementAuthority,false);assert.equal(bound.role,'passive-public-access');
  assert.equal(bound.entry,row);assert.equal(h(bound.blueprint),sourceVersion);assert.equal(h(bound.mounted.doors),doorPin);
  assert.deepEqual(bound.mounted.staticPlacements,bound.blueprint.placements);assert.deepEqual(bound.mounted.doors,fixtureOverlays[id].pairedDoors);
  assert.deepEqual(stock.buildHearthsDoorSuccessor(bound.blueprint),bound.mounted);
  const [door]=bound.mounted.doors,pose=housePositions(bound.mounted,{...p.proposal.pose,entrances:[{facing:'east'}]});
  const cells=door.cells.map(pose.at),expected=resolvePack2BuilderAsset(door.asset,(door.yaw+1)%4,{open:door.initialOpen});
  assert.deepEqual(cells,r.beacon.cells);assert.deepEqual(expected.state,r.beacon.state);
  for(const rawStage of [p.placement,p.paving]){
   const {stage}=openVillagePlacementStage(rawStage,p.scope),pack=JSON.parse(stage.staged.pack2[0]);
   for(const cell of cells)assert.deepEqual(pack.cells.filter(c=>c.slice(0,3).join()===cell.join()),[[...cell,expected.blockId,expected.state]]);
  }
  assert.equal(stock.acceptsSite(site),false,'Do not grant complete Forest Town generation');
 }
});
test('wrong source, turn, class, biome, region or center refuses typed receipt before mount',async()=>{
 const site=raw(inputs[0][0]).site,good={site,canonicalId:id,sourceVersion,turns:1};
 for(const patch of [{sourceVersion:'f'.repeat(64)},{canonicalId:id.replace('004','001')},{turns:0},{site:{...site,classification:'village'}},{site:{...site,classification:'city'}},{site:{...site,biome:'snow'}},{site:{...site,center:[0,0,0]}},{site:{...site,id:'civ:surface-v1:1518278573:4:99999'}}])
  assert.equal(await stock.inspectReviewedForestTownBeacon({...good,...patch}),null);
 assert.equal(await stock.catalog.loadBlueprint(id,{settlement:'village',version:sourceVersion}),null);
});
