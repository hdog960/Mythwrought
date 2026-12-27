import assert from 'node:assert/strict';
import test from 'node:test';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { materialWorkshops } from '../src/civilization/original-material-workshops.mjs';
import { settlementCellProtected } from '../src/civilization/site-discovery.mjs';
import { inspectTemperateGrove } from '../src/civilization/terrain-preparation-protection.mjs';
import { readOrdinaryInstitutionHillTreeProbe } from '../src/civilization/ordinary-theater-hill.mjs';
import { planPrestigeHillBrush } from '../src/civilization/prestige-hill-brush.mjs';
import { protectedHillContacts } from '../tools/civilization/protected-hill-contacts.mjs';
import { createHillRefusalIndex } from '../tools/civilization/rank-ordinary-hill-parcels.mjs';

const seed = 1417612859, generator = 'mythwrought-world-ascension-v120';
const site = { id:'civ:surface-v1:1417612859:7:-4', biome:'mountain', classification:'town', center:[5760,16,-2808] };
const workshop = materialWorkshops.find(r => r.canonicalId === 'r3:carpenter:mountain:large:4');
const contract = { canonicalId: workshop.canonicalId, sourceVersion: workshop.sourceVersion, dimensions:[53,32,55],
  entrances:[{at:[25,2,52], facing:'south', road:true}], orientations:[0] };
const poses = [5627,5628,5629,5630,5715].map(x => ({origin:[x,13,-2866],turns:0}));
const at = [5653,8,-2838], probe = [5654,14,-2839];

test('Mountain protected brush cap is mandatory only at the exact rotated platform height', () => {
  const world = { seed, base:{generationProfile:{generator}}, get:()=>0 };
  let reserved = true;
  const context = { world, site, contract:{...contract,orientations:[0,1]}, current:()=>true, outsideSearch:()=>false,
    reservedAt:(...p)=>reserved&&String(p)===String(at) };
  const index = protectedHillContacts(context);
  const pose = { origin:[5600,9,-2893], turns:0 };
  const failure = planPrestigeHillBrush({ scope:{site:site.id,seed,generator,beforeSha256:'a'.repeat(64)},
    biome:site.biome, footprint:{min:[5600,-2893],max:[5653,-2838]}, padY:8,clearHeight:32,current:context.current,
    readCell:(x,y,z)=>context.reservedAt(x,y,z)?{kind:'protected',id:0}:y>8?{kind:'empty',id:0}:{kind:'solid',id:402} });
  assert.equal(failure.reason,'protected-fill');
  assert.deepEqual(failure.at,at);
  index.remember(failure,pose,[]);
  assert.deepEqual(index.blocked({origin:[5601,9,-2893],turns:0}),{at,reason:'protected-fill'});
  assert(!index.blocked({origin:[5599,9,-2893],turns:0}), 'one column outside');
  assert(!index.blocked({origin:[5600,10,-2893],turns:0}), 'another fill depth');
  assert(!index.blocked({...pose,turns:1}), 'shorter rotated depth');
  reserved = false;
  assert(!index.blocked(pose));
});

test('one immutable stock world, four intersecting poses and a distinct next center', t => {
  const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator))), bank=new Map();
  mountSettlementConstruction(world,{getItem:k=>bank.get(k)??null,setItem:(k,v)=>bank.set(k,v),removeItem:k=>bank.delete(k)},
    {includePack3:true,allowCompactPack1:true});
  const snapshot=()=>JSON.stringify([world.save(),world.pack2Snapshot(),[...bank]]), before=snapshot();
  const reservedAt=(...p)=>Boolean(settlementCellProtected(world,...p));
  const context={world,site,contract,current:()=>snapshot()===before,reservedAt,outsideSearch:()=>false};
  const inspect=()=>inspectTemperateGrove(world,site,probe,reservedAt);
  assert.deepEqual(readOrdinaryInstitutionHillTreeProbe(world,site.biome,contract,poses[0],probe[0],probe[2]),probe);
  const fault=inspect();
  assert.deepEqual(fault,{ok:false,reason:'protected-grove-source',at});
  const old=createHillRefusalIndex('mountain');
  old.remember(fault,poses[0],[probe]);
  assert(!old.blocked(poses[1],contract.dimensions,[probe]));
  // Count the exact stock core probe work. This is an advisory comparison,
  // not a placement, terrain acceptance, actor test or end-to-end estimate.
  function measure(index) {
    const start = performance.now();
    let reads=0,full=0,reused=0,witness;
    for (const pose of poses) {
      const hit=index?.blocked(pose);
      if(hit){
        assert.deepEqual(hit.at,at);
        assert.equal(hit.reason,fault.reason);
        assert.deepEqual(readOrdinaryInstitutionHillTreeProbe(world,site.biome,contract,pose,hit.probe[0],hit.probe[2]),hit.probe);
        witness=hit.probe;
        reused++;
        continue;
      }
      if(pose===poses.at(-1))return {reads,full,reused,witness,next:pose.origin,ms:Math.round(performance.now()-start)};
      const [x,,z]=pose.origin, probes=[];
      for(let a=x-1;a<=x+53;a++)for(let c=z-1;c<=z+55;c++){
        const p=readOrdinaryInstitutionHillTreeProbe(world,site.biome,contract,pose,a,c);
        if(p)probes.push(p);
        reads++;
      }
      const actual=inspect();
      assert.deepEqual(actual,fault);
      assert(probes.some(p=>String(p)===String(probe)));
      full++;
      index?.remember(actual,pose,probes);
    }
    assert.fail('The next distinct center was skipped');
  }
  const baseline=measure(), optimized=measure(protectedHillContacts(context));
  assert.equal(baseline.reads,4*55*57);
  assert.equal(optimized.reads,55*57);
  assert.equal(optimized.reused,3);
  assert.deepEqual(baseline.next,optimized.next);
  t.diagnostic(JSON.stringify({seed,site:site.id,source:contract.canonicalId,at,probe,baseline,optimized}));
  const index=protectedHillContacts(context);
  for(const bad of [{...fault,reason:'stale-institution-tree'},{...fault,at:probe},{...fault,ok:true}])
    index.remember(bad,poses[0],[probe]);
  index.remember(fault,poses[0],[]);
  assert(!index.blocked(poses[1]));
  index.remember(fault,poses[0],[probe]);
  assert(!index.blocked({origin:[5627,-18,-2866],turns:0}), 'probe above the new ceiling');
  assert(index.blocked(poses[1]));
  assert(!protectedHillContacts(context).blocked(poses[1]), 'no cache across surveys');
  const invalidate = change => {
    const next={...context,contract:structuredClone(contract)};
    const memory=protectedHillContacts(next);
    memory.remember(fault,poses[0],[probe]);
    assert(memory.blocked(poses[1]));
    change(next);
    assert(!memory.blocked(poses[1]));
  };
  invalidate(q=>q.world={...world});
  invalidate(q=>q.contract.sourceVersion='0'.repeat(64));
  invalidate(q=>q.contract.dimensions[1]++);
  invalidate(q=>q.outsideSearch=()=>true);
  invalidate(q=>markMobSourceMutation(q.world));
  assert.equal(snapshot(),before);
});
