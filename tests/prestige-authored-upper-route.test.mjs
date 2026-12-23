import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {resolveHearthCell} from '../src/civilization/hearth-materializer.mjs';
import {checkAuthoredUpperRoute,openPendingPrestigeSources} from '../tools/civilization/pending-prestige-source.mjs';

const assets=new URL('../assets/civilization/',import.meta.url);
const stock=()=>openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
  fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');

test('admitted Temperate lighthouse, ordered stairs checked from unmodified source and overlay',async()=>{
  const prod=await stock(),id='r1:lighthouse:temperate:small:003';
  const version='6214b023dae640b7d180c1300e66307cad8ff65eb4db0c380792745d60938d99';
  const source=await prod.catalog.loadBlueprint(id,{settlement:'village',version});
  const mounted=prod.buildHearthsDoorSuccessor(source);
  assert.equal(sha(source),version);
  assert.deepEqual(checkAuthoredUpperRoute(source,mounted,0),{state:'source-consistent',stairs:10,turns:0});
  // Rotation arithmetic only. Stock still offers just the original turn.
  assert.equal(checkAuthoredUpperRoute(source,mounted,1).stairs,10);
  assert.deepEqual(prod.catalog.get(id).placement.orientations,[0]);
  assert.equal(checkAuthoredUpperRoute({},null,0),undefined);
  const invalid=(edit,reason)=>{
    const copy=structuredClone(source),route=copy.architecturalIdentity.upperRoute;
    const at=i=>copy.placements.find(p=>p.at.join()===route.stairs[i].at.join());
    edit(route,at);
    assert.throws(()=>checkAuthoredUpperRoute(copy,{staticPlacements:copy.placements},0),reason);
  };
  invalid((r,at)=>{
    assert.equal(r.stairs[3].yaw,0);
    at(3).orientation='none';
    assert.equal(resolveHearthCell(at(3)).orientation,0); // Former material-only check succeeds.
  },/unresolved-direction step 4/);
  invalid((r,at)=>{delete at(3).orientation;},/unresolved-direction step 4/);
  invalid((r,at)=>{at(0).orientation='east';},/direction-mismatch step 1/);
  invalid((r,at)=>{at(0).orientation='east';r.stairs[0].yaw=1;},/disconnected-approach step 1/);
  invalid(r=>{r.stairs[1].landing[1]++;},/inconsistent-landing step 2/);
  invalid(r=>{r.stairs.splice(1,1);},/disconnected-approach step 2/);
  invalid(r=>{r.upperWalk.shift();},/disconnected-upper-walk/);
  const overlay=structuredClone(mounted);
  overlay.staticPlacements.find(p=>p.at.join()==='17,1,12').orientation='north';
  assert.throws(()=>checkAuthoredUpperRoute(source,overlay,0),/direction-mismatch step 1/);
  assert.equal(sha(source),version);
});

test('pending source intake checks Slatecrown and reports symbolic Whisperroot steps without inventing a route',
  {skip:!process.env.BUILDER},async()=>{
  const pending=await openPendingPrestigeSources(process.env.BUILDER,await stock());
  const light=await pending.inspect('r1:lighthouse:mountain:medium:002');
  assert.equal(light.report.state,'pending-source-derived',light.report.reason);
  assert.equal(light.report.sourceVersion,'9a20b2f6d341dffc6fc609201750447e2fe6872af9bf76ddb200e51b8102b665');
  assert.deepEqual(light.report.upperRoute,{state:'source-consistent',stairs:15,turns:0});
  assert.equal(typeof light.forScreen,'function');
  const {report}=await pending.inspect('r2:theater:enchanted-forest:medium:01');
  assert.equal(report.sourceVersion,'4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13');
  assert.equal(report.state,'pending-source-derived',report.reason);
  assert.equal(report.upperRoute,undefined);
  assert.equal(report.authorFeedback.reason,'unresolved-symbolic-stairs');
  assert.deepEqual(report.authorFeedback.cells.map(c=>c.at),[[7,2,13],[21,2,13]]);
  assert.equal(report.targets.length,7);
  assert.equal(report.turnContracts.length,4);
  assert.equal(report.grantsPlacementAuthority,false);
});
