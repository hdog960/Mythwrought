import assert from 'node:assert/strict';
import test from 'node:test';
import {stageInitialPrestigeHill} from '../tools/civilization/stage-initial-prestige-hill.mjs';
import {openInitialHillJointRoad} from '../src/civilization/prestige-hill-composed.mjs';

test('an unbranded stored preview cannot authorize first hill, clears or paving',async()=>{
  let writes=0;
  const storage={getItem:()=>null,setItem:()=>writes++,removeItem:()=>writes++};
  const preview={kind:'initial-prestige-hill-preview-v1',brush:{edits:[{at:[0,0,0],prior:0,state:{id:1}}]}};
  const result=await stageInitialPrestigeHill({world:{seed:21},storage,site:{classification:'village'},preview});
  assert.equal(result.state,'unreviewed-first-hill');
  assert.equal(result.grantsAuthority,false);
  assert.equal(writes,0);
});

test('the first-road receiver cannot reinterpret Snow breaks or issue a token from an unconfirmed artificial stamp',async()=>{
  const result=await stageInitialPrestigeHill({site:{classification:'village'},preview:{snowCover:{removed:[[0,0,0]]}}});
  assert.equal(result.state,'unsupported-first-additive-hill');
  const storage={getItem:()=>null};
  const world={seed:21,base:{generationProfile:{generator:'mythwrought-world-ascension-v120'}}};
  const fake=await openInitialHillJointRoad({originalWorld:world,originalStorage:storage,raised:world,
    raisedStorage:storage,site:{id:'civ:surface-v1:21:0:0',classification:'village'},footing:{stamp:'untrusted'}});
  assert.equal(fake,null);
});
