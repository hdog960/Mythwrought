import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {readEntranceKeyTargets} from '../tools/civilization/read-entrance-key-targets.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { hasWalkableSettlementEntrance } from '../src/civilization/village-connection.mjs';
import { encodeVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { draftVillagePlacementStorage } from '../src/civilization/placement-save-repair.mjs';
import { fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { captureCityAuditEntranceCourse } from '../tools/civilization/capture-city-audit-entrance-course.mjs';

test('optional audit retains only a mounted, two-way stock threshold winner at exact staged pose',()=>{
  // Tiny deterministic physics and owner-record fixture, not an actual Town/City placement.
  const scope={seed:19,generator:'mythwrought-world-ascension-v45',site:'civ:surface-v1:19:1:1'};
  const id={canonicalId:'r2:tailor:desert:large:03',sourceVersion:'1'.repeat(64),origin:[-2,5,0],turns:0};
  const candidate={plan:{...id,entrances:[{at:[1,5,0],facing:'west'}]},
    approaches:[[[0,5,0],[-1,5,0],[-2,5,0]]]};
  const profile=JSON.stringify(fourRegionProfile(scope.seed,scope.generator));
  const rawProfile=JSON.stringify({version:1,checksum:saveFingerprint(profile),raw:profile});
  const image={base:[JSON.stringify({schema:1,seed:19,edits:[]}),null,null],
    profile:[rawProfile,rawProfile],pack2:[null,null,null],manual14:[null,null],pack5:[null,null,null]};
  const primary=JSON.stringify({schema:1,seed:19,edits:[[1,0,0,BLOCK.STONE]]});
  const staged={...image,base:[primary,JSON.stringify({version:1,seed:19,checksum:saveFingerprint(primary),raw:primary}),image.base[0]]};
  const placement=encodeVillagePlacementStage({...scope,plans:[id],before:image,staged});
  const storage=draftVillagePlacementStorage(scope.seed,staged);
  const world={seed:scope.seed, base:{generationProfile:{generator:scope.generator}},
    get:(_x,y)=>y<=4?BLOCK.STONE:BLOCK.AIR, save:()=>JSON.parse(staged.base[0]), pack2Snapshot:()=>({cells:[]})};
  const contract={...id,entrances:candidate.plan.entrances};
  const input={enabled:true,scope,classification:'city',placement,readback:{storage,reopened:{source:'primary',world}},candidate,contract};
  const baseShape={origin:id.origin};
  assert.deepEqual({...baseShape,...captureCityAuditEntranceCourse({enabled:false})},baseShape);
  const positive=captureCityAuditEntranceCourse(input);
  assert.deepEqual(positive.publicApproachCourse.scope,scope);
  assert.deepEqual(positive.publicApproachCourse.plot,id);
  assert.equal(positive.publicApproachCourse.placementSha256,createHash('sha256').update(placement).digest('hex'));
  assert.equal(positive.publicApproachCourse.walkedStage,'placement');
  assert.equal(positive.publicApproachCourse.winner.offset,.1);
  assert.equal(positive.publicApproachCourse.winner.forward.ok,true);
  assert.equal(positive.publicApproachCourse.winner.reverse.ok,true);
  const bytes=Buffer.from(JSON.stringify(positive));
  const digest=value=>createHash('sha256').update(value).digest('hex');
  const pins={sha256:digest(bytes),scope,classification:input.classification,plot:id,
    contractSha256:digest(JSON.stringify(contract)),placementSha256:digest(placement),
    mountedImageSha256:digest(JSON.stringify(staged)),
    entrance:{index:0,at:[1,5,0],facing:'west'}};
  const targets=readEntranceKeyTargets(bytes,pins);
  assert.ok(targets);
  assert.deepEqual(targets.inbound[0],{x:-1.5,feet:5,z:.5});
  assert.deepEqual(targets.inbound.at(-2),{x:1.5,feet:5,z:.6});
  assert.deepEqual(targets.inbound.at(-1),{x:2.5,feet:5,z:.5});
  assert.deepEqual(targets.inbound,positive.publicApproachCourse.winner.course.map(({x,z,feet})=>({x:x+.5,feet,z:z+.5})));
  assert.deepEqual(targets.outbound,targets.inbound.toReversed());
  assert.equal(readEntranceKeyTargets(bytes,{...pins,mountedImageSha256:digest(JSON.stringify(image))}),null);
  assert.ok(hasWalkableSettlementEntrance(world,candidate));
  assert.throws(()=>captureCityAuditEntranceCourse({...input,scope:{...scope,site:'civ:surface-v1:19:1:2'}}));
  world.stagedNonblockCollision=([x,y,,maxX,maxY])=>x<1.51&&maxX>1.49&&y<7&&maxY>5;
  assert.equal(hasWalkableSettlementEntrance(world,candidate),false);
  assert.equal(captureCityAuditEntranceCourse(input),null);
});
