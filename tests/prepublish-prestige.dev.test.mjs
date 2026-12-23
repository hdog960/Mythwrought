import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { fixtureOverlays } from '../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import { serviceDraft } from '../tools/civilization/prepublish-prestige.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');

test('paired panel handoff retains both authored cells, refuses drift and preserves prior services',()=>{
  const id=Object.keys(fixtureOverlays).find(k=>fixtureOverlays[k].pairedDoors?.length);
  assert(id);
  const {[id]:fixture,...others}=fixtureOverlays;
  const plan={id,version:fixture.sourceVersion,subject:{role:'passive-public-access'},
    fixtures:{sha256:hash(fixture)},otherServices:hash(others)};
  const code=serviceDraft(plan,fixture,others);
  const result=JSON.parse(code.slice('export const fixtureOverlays = '.length,-2));
  assert.deepEqual(result,fixtureOverlays);
  const broken=structuredClone(fixture);
  broken.pairedDoors[0].cells.pop();
  assert.throws(()=>serviceDraft(plan,broken,others));
  assert.throws(()=>serviceDraft(plan,fixture,{...others,[id]:broken}));
  assert.throws(()=>serviceDraft(plan,fixture,{}));
  assert.throws(()=>serviceDraft({...plan,subject:{role:'residence'}},fixture,others));
});
