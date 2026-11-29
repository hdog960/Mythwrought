import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundBus} from '../../../src/polish/sound/bus.mjs';
import {createSoundEvent} from '../../../src/polish/sound/events.mjs';
import {createOneShotMixer} from '../../../src/polish/sound/mixer.mjs';
class Context extends EventTarget {
  state='suspended'; currentTime=0; destination={}; nodes=[]; sources=[]; resumeCalls=0;
  createGain(){
    const n={links:[],gain:{value:0,cancelScheduledValues(){},setValueAtTime(v){this.value=v;},linearRampToValueAtTime(v){this.value=v;}},connect(x){this.links.push(x);},disconnect(){this.links.length=0;}};
    this.nodes.push(n);return n;
  }
  createBuffer(ch,n,rate){const data=new Float32Array(n);return {duration:n/rate,getChannelData:()=>data};}
  createBufferSource(){
    const n={links:[],connect(x){this.links.push(x);},disconnect(){this.links.length=0;},start(){},stop(){},end(){this.onended?.();}};
    this.sources.push(n);return n;
  }
  resume(){this.resumeCalls++;return new Promise((resolve,reject)=>{this.finishResume=()=>{this.state='running';this.dispatchEvent(new Event('statechange'));resolve();};this.rejectResume=reject;});}
  async suspend(){this.state='suspended';this.dispatchEvent(new Event('statechange'));}
}
const at=[0,0,0];
const event=(id,kind='break')=>createSoundEvent({id,kind,at,confirmed:true});
const setup=()=>{const c=new Context(),b=createSoundBus({context:c}),m=createOneShotMixer({context:c,bus:b});return {c,b,m};};
async function unlock(c,b){const p=b.unlockFromGesture(true);c.finishResume();return p;}
test('suspend invalidates a pending gesture even if hardware resume resolves late',async()=>{
  const {c,b,m}=setup();const pending=b.unlockFromGesture(true);
  assert.equal(await b.unlockFromGesture(true),false);assert.equal(c.resumeCalls,1);
  assert.equal(await b.suspend(),true);c.finishResume();assert.equal(await pending,false);
  assert.equal(c.state,'running');assert.equal(b.active(),false);assert.equal(m.play(event('late'),at),'inactive');
  assert.equal(c.sources.length,0);assert.equal(await unlock(c,b),true);
  assert.equal(m.play(event('late'),at),'duplicate');assert.equal(m.play(event('fresh'),at),'played');
  m.dispose();b.dispose();assert.ok(c.nodes.every(n=>n.links.length===0));
});
test('rejected resume remains silent and later trusted gesture can recover',async()=>{
  const {c,b,m}=setup();const pending=b.unlockFromGesture(true);c.rejectResume(Error('hardware refused'));
  assert.equal(await pending,false);assert.equal(b.active(),false);assert.equal(m.play(event('refused'),at),'inactive');
  assert.equal(await unlock(c,b),true);assert.equal(m.play(event('fresh'),at),'played');m.dispose();b.dispose();
});
test('disposing the bus during pending resume cannot rearm either consumer',async()=>{
  const {c,b,m}=setup();const changes=[];b.subscribe(value=>changes.push(value));
  const pending=b.unlockFromGesture(true);b.dispose();c.finishResume();assert.equal(await pending,false);
  assert.deepEqual(changes,[false]);assert.equal(b.active(),false);assert.equal(await b.unlockFromGesture(true),false);
  assert.equal(m.play(event('late'),at),'inactive');assert.equal(c.sources.length,0);m.dispose();
  assert.ok(c.nodes.every(n=>!n.links.length));
});
test('failed priority retirement disconnects victim without starting a replacement',async()=>{
  const {c,b,m}=setup();await unlock(c,b);
  for(let i=0;i<12;i++)assert.equal(m.play(event('f'+i,'footstep'),at),'played');
  c.sources[0].stop=()=>{throw Error('source stop failed');};
  assert.equal(m.play(event('urgent','denied'),at),'failed');assert.equal(m.stats().voices,11);
  assert.equal(m.stats().pending,0);assert.equal(c.sources.length,12);assert.equal(c.sources[0].links.length,0);
  c.sources[0].end();assert.equal(c.sources.length,12);
  assert.equal(m.play(event('next'),at),'played');assert.equal(m.stats().voices,12);
  m.dispose();b.dispose();assert.ok(c.sources.every(n=>!n.links.length));assert.ok(c.nodes.every(n=>!n.links.length));
});
test('route construction failure disconnects any previously attached node',()=>{
  const c=new Context();const create=c.createGain.bind(c);let calls=0;
  c.createGain=()=>{if(++calls===2)throw Error('allocation failure');return create();};
  assert.throws(()=>createSoundBus({context:c}),/allocation failure/);assert.equal(c.nodes.length,1);assert.equal(c.nodes[0].links.length,0);
});
