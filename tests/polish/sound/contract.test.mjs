import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundEvent,soundFromEdit} from '../../../src/polish/sound/events.mjs';
import {createSoundBus} from '../../../src/polish/sound/bus.mjs';
function fake() {
  const handlers=new Set(),nodes=[];
  const ctx={state:'suspended',currentTime:1,destination:{},resumes:0,suspends:0,
    addEventListener(type,fn){assert.equal(type,'statechange');handlers.add(fn);},
    removeEventListener(type,fn){handlers.delete(fn);},
    change(state){this.state=state;for(const fn of [...handlers])fn();},
    async resume(){this.resumes++;this.change('running');},
    async suspend(){this.suspends++;this.change('suspended');},
    createGain(){const n={gain:{value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},
      linearRampToValueAtTime(v,t){this.value=v;this.end=t;}},connect(d){this.dest=d;},disconnect(){this.dest=null;}};
      nodes.push(n);return n;}};
  return {ctx,nodes,handlers};
}
test('confirmed edit is one immutable centered cue, with host material and full height',()=>{
  const result={ok:true,mode:'mine',cell:[2,-210,3],block:5,affectedCells:[[2,-209,3]]};
  const e=soundFromEdit({id:'world:7',result,materialForBlock:id=>id===5?'stone':'neutral'});
  assert.deepEqual(e,{version:1,id:'world:7',kind:'break',at:[2.5,-209.5,3.5],material:'stone'});
  assert.ok(Object.isFrozen(e)&&Object.isFrozen(e.at));result.cell[0]=99;assert.equal(e.at[0],2.5);
  assert.equal(soundFromEdit({id:'8',result:{ok:true,mode:'place',cell:[0,256,0],block:1}}).kind,'place');
});
test('failed edit and recovery never masquerade as success; explicit blocked cue only',()=>{
  const result={ok:false,reason:'Placement space occupied'};
  assert.equal(soundFromEdit({id:'a',result,blockedCell:[0,0,0]}),null);
  const args={id:'a',result,blockedCue:true,blockedCell:[0,0,0]};
  assert.equal(soundFromEdit(args).kind,'denied');
  assert.equal(soundFromEdit({...args,result:{...result,requiresRecovery:true}}),null);
  assert.equal(soundFromEdit({...args,result:{ok:false,reason:'Block update failed; nothing changed'}}),null);
});
test('event validation, explicit confirmation and material fallback',()=>{
  const a={id:'x',kind:'footstep',at:[0,0,0],confirmed:true};
  for(const change of [{confirmed:false},{id:''},{at:[0,NaN,0]},{at:[0,258,0]},{kind:'unknown'}])
    assert.equal(createSoundEvent({...a,...change}),null);
  assert.equal(createSoundEvent({...a,material:'unexpected'}).material,'neutral');
  assert.equal(soundFromEdit({id:'1',result:{ok:true,mode:'mine',cell:[0,257,0]}}),null);
});
test('gesture required, two separate capped routes, independent mute and gain',async()=>{
  const {ctx,nodes}=fake(),b=createSoundBus({context:ctx});
  assert.equal(nodes.length,2);assert.equal(b.active(),false);
  assert.equal(await b.unlockFromGesture(),false);assert.equal(ctx.resumes,0);
  assert.equal(await b.unlockFromGesture(true),true);assert.equal(b.active(),true);
  assert.equal(b.setRoute('sfx',{gain:1}),true);assert.equal(nodes[0].gain.value,.5);
  assert.equal(b.setRoute('ambience',{muted:true}),true);assert.equal(nodes[1].gain.value,0);
  assert.equal(b.setRoute('sfx',{gain:2}),false);assert.equal(b.setRoute('toString',{gain:1}),false);
  assert.equal(nodes[0].gain.value,.5);assert.equal(nodes[0].gain.end,1.015);
});
test('background, interruption and dispose disarm; no automatic resume or close',async()=>{
  const {ctx,nodes,handlers}=fake(),b=createSoundBus({context:ctx});const states=[];
  b.subscribe(v=>states.push(v)); await b.unlockFromGesture(true);
  assert.equal(await b.suspend(),true);assert.equal(b.active(),false);
  ctx.change('running');assert.equal(b.active(),false);assert.equal(nodes[0].gain.value,0);
  await b.unlockFromGesture(true);ctx.change('interrupted');assert.equal(b.active(),false);
  ctx.change('running');assert.equal(b.active(),false);b.dispose();b.dispose();
  assert.equal(handlers.size,0);assert.ok(nodes.every(n=>n.dest===null));
  assert.equal(await b.unlockFromGesture(true),false);assert.ok(states.includes(true)&&states.includes(false));
});
test('failed resume and suspended in-flight gesture cannot arm stale playback',async()=>{
  const {ctx}=fake();let done;ctx.resume=()=>new Promise(resolve=>{done=()=>{ctx.change('running');resolve();};});
  const b=createSoundBus({context:ctx}),p=b.unlockFromGesture(true);
  await b.suspend();done();assert.equal(await p,false);assert.equal(b.active(),false);
  ctx.resume=()=>Promise.reject(Error('policy'));assert.equal(await b.unlockFromGesture(true),false);
});
test('partial gain initialization is cleaned up',()=>{
  const {ctx,nodes}=fake();const create=ctx.createGain.bind(ctx);
  ctx.createGain=()=>{if(nodes.length)throw Error('allocation');return create();};
  assert.throws(()=>createSoundBus({context:ctx}),/allocation/);assert.equal(nodes[0].dest,null);
});
