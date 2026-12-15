import assert from 'node:assert/strict';
import test from 'node:test';
import { openFrontierExpedition } from '../src/age-of-integration/frontier-expedition-adventure.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { frontierLandmarkGeneration, openFrontierLandmarkOwner } from '../src/age-of-integration/frontier-landmark-owner.mjs';
import { frontierBrushObservationGeneration } from '../src/age-of-integration/frontier-ashlar-observation.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { worldGeneratorForStructure } from '../src/veilreach-expansion/frontier-structure-catalog.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { worldGeneratorForArchipelago } from '../src/veilreach-expansion/frontier-archipelago-catalog.mjs';
import { cloudwellRimCircuit, windfoldReturnLine, windfoldShouldersCommission } from '../src/veilreach-expansion/frontier-commissions.mjs';

function memoryDatabase() {
  let rows = new Map();
  return {
    row: key => rows.get(key),
    replace: (key, value) => rows.set(key, value),
    indexedDB: {
      open() {
        const request = { result: {
          close() {},
          transaction(_store, mode, options) {
            const writing = mode === 'readwrite';
            const working = writing ? new Map(rows) : rows;
            const tx = {
              durability: options?.durability,
              objectStore: () => ({
                get(key) {
                  const read = { result: working.get(key) };
                  queueMicrotask(() => read.onsuccess());
                  return read;
                },
                put(value, key) {
                  assert.ok(writing);
                  working.set(key, value);
                },
              }),
              abort() {
                clearImmediate(completion);
                queueMicrotask(() => tx.onabort());
              },
            };
            const completion = setImmediate(() => {
              if (writing) rows = working;
              tx.oncomplete();
            });
            return tx;
          },
        } };
        queueMicrotask(() => request.onsuccess());
        return request;
      },
    },
  };
}

test('the original Windfold Return Line needs four ordered native spans and recovers alongside the outbound commission', async () => {
  const seed = 27206, generator = worldGeneratorForArchipelago('windfold-chain');
  const profile = fourRegionProfile(seed, generator);
  let world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  const original = world.save();
  const [verge, spurs, headland] = world.base.celestialFrontierArchipelago.islands;
  const db = memoryDatabase();
  const key = JSON.stringify(['world:' + seed, generator, 'adventure:frontier-commission-windfold-shoulders']);
  const pose = island => ({ x: island.x + .5, z: island.z + .5, feet: island.floor + 1,
    onGround: true, vX: 0, vY: 0, vZ: 0, yaw: Math.PI / 2 });
  let player = pose(verge);
  const open = () => openFrontierExpedition({ indexedDB: db.indexedDB, world,
    readPlayer: () => player, resident: () => true, isCurrent: () => true });
  let expedition = await open();
  const chapter = definition => expedition.chapters.find(row => row.definition === definition).owner;
  const shoulders = () => chapter(windfoldShouldersCommission);
  const returnLine = () => chapter(windfoldReturnLine);
  const walk = island => {
    const target = island.x + .5, direction = Math.sign(target - player.x);
    player.yaw = direction * Math.PI / 2;
    const dt = 1 / 60;
    for (let frame = 0; frame < 1800 && direction * (target - player.x) > .04; frame++) {
      const before = { ...player };
      const result = stepPlayer(world, player, { forward: 1 }, dt);
      assert.equal(result.ceiling, false);
      expedition.sampleMovement(before, player, result, dt);
    }
    assert.ok(player.onGround && Math.abs(player.x - target) < .15 && Math.abs(player.feet - island.floor - 1) < .04);
  };

  assert.equal(await shoulders().accept(), true);
  assert.equal(await returnLine().accept(), true);
  assert.equal(await shoulders().advance(), true);
  const begun = db.row(key);
  expedition.resetMovement();
  player = pose(headland);
  assert.equal(await returnLine().advance(), null);
  walk(spurs);
  walk(verge);
  assert.equal(await returnLine().advance(), null);
  assert.equal(await shoulders().advance(), null);
  assert.equal(db.row(key), begun);

  walk(spurs);
  assert.equal(await shoulders().advance(), true);
  assert.equal(await returnLine().advance(), true);
  const midway = db.row(key);
  expedition.dispose();
  world = restoreFourRegionWorld(original, profile);
  expedition = await open();
  assert.equal(db.row(key), midway);
  assert.equal(returnLine().nextLandmark(), 'paired-spurs');
  assert.equal(await returnLine().complete(), false);
  assert.equal(await returnLine().advance(), null);

  walk(headland);
  assert.equal(await shoulders().advance(), true);
  assert.equal(await returnLine().advance(), true);
  assert.equal(await shoulders().complete(), true);
  assert.equal(returnLine().status(), 'active');
  walk(spurs);
  assert.equal(await returnLine().advance(), true);
  walk(verge);
  assert.equal(await returnLine().advance(), true);
  assert.equal(await returnLine().complete(), true);
  assert.equal(await returnLine().complete(), false);

  const completed = db.row(key);
  assert.deepEqual(JSON.parse(completed).receipts.filter(row => JSON.parse(row.outcome).quest === windfoldReturnLine.id)
    .slice(1, -1).map(row => JSON.parse(row.outcome).proof.source), [
    'windfold-verge:paired-spurs', 'paired-spurs:windfold-headland',
    'windfold-headland:paired-spurs', 'paired-spurs:windfold-verge',
  ]);
  expedition.dispose();
  expedition = await open();
  assert.equal(returnLine().status(), 'completed');
  assert.equal(shoulders().status(), 'completed');
  assert.equal(db.row(key), completed);
  assert.deepEqual(world.save(), original);
  expedition.dispose();
});

