// Negative screen only. A physically walkable workplace can still start
// outside the surface source window. Window membership never proves residency.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {villageBakeryForPlot} from '../../src/civilization/original-village-bakeries.mjs';
import {tradePlacementTransform} from '../../src/civilization/trade-materializer.mjs';
import {sectionWindow,sectionChunkRadius} from '../../src/depth.mjs';
import {chunkWindow} from '../../src/voxel.mjs';
import {physicalRegionAt,runtimeMeshKey,runtimeSectionForY} from '../../src/world-height.mjs';
import {routeOwners} from './workday-observer.mjs';

const centre=([x,y,z])=>[x+.5,y,z+.5];
const key=p=>physicalRegionAt(...p.map(Math.floor)).key;

// Before a fit, only the fixed home is tested. After mounting, use the actual
// fitted course, including doorway offsets, swept body and floor support.
export function bakeryRouteWindow(plot,mounted){
  const row=villageBakeryForPlot(plot);
  assert(row&&!row.routeOffset&&plot.turns===0&&plot.origin?.length===3&&plot.origin.every(Number.isSafeInteger),
    'Expected an exact registered bakery plot');
  const at=tradePlacementTransform(row,plot), counter=at(row.publicCell), aside=at(row.publicCourse.at(-2));
  const home=centre(at(row.route[0]));
  const route=mounted===undefined?[home]:mounted.route;
  if(mounted!==undefined){
    assert.deepEqual(mounted.publicCell,counter);
    assert.equal(route.length,row.route.length);
    assert.deepEqual(route[0],home);
    assert.deepEqual(route.at(-1),centre(at(row.route.at(-1))));
    for(const p of route)assert(Array.isArray(p)&&p.length===3&&p.every(Number.isFinite));
    // Bound the sweep even for untrusted diagnostic input.
    const {x,y,z}=row.extents;
    for(const p of route)assert(p.every((v,i)=>v>=plot.origin[i]&&v<plot.origin[i]+[x,y,z][i]),'Route outside bakery');
  }
  const owners=routeOwners(route,row.appearance);
  const seats=[counter,aside].map((tile,i)=>{
    const [x,y,z]=centre(tile), sections=sectionWindow(y,false);
    const ground=new Set(chunkWindow(x,z,sectionChunkRadius(0,sections[0])).map(c=>runtimeMeshKey(c.cx,c.cz,0)));
    const missing=runtimeSectionForY(y)===0 ? owners.filter(o=>runtimeSectionForY(o.cell[1])===0&&!ground.has(o.key)).map(o=>o.key):[];
    return {phase:i?'refill-away':'first-shift',tile,key:key(tile),missing};
  });
  const outside=seats.some(s=>s.missing.length);
  return {basis:mounted?'mounted':'home-only',home,homeKey:key(home),keys:owners.map(o=>o.key),seats,
    decision:outside?'fresh-candidate-required':'requires-live-check',installedProof:false};
}

export function screenNative(native){
  const results=native.results.filter(x=>x.state==='native-placement'&&x.accepted?.interiors?.role==='baker');
  assert.equal(results.length,1,'Select one native bakery result');
  const [{canonicalId,sourceVersion,accepted:p}]=results;
  const {plot,scope}=p.publicApproachCourse;
  assert.deepEqual([scope.seed,scope.site,scope.generator,plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],
    [native.seed,native.site.id,native.generator,canonicalId,sourceVersion,p.origin,p.turns]);
  assert(p.interiors.nativeWorkday);
  return {scope,canonicalId,sourceVersion,origin:plot.origin,...bakeryRouteWindow(plot,p.interiors.nativeWorkday)};
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  assert.equal(process.argv.length,3,'Pass NATIVE_REPORT');
  const outcome=screenNative(JSON.parse(readFileSync(process.argv[2],'utf8')));
  console.log(JSON.stringify(outcome,null,2));
  if(outcome.decision==='fresh-candidate-required')process.exitCode=2;
}
