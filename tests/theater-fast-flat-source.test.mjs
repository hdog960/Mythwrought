import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';import {openPendingPrestigeSources} from '../tools/civilization/pending-prestige-source.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint} from '../tools/civilization/pinned-builder-sources.mjs';
import {inspectOrdinaryPassiveTheaterSource,theaterAudience} from '../tools/civilization/ordinary-theater-admission-ticket.mjs';import {flatTheaterAudience,theaterFastSourceChoices} from '../tools/civilization/theater-fast-route-complement.mjs';
const builder=process.env.BUILDER,rows=[
 ['r2:theater:enchanted-forest:small:02','enchanted-forest','public audience'],
 ['r2:theater:mountain:medium:02','mountain','public audience'],
 ['r2:theater:temperate:medium:02','temperate','audience'],
];
test('three exact pending passive authored flat theaters receive five real same-height named targets, never placement authority',{skip:!builder},async()=>{
 const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async p=>new Response(await readFile(new URL('../assets/civilization/'+new URL(p).pathname.slice(1),import.meta.url)))}),pending=await openPendingPrestigeSources(builder,stock);
 for(const [id,biome,name] of rows){
  const {report}=await pending.inspect(id);assert.equal(report.state,'pending-source-derived');
  assert.deepEqual(report.ordinaryClasses,['village']);
  // Only source/class introspection; this deliberately does not create a bound request or a world/site grant.
  const source=await inspectOrdinaryPassiveTheaterSource(builder,{producer:'frozen-builder',source:report.initialRequest.source,site:{classification:'village',biome}});
  assert.equal(source.handle.targets,5);assert.equal(theaterAudience(source.blueprint).name,name);assert.equal(flatTheaterAudience(source.blueprint).name,name);assert.deepEqual(theaterFastSourceChoices(source.blueprint,source.fastStairs),[]);
  for(const change of [b=>b.routeTargets.pop(),b=>b.openings.push({...b.openings[0]}),b=>b.voxels[0].job='invented',b=>b.voxels[0].shapeRotationStatus='unresolved-symbolic',b=>b.routeTargets[0].y++]){const copy=structuredClone(source.blueprint);change(copy);assert.throws(()=>flatTheaterAudience(copy));}
 }
 const frozen=await openPinnedBuilderSources(builder);
 for(const id of ['r2:theater:snow:small:01','r2:theater:desert:medium:03','r2:theater:enchanted-forest:medium:02']){
  const {blueprint}=await readPinnedBlueprint(frozen.inherited,frozen.sources.get(id));assert.equal(flatTheaterAudience(blueprint),null);assert.throws(()=>theaterFastSourceChoices(blueprint,[]));
 }
});
