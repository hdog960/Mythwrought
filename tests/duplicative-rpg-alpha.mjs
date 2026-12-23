// Run in a disposable checkout containing the exact Alpha integration owner
// sources and this lane's additive candidate files.
import assert from 'node:assert/strict';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {bindCanonicalOwner} from '../src/duplicative-rpg/canonical-receipts.mjs';
import {DuplicativeSession} from '../src/duplicative-rpg/session.mjs';

const scope = {worldId:'qualification',profileId:'player',generation:'lifetime-one'};
const host = {
  scope, readContext:()=>({...scope,actorId:'player',mode:'survival',writable:true,active:true}),
  canInitialize:()=>true,initialState:'{"stock":0}',validateState:data => Number.isInteger(JSON.parse(data).stock),
  plan: (request, raw) => {
    const stock = JSON.parse(raw).stock+1;
    return {claim:'test:'+request.attemptId,state:JSON.stringify({stock}),outcome:JSON.stringify({stock})};
  }
};
let bytes = gameplayTransition(undefined,{kind:'initialize'},host).next;
assert.ok(bytes);
const observed = [];
const session = new DuplicativeSession({seed:179,generator:'controlled',startTime:0,
  dimension:'overworld',spawn:{x:.5,y:3,z:.5,yaw:0,pitch:0}},
{openSource:()=>({natural:()=>0}),
  openProjection:()=>({apply:event=>{observed.push(event);return true;}})});
const staged = [];
let writes = 0, failResponse = true;
const owner = {
  async commit(request) {
    const committed = gameplayTransition(bytes,{kind:'commit',request},host);
    if (Object.hasOwn(committed,'next')) {bytes=committed.next;writes++;}
    if (failResponse) {failResponse=false;throw Error('lost response');}
    return committed.result;
  },
  async recover(request) {return gameplayTransition(bytes,{kind:'recover',request},host).result;}
};
const request = {actorId:'player',source:'qualification:craft',sourceRevision:'v1',attemptId:'a1',
  expectedRevision:0,evidence:'{}'};
const binding = bindCanonicalOwner({session,owner,ledger:'gi2:qualification',
  map:({stock})=>({domain:'craft',operation:'canonical-craft',inventory:[['stone',{count:stock}]]}),
  intent:{async stage(intent) {staged.push(intent);}}});
assert.equal((await binding.commit(35,request)).recorded,true);
assert.equal((await binding.commit(35,request)).recorded,false);
assert.equal(writes,1);
assert.equal(staged.length,2);
assert.equal(staged[0].at,35);
assert.equal(session.canonicalRevision('gi2:qualification'),1);
assert.equal(session.actorState(1).inventory.get('stone').count,1);
assert.equal(observed.length,0);
session.die(70,'test');
session.advanceTo(35);
assert.equal(writes,1);
assert.equal(observed.length,1);
assert.equal(observed[0].receipt.provenance.claim,'test:a1');
assert.equal(observed[0].receipt.provenance.source,'qualification:craft');
assert.equal(session.actorState(1).inventory.get('stone').count,1);
console.log('PASS: real Alpha GI2 authority, lost-response recovery, exact-once capture and deterministic replay');
