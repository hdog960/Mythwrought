import test from 'node:test';
import assert from 'node:assert/strict';
import { caravanShelters } from '../src/civilization/caravan-shelters.mjs';
import { openStandaloneStableShelter } from '../src/civilization/icetrail-animal-shelter.mjs';
import { resolvePack3BuilderAsset } from '../src/builder-assets/pack3.mjs';
import { getSpecies } from '../src/mobs/species.mjs';
import { BLOCK } from '../src/voxel.mjs';

const sizes = {
  'r1:stable:snow:small:005': [152,144],
  'r1:stable:snow:large:001': [282],
  'r1:stable:desert:medium:005': [370],
  'r1:stable:temperate:large:005': Array(8).fill(3),
};
for (const [canonicalId, counts] of Object.entries(sizes)) {
  test(canonicalId+' keeps individual pens, source, floor, roof, and animal state exact', () => {
    const policy = caravanShelters.find(p => p.canonicalId === canonicalId);
    assert.equal(policy.settlement, 'town');
    assert.deepEqual(policy.columnsByPen.map(p => p.length), counts);
    assert.deepEqual(policy.penRoutes.map(p => p.at(-1)), policy.bays?.map(b=>b.wing) ?? policy.penNames);
    const plot = {canonicalId, sourceVersion:policy.sourceVersion, turns:0, origin:[-113,8,48]};
    const cells = new Map(), shingles = new Map();
    const at = (x,y,z) => [x-113,y+8,z+48].join();
    for (const [x,z,h,asset,yaw] of policy.columns) {
      assert(!cells.has(at(x,0,z)));
      cells.set(at(x,0,z),policy.tetherWing ? BLOCK.WOOD : BLOCK.STONE);
      if (asset === 'live:stone') cells.set(at(x,h,z),BLOCK.STONE);
      else if (asset === 'live:wood') cells.set(at(x,h,z),BLOCK.WOOD);
      else shingles.set(at(x,h,z),{id:resolvePack3BuilderAsset(asset,yaw).blockId, yaw});
    }
    for (const {gate:[x,y,z]} of policy.bays ?? []) {
      for (const dx of [-1,0,1]) cells.set(at(x+dx,y,z-2),BLOCK.WOOD);
      cells.set(at(x,0,z),policy.tetherWing ? BLOCK.WOOD : BLOCK.STONE);
    }
    const world = {get:(...p)=>cells.get(p.join())??BLOCK.AIR, pack3Runtime:{get:p=>shingles.get(p.join())}};
    let current = true;
    const open = overrides => openStandaloneStableShelter(world,{...plot,...overrides},()=>current);
    const shelter = open();
    const cow = ([x,z]) => ({species:getSpecies('cow'),position:[x-112.5,9,z+48.5]});
    const query = {grounded:()=>true};
    for (const pen of policy.columnsByPen) {
      assert.deepEqual(shelter(cow(pen[0]),query),{id:canonicalId,label:policy.label});
    }
    const occupant=cow(policy.columns[0]);
    assert.equal(shelter(cow([0,0]),query),null);
    if (canonicalId==='r1:stable:snow:small:005') {
      for (const point of [[12,65],[12,70],[48,63],[48,70],[19,44],[48,44],[32,5]])
        assert.equal(shelter(cow(point),query),null,'Open yard or portal counted as shelter');
    }
    assert.equal(shelter(occupant,{grounded:()=>false}),null);
    assert.equal(open({turns:1}),null);
    assert.equal(open({sourceVersion:'0'.repeat(64)}),null);
    for (const {gate:[x,y,z]} of policy.bays ?? []) {
      cells.set(at(x,y,z),BLOCK.WOOD);
      assert.equal(shelter(occupant,query),null);
      cells.delete(at(x,y,z));
      cells.delete(at(x,y,z-2));
      assert.equal(open(),null);
      cells.set(at(x,y,z-2),BLOCK.WOOD);
      assert(open());
    }
    const [x,z] = policy.columns.at(-1);
    cells.delete(at(x,0,z));
    assert.equal(shelter(occupant,query),null);
    cells.set(at(x,0,z),policy.tetherWing ? BLOCK.WOOD : BLOCK.STONE);
    const [shingle]=shingles.values();
    shingle.yaw=1;
    assert.equal(open(),null);
    shingle.yaw=0;
    assert(open());
    current=false;
    assert.equal(shelter(occupant,query),null);
  });
}

