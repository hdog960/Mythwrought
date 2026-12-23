import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {openPendingPrestigeSources} from '../tools/civilization/pending-prestige-source.mjs';
import {openOrdinaryDesertProduction} from '../src/civilization/ordinary-desert-production.mjs';
import {readVillagePlacementSave,villagePlacementSaveKeys} from '../src/civilization/placement-save-repair.mjs';
import {mountSettlementConstruction} from '../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite} from '../src/civilization/site-discovery.mjs';
import {BLOCK,baseBlock} from '../src/voxel.mjs';
import {planInitialPrestigeFrontage} from '../tools/civilization/plan-initial-prestige-frontage.mjs';

const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Synthetic stone with one interior depression. No generated parcel, site grant or staged output.
function fixture(item,obstacle) {
  const seed=1518278573, district={trees:[],get:(_x,_y,_z,legacy)=>legacy};
  let cx,cz;
  const pit=(x,z)=>Math.abs(x-cx-12)<=3&&Math.abs(z-cz-13)<=3;
  const get=(x,y,z)=>obstacle==='water'&&x===cx-2&&y===18&&z===cz-31?76:
    y<=(pit(x,z)?10:18)?BLOCK.STONE:BLOCK.AIR;
  const base={seed,edits:new Map(),generationProfile:{generator:'mythwrought-world-ascension-v120'},
    naturalUnderworldCutAt:()=>false,environmentCaves:{get:()=>undefined},shatteredPeaksTerraceTopY:()=>undefined,
    shatteredPeaksDiscoveryReserves:()=>false,liveDistrictAt:()=>district,naturalAndLandmarkBlock:get,
    surfaceLandmarkReserved:(x,y,z)=>obstacle==='protected'&&x===cx-1&&y===18&&z===cz-31,
    legacyBlockAt:(x,y,z)=>baseBlock(x,y,z,seed)};
  const world={base,seed,get,edits:base.edits,pack2Cells:new Map(),getPack2State:(...at)=>get(...at)===76?{id:76,source:true}:null,
    pack2Snapshot:()=>({cells:[]}),save:()=>({edits:[],control:true})};
  const key=villagePlacementSaveKeys(seed).base[0];
  const storage={getItem:k=>k===key?JSON.stringify(world.save()):null,
    setItem:()=>assert.fail('write'),removeItem:()=>assert.fail('remove')};
  mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
  const beforeSha256=hash(readVillagePlacementSave(storage,seed,{includePack3:true}));
  const site=discoverProceduralSettlementSite(world,0,1);
  assert.equal(site?.biome,'enchanted-forest');
  [cx,,cz]=site.center;
  const {canonicalId,sourceVersion,contractSha256:placementContractSha256,candidate}=item.report;
  const source={canonicalId,sourceVersion,placementContractSha256};
  const catalog=item.forScreen(candidate,site);
  return {catalog,world,storage,site,source,siteSha256:hash(site),beforeSha256,
    bounds:{radius:1,exactOrigin:[cx-32,19,cz-32],maxColumns:4096,targetScores:4,maxChecks:4},
    buildHearthsDoorSuccessor:()=>assert.fail('a hill preview cannot stage a placement')};
}


test('a three-cell recess preserves both natural treads through a bounded hill proposal',async t=>{
  assert(process.env.BUILDER);
  const assets=new URL('../assets/civilization/',import.meta.url);
  const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
  const id='r1:greenhouse:enchanted-forest:medium:003';
  const item=await (await openPendingPrestigeSources(process.env.BUILDER,stock)).inspect(id);
  t.diagnostic(JSON.stringify(item.report));
  assert.equal(item.report.sourceVersion,'eafa15a9329a833c403513b14000599f16960c4dcd05fdf47f4bfbc17027e79a');
  assert.equal(item.report.state,'pending-source-derived');
  assert.equal(item.report.contacts,3134);
  assert.equal(item.report.contractSha256,'f4ccead8bc97877975228f69c44d6032c4da35579de2339365281c1d3608dc95');
  const input=fixture(item);
  const result=await planInitialPrestigeFrontage(input);
  assert.equal(result.state,'hill-proposal-needs-independent-review',JSON.stringify(result.metrics));
  const p=result.hillPreview;
  const [x,,z]=input.bounds.exactOrigin;
  assert.deepEqual(p.approach.slice(0,3),[[x+31,20,z+2],[x+31,19,z+1],[x+31,19,z]]);
  assert(p.brush.edits.every(({at:[a,,b]})=>a!==x+31||![z,z+1].includes(b)));
  assert(p.road.cells.length&&p.walk.forward.ok&&p.walk.reverse.ok);
  assert.equal(p.checkedContacts,3134);
  assert.equal(p.grantsAuthority,false);
  assert.equal(result.pair,undefined);
  assert.equal(input.beforeSha256,hash(readVillagePlacementSave(input.storage,input.world.seed,{includePack3:true})));
  assert.equal(result.metrics.brush.attempts.length,1);
  t.diagnostic(JSON.stringify({terrain:'synthetic',proposal:hash(p),approach:p.approach,edits:p.brush.edits.length,
    road:p.road.cells.length,forward:p.walk.forward.ok,reverse:p.walk.reverse.ok}));
  for(const blocker of ['protected','water']){
    const denied=await planInitialPrestigeFrontage(fixture(item,blocker));
    assert.equal(denied.ok,false);
    assert(!denied.hillPreview&&!denied.pair,blocker);
    const failure=denied.metrics.brush?.blocked[0]?.conflict??denied.metrics.brush?.attempts[0];
    t.diagnostic(JSON.stringify({blocker,failure,metrics:failure?undefined:denied.metrics}));
    if(blocker==='water')assert.equal(failure?.reason,'water-or-unknown-halo');
    else {
      assert.equal(failure?.reason,'protected-fill');
      assert.equal(failure.detail.obstruction.reason,'reserved');
    }
  }
});
