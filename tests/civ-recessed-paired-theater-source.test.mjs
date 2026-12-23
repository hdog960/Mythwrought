import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {openPinnedBuilderSources} from '../tools/civilization/pinned-builder-sources.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {openPendingPrestigeSources} from '../tools/civilization/pending-prestige-source.mjs';
import {openPendingTheater,theaterInputs,hasDerivedRecessedTheaterPair,nativeTheaterContract} from '../tools/civilization/paired-theater-frontage.mjs';
const id='r2:theater:snow:small:02',version='807b885ca51c7415232e94e75d274a33b4f93d482394435e2cce80ed98f2c086';
test('exact nonarchived recessed pair derives all turns and keeps both original road leaves',{skip:!process.env.BUILDER},async()=>{
 const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async path=>new Response(await readFile(new URL('../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
 if(stock.catalog.get(id)?.sourceVersion){
  const frozen=await openPinnedBuilderSources(process.env.BUILDER),original=frozen.sources.get(id);
  const {blueprint,fixture}=await frozen.inherited.inspectPlacementSource(id,version);assert(!fixture);
  const load=name=>import(pathToFileURL(resolve(process.env.BUILDER,name)));
  const {createTradeFixtureContract}=await load('tools/building-pool/fixture-placement-contracts.mjs');
  const {traceTradeNavigation}=await load('tools/building-pool/trace-trade-navigation.mjs');
  const {placements,targets}=nativeTheaterContract(blueprint,original,createTradeFixtureContract,traceTradeNavigation);
  assert.deepEqual(placements.map(p=>p.orientations[0]),[0,1,2,3]);
  for(const c of placements)assert.deepEqual(c.entrances,[15,16].map(x=>({at:[x,2,2],facing:'north',road:true})));
  assert.equal(targets.length,4);return;
 }
 const {report}=await (await openPendingPrestigeSources(process.env.BUILDER,stock)).inspect(id);
 assert.equal(report.state,'pending-source-derived',report.reason);
 assert.equal(report.sourceVersion,version);assert.deepEqual(report.turnContracts.map(t=>t.turns),[0,1,2,3]);
 const source=report.initialRequest.source,handle=await openPendingTheater(process.env.BUILDER,source);
 const input=theaterInputs(handle,source,{classification:'village',biome:'snow'});
 assert.equal(input.placements.length,4);
 for(const c of input.placements)assert.deepEqual(c.entrances,[15,16].map(x=>({at:[x,2,2],facing:'north',road:true})));
 assert.equal(input.targets.length,4);
});

test('recessed pair refuses a missing sill, blocked apron, separated leaves and short clearance',()=>{
 const fixture=()=>({category:'theater',extents:{x:34},openings:[15,16].map(x=>({type:'entrance',x,y:2,z:2,clearHeightCells:3,doorSymbol:'pack2:020'})),voxels:[15,16].map(x=>({x,y:1,z:2,kind:'floor'}))});
 assert.ok(hasDerivedRecessedTheaterPair(fixture()));
 const noLip=fixture();noLip.voxels.pop();assert.equal(hasDerivedRecessedTheaterPair(noLip),false);
 const blocked=fixture();blocked.voxels.push({x:16,y:0,z:1,kind:'foundation'});assert.equal(hasDerivedRecessedTheaterPair(blocked),false);
 const split=fixture();split.openings[1].x=17;split.voxels[1].x=17;assert.equal(hasDerivedRecessedTheaterPair(split),false);
 const short=fixture();short.openings[1].clearHeightCells=2;assert.equal(hasDerivedRecessedTheaterPair(short),false);
 assert.throws(()=>nativeTheaterContract(fixture(),{version:'not-a-source-pin'}),/obstructed original/);
});