// BUILDER points at the frozen source checkout. These sources use physical openings.
// Removing or closing even a non-pen doorway must invalidate the original mount.
import { openCaravanStable } from '../tools/civilization/caravan-stable-source.mjs';
for (const canonicalId of Object.keys(sizes)) {
  test(canonicalId+' rejects deletion or closure of every authored portal', {skip:!process.env.BUILDER}, async () => {
    const {blueprint, mount, policy, catalog} = await openCaravanStable(process.env.BUILDER, canonicalId);
    const {portals} = blueprint;
    assert.equal(blueprint.placements.some(c=>c.role==='door'),false);
    assert(portals.length>policy.penNames.length);
    if (canonicalId==='r1:stable:snow:large:001') {
      assert.equal(portals.length,6);
      assert(portals.every(p=>p.passable && p.opening==='three-high paired aperture'));
      assert.deepEqual(portals.map(p=>p.at),[[31,1,10],[25,1,22],[45,1,29],[25,1,48],[45,1,51],[45,1,14]]);
    } else assert(portals.every(p=>p.passable && p.opening==='two-high-physical-opening'));
    assert(mount(blueprint));
    if (canonicalId==='r1:stable:snow:small:005') {
      assert.equal(portals.length,31);
      assert.equal(blueprint.architecturalIdentity.workingAnimalFeeding,false);
      assert.equal(policy.uniqueRoofWings,true);
      const openings = new Set(portals.map(p=>p.at.join()));
      const tops = new Map(blueprint.placements.filter(p=>p.role==='roof').map(p=>[[p.at[0],p.at[2]].join(),p]));
      for (const [i,id] of ['west-feeding-refuge','east-dry-hoof-hall'].entries()) {
        const room=blueprint.rooms.find(r=>r.id===id);
        const columns=blueprint.walkable.filter(p=>p.every((v,k)=>v>=room.min[k]&&v<room.max[k])&&
          !openings.has(p.join())&&tops.get([p[0],p[2]].join())?.rimeboundActualUniqueRoofWing===id);
        assert.deepEqual(policy.columnsByPen[i].map(c=>c.join()).sort(),columns.map(([x,,z])=>{
          const roof=tops.get([x,z].join());
          assert.equal(roof.orientation,'north');
          return [x,z,roof.at[1],roof.asset,0].join();
        }).sort());
      }
    }
    if (policy.tetherWing) {
      const west=portals.find(p=>p.from===policy.linkedPenAisle&&p.to===policy.penNames[0]);
      assert.deepEqual(west.at,policy.tetherWing.threshold);
      assert(!policy.columns.some(([x,z])=>x===west.at[0]&&z===west.at[2]));
      assert(policy.columns.every(([x,z])=>x>7&&x<20&&z>11&&z<44));
    }
    for (const portal of portals) {
      const removed = portals.filter(p=>p!==portal);
      const blocked = portals.map(p=>p===portal ? {...p,passable:false} : p);
      for (const changes of [removed,blocked]) {
        assert.throws(()=>mount({...blueprint,portals:changes}),{code:'ERR_ASSERTION'});
      }
    }
    assert.equal(await catalog.loadBlueprint(canonicalId,{settlement:'town',version:'0'.repeat(64)}),null);
    assert.equal(await catalog.loadBlueprint(canonicalId,{settlement:'village',version:policy.sourceVersion}),null);
  });
}

// Reopen each supplied authenticated private pair through the merged stock receiver.
// This uses the real persisted world and bidirectional mob pathfinder without generating lots.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { inspectStagedStable } from '../tools/civilization/prepare-initial-stable.mjs';
import { consecutiveVillageRoadStages, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
for (const [canonicalId, variable, digest] of [
  ['r1:stable:snow:small:005', 'RIMEBOUND_PAIR', '04881117a5c7511bc83805a669a72ffbce7798eca0706b367399a864dd8dea6c'],
  ['r1:stable:snow:large:001', 'FROSTREIN_PAIR', 'ee8164d8440d5bf887133077fe7e47fd8a8ef857eeab95f8f26d55adf030cf1a'],
  ['r1:stable:temperate:large:005', 'ALDERBROOK_PAIR', '01300500deff2d538c91509165b855e9cef05cb632a6299ab08e5d9fba1e5018'],
  ['r1:stable:desert:medium:005', 'DUNESALT_PAIR', '850d9bac43355f33c7a687c8946b5f9700ea23f0869887ee49e348307b0f6d88'],
]) {
  test(canonicalId+' verifies the real saved pair and every stock animal route',
    {skip:!process.env.BUILDER || !process.env[variable]}, async () => {
      const bytes = await readFile(process.env[variable]);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
      const { placement, paving } = JSON.parse(bytes);
      const scope = villagePlacementStageScope(placement);
      assert(consecutiveVillageRoadStages(placement,paving,scope));
      const stable = await openCaravanStable(process.env.BUILDER,canonicalId);
      const result = await inspectStagedStable(stable,{scope,paving});
      assert.equal(result.animal,'cow');
      assert.deepEqual(result.pens.map(p=>p.columns),sizes[canonicalId]);
      assert.equal(result.columns,stable.policy.columns.length);
    });
}
