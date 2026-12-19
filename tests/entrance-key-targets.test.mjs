import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readEntranceKeyTargets} from '../tools/civilization/read-entrance-key-targets.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const pins={scope:{site:'civ:surface-v1:7:0:0',seed:7,generator:'mythwrought-world-ascension-v120'},classification:'village',
  plot:{canonicalId:'r1:house:desert:small:005',sourceVersion:'1'.repeat(64),origin:[440,11,-1141],turns:0},
  contractSha256:'2'.repeat(64),placementSha256:'3'.repeat(64),mountedImageSha256:'4'.repeat(64),
  entrance:{index:0,at:[447,12,-1140],facing:'north'}};
const points=[{x:447,feet:9.93017578125,z:-1145},{x:447.1,feet:9.93017578125,z:-1145},
  {x:447.1,feet:12,z:-1140},{x:447,feet:12,z:-1139}]; // Synthetic unit; stock-shaped fractional inputs, not a witness.
const body={kind:'candidate-only-stock-native-entrance-course',version:1,walkedStage:'placement',...pins,
  winner:{entrance:pins.entrance,offset:.1,roadStart:points[0],approachRoadEnd:points[0],course:points,forward:{ok:true},reverse:{ok:true}}};
function inspect(value=body,pinChanges={}){
  const bytes=Buffer.from(JSON.stringify({publicApproachCourse:value}));
  return readEntranceKeyTargets(bytes,{...pins,sha256:hash(bytes),...pinChanges});
}
test('copy exact fractional targets in both orders and never recenter',()=>{
  const result=inspect();
  const targets=points.map(p=>({...p,x:p.x+.5,z:p.z+.5}));
  assert.deepEqual(result.inbound,targets);
  assert.equal(result.inbound.at(-2).x,447.6);
  assert.deepEqual(result.outbound,targets.toReversed());
  assert.equal(result.offset,.1);
  assert.equal(result.grantsGameplayAuthority,false);
  assert.ok(Object.isFrozen(result.inbound[1]));
});
test('reject stale raw/owner/scope pins, unsupported or missing winning path',()=>{
  assert.equal(inspect(body,{sha256:'0'.repeat(64)}),null);
  assert.equal(inspect(body,{mountedImageSha256:'0'.repeat(64)}),null);
  assert.equal(inspect(body,{scope:{...pins.scope,seed:19}}),null);
  for(const winner of [null,{...body.winner,reverse:{ok:false}},{...body.winner,course:[]},
    {...body.winner,course:points.map(p=>({...p,x:447}))}])
    assert.equal(inspect({...body,winner}),null);
});