test('the original Cloudwell Rim Circuit requires the resident four-span ring and reopens its own Adventure ledger', async () => {
  const seed = 27206, generator = worldGeneratorForArchipelago(cloudwellRimCircuit.scope);
  const profile = fourRegionProfile(seed, generator);
  let world = new Pack2LiveWorld(new FourRegionWorld(seed, profile));
  const original = world.save();
  const [shelf, terraces, crown, hook] = world.base.celestialFrontierArchipelago.islands;
  const start = { x: shelf.x + .5, z: shelf.z + .5, feet: shelf.floor + 1,
    onGround: true, vX: 0, vY: 0, vZ: 0, yaw: Math.PI / 2 };
  const db = memoryDatabase();
  const key = JSON.stringify(['world:' + seed, generator, 'adventure:frontier-challenge-cloudwell-complete-ring']);
  let player = { ...start }, resident = true;
  const open = () => openFrontierExpedition({ indexedDB: db.indexedDB, world,
    readPlayer: () => player, resident: () => resident, isCurrent: () => true });
  let expedition = await open();
  const circuit = () => expedition.chapters.find(row => row.definition === cloudwellRimCircuit).owner;
  const walk = island => {
    const x = island.x + .5, z = island.z + .5, dt = 1 / 60;
    const distance = () => Math.hypot(x - player.x, z - player.z);
    for (let frame = 0; frame < 1800 && distance() > .13; frame++) {
      player.yaw = Math.atan2(x - player.x, z - player.z);
      const before = { ...player };
      const result = stepPlayer(world, player, { forward: 1 }, dt);
      assert.equal(result.ceiling, false);
      expedition.sampleMovement(before, player, result, dt);
    }
    assert.ok(player.onGround && distance() < .2 && Math.abs(player.feet - island.floor - 1) < .04,
      'Native Survival did not reach ' + island.id);
  };

  assert.equal(circuit().nextLandmark(), 'cloudwell-shelf');
  assert.equal(await circuit().accept(), true);
  const accepted = db.row(key);
  resident = false;
  walk(terraces);
  assert.equal(await circuit().advance(), null);
  assert.equal(db.row(key), accepted);
  resident = true;
  expedition.resetMovement();
  player = { ...start };
  walk(terraces);
  assert.equal(await circuit().advance(), true);
  walk(crown);
  assert.equal(await circuit().advance(), true);
  const halfway = db.row(key);
  expedition.dispose();
  world = restoreFourRegionWorld(original, profile);
  expedition = await open();
  assert.equal(circuit().nextLandmark(), 'cloudwell-crown');
  assert.equal(await circuit().complete(), false);
  assert.equal(db.row(key), halfway);
  walk(hook);
  assert.equal(await circuit().advance(), true);
  walk(shelf);
  assert.equal(await circuit().advance(), true);
  assert.equal(await circuit().complete(), true);
  const completed = db.row(key);
  assert.deepEqual(JSON.parse(completed).receipts.slice(1, -1).map(row => JSON.parse(row.outcome).proof.source), [
    'cloudwell-shelf:cloudwell-terraces', 'cloudwell-terraces:cloudwell-crown',
    'cloudwell-crown:cloudwell-hook', 'cloudwell-hook:cloudwell-shelf',
  ]);
  expedition.dispose();
  expedition = await open();
  assert.equal(circuit().status(), 'completed');
  assert.equal(await circuit().complete(), false);
  assert.equal(db.row(key), completed);
  assert.deepEqual(world.save(), original);
  expedition.dispose();
});

test('the original Halflight face records one equipped Ashlar Brush use after its historic inscription', async () => {
  const seed=27206,generator=worldGeneratorForStructure('halflight-cairns');
  const profile=fourRegionProfile(seed,generator);
  const world=new Pack2LiveWorld(new FourRegionWorld(seed,profile));
  const before=JSON.stringify(world.save()), pack2=JSON.stringify(world.pack2Snapshot());
  const db=memoryDatabase();
  const key=JSON.stringify(['world:'+seed,generator,frontierLandmarkGeneration]);
  const brushKey=JSON.stringify(['world:'+seed,generator,frontierBrushObservationGeneration]);
  const saddle=world.base.celestialFrontierArchipelago.islands.find(row=>row.id==='lantern-high-saddle');
  let player={x:saddle.x+.5,feet:saddle.floor+1,z:saddle.z+.5,onGround:true};
  const tool={scope:{worldId:'world:'+seed,profileId:generator,generation:'frontier-survival-v1',actorId:'civ-builder'},
    revision:13,craft:{revision:13,claim:'craft:original-brush-fixture'}};
  let equipped=tool, current=true, visible=true, toolReads=0, removeOnRead=0;
  let aim=[630.03,146.5,587.97], eyeOffset=0;
  const open=()=>openFrontierLandmarkOwner({indexedDB:db.indexedDB,world,readPlayer:()=>player,
    resident:(x,y,z)=>visible||x!==630||y!==146||z!==587,isCurrent:()=>current,readAshlarBrush:()=>{
      if(++toolReads===removeOnRead)equipped=null;
      return equipped;
    },
    readSight:()=>{
      const eye=[player.x,player.feet+1.55+eyeOffset,player.z];
      return {eye,direction:aim.map((value,axis)=>value-eye[axis])};
    }});
  let owner=await open();
  assert.equal(await owner.advance(),true);
  player={x:631.5,feet:142,z:589.5,onGround:true};
  assert.equal(owner.brushInscription(),null,'An unrecorded original inscription is insufficient');
  assert.equal(await owner.inspect(),true);
  const old=JSON.parse(db.row(key)), originalEvidence=owner.readEvidence();
  assert.deepEqual(JSON.parse(old.state),['veilreach:island:lantern-high-saddle','halflight-cairns']);
  assert.equal(old.receipts.length,2);

  equipped=null;
  assert.equal(owner.brushAvailable(),false);
  equipped={...tool,scope:{...tool.scope,profileId:'another-profile'}};
  assert.equal(owner.brushInscription(),null);
  equipped=tool;
  aim=[630.5,146.5,587.5];
  assert.equal(owner.brushInscription(),null,'The real lower pillar blocks this ray');
  aim=[630.03,146.5,587.97];
  visible=false;
  assert.equal(owner.brushInscription(),null);
  visible=true;
  eyeOffset=.1;
  assert.equal(owner.brushInscription(),null);
  eyeOffset=0;
  player.onGround=false;
  assert.equal(owner.brushInscription(),null);
  player.onGround=true;

  const stale=owner.brushInscription();
  assert.ok(stale);
  markMobSourceMutation(world);
  assert.equal(await stale,false,'A changed live source epoch refuses the pending attempt');
  assert.equal(db.row(key),JSON.stringify(old));
  assert.equal(db.row(brushKey),undefined);
  removeOnRead=toolReads+4;
  assert.equal(await owner.brushInscription(),false,'The equipped Brush is checked again by the final write guard');
  assert.equal(equipped,null);
  assert.equal(JSON.parse(db.row(brushKey)).revision,0);
  assert.equal(db.row(key),JSON.stringify(old));
  equipped=tool;
  assert.equal(owner.brushAvailable(),true);
  assert.equal(await owner.brushInscription(),true);
  const committed=db.row(brushKey), saved=JSON.parse(committed), brush=saved.receipts.at(-1);
  assert.equal(db.row(key),JSON.stringify(old),'The historical landmark never receives an extra row');
  assert.equal(saved.revision,1);
  assert.equal(brush.claim,'halflight-cairns:ashlar-brush');
  assert.equal(brush.request.source,'frontier-inscription-brushed');
  assert.deepEqual(JSON.parse(brush.outcome),{
    kind:'frontier-inscription-brushed',
    context:{worldId:'world:'+seed,profileId:generator,generation:frontierBrushObservationGeneration,
      actorId:'player:veilreach',sourceVersion:'celestial-frontier-structure-halflight-cairns-v1'},
    tool:'artifice:tool:frontier-ashlar-brush',point:[631,142,589],signature:[630,146,587],
    inscription:{generation:frontierLandmarkGeneration,kind:'frontier-structure-observed',source:'halflight-cairns',revision:2},
    gatheringRevision:13,craftRevision:13,craftClaim:tool.craft.claim,worldRevision:1,face:[630,146,588],
  });
  assert.deepEqual(owner.readEvidence(),originalEvidence);
  const evidence=owner.readBrushEvidence();
  assert.equal(owner.brushInscription(),null);
  assert.equal(db.row(brushKey),committed);
  assert.equal(db.row(key),JSON.stringify(old));
  assert.equal(JSON.stringify(world.save()),before);
  assert.equal(JSON.stringify(world.pack2Snapshot()),pack2);
  owner.dispose();

  equipped=null;
  owner=await open();
  assert.deepEqual(owner.readBrushEvidence(),evidence);
  assert.deepEqual(owner.readEvidence(),originalEvidence);
  assert.equal(owner.brushInscription(),null);
  assert.equal(db.row(brushKey),committed);
  assert.equal(db.row(key),JSON.stringify(old));
  current=false;
  assert.equal(owner.readBrushEvidence(),null);
  owner.dispose();

  current=true;
  const corrupt=JSON.stringify({...saved,state:saved.state.replace('frontier-ashlar-brush','forged-tool')});
  db.replace(brushKey,corrupt);
  owner=await open();
  assert.match(owner.brushRecoveryError(),/Brush record could not be recovered/);
  assert.deepEqual(owner.readEvidence(),originalEvidence);
  assert.equal(owner.readBrushEvidence(),null);
  assert.equal(owner.brushInscription(),null);
  assert.equal(db.row(key),JSON.stringify(old));
  assert.equal(db.row(brushKey),corrupt);
  owner.dispose();
});
