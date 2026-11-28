import test from 'node:test';
import assert from 'node:assert/strict';
import {createSoundBus} from '../../../src/polish/sound/bus.mjs';
import {createSoundEvent,soundFromEdit} from '../../../src/polish/sound/events.mjs';
import {createOneShotMixer,MAX_VOICES} from '../../../src/polish/sound/mixer.mjs';
class Context extends EventTarget {
  state='suspended'; currentTime=0; destination={}; sources=[]; gains=[]; bufferCount=0; fail=false;
  createGain(){const n={links:[],gain:{value:0,calls:[],setValueAtTime(v,t){this.value=v;this.calls.push(['set',v,t]);},linearRampToValueAtTime(v,t){this.value=v;this.calls.push(['ramp',v,t]);},cancelScheduledValues(){},cancelAndHoldAtTime(){}},connect(x){this.links.push(x);},disconnect(){this.links=[];}};this.gains.push(n);return n;}
  createBuffer(ch,n,r){this.bufferCount++;const data=new Float32Array(n);return {duration:n/r,getChannelData:()=>data};}
  createBufferSource(){const c=this,n={links:[],connect(x){this.links.push(x);},disconnect(){this.links=[];},start(t){if(c.fail)throw Error('start');this.started=t;},stop(t){this.stopped=t;},end(){this.onended?.();}};this.sources.push(n);return n;}
  async resume(){this.state='running';this.dispatchEvent(new Event('statechange'));}
  async suspend(){this.state='suspended';this.dispatchEvent(new Event('statechange'));}
}
const at=[0,0,0], event=(id,kind='footstep',p=at)=>createSoundEvent({id,kind,at:p,material:'stone',confirmed:true});
const setup=()=>{const context=new Context(),bus=createSoundBus({context}),mixer=createOneShotMixer({context,bus});return {context,bus,mixer};};
const fill=m=>{for(let i=0;i<MAX_VOICES;i++)assert.equal(m.play(event('f'+i),at),'played');};
test('gesture, dedupe, confirmed edit boundary and cached routing',async()=>{
  const {context:c,bus:b,mixer:m}=setup();assert.equal(c.bufferCount,51);assert.equal(m.stats().bufferBytes,643584);
  assert.equal(m.play(event('before'),at),'inactive');assert.equal(c.sources.length,0);
  assert.equal(await b.unlockFromGesture(true),true);assert.equal(m.play(event('before'),at),'duplicate');
  assert.equal(m.play(soundFromEdit({id:'bad',result:{ok:false}}),at),'invalid');
  assert.equal(m.play(event('ok','break'),at),'played');assert.equal(m.play(event('ok','break'),at),'duplicate');
  assert.equal(c.sources[0].links[0].links[0],b.inputs.sfx);assert.equal(c.bufferCount,51);
  c.sources[0].end();assert.equal(m.stats().voices,0);assert.equal(c.sources[0].links.length,0);m.dispose();b.dispose();
});
test('distance, gain envelope, conservative peak and malformed coordinates',async()=>{
  const {context:c,bus:b,mixer:m}=setup();await b.unlockFromGesture(true);
  assert.equal(m.play(event('far','break',[24,0,0]),at),'distant');
  assert.equal(m.play({...event('hole'),at:Array(3)},at),'invalid');
  assert.equal(m.play(event('near','break'),at),'played');assert.equal(m.play(event('half','break',[12,0,0]),at),'played');
  const levels=c.gains.slice(2).map(g=>Math.max(...g.gain.calls.map(x=>x[1])));
  assert.deepEqual(levels,[.14,.035]);assert.ok(MAX_VOICES*.14*(.55+1e-6)<1);
  assert.equal(c.gains[2].gain.calls.at(-1)[1],0);m.dispose();b.dispose();
});
test('strict source cap and priority replacement after retirement',async()=>{
  const {context:c,bus:b,mixer:m}=setup();await b.unlockFromGesture(true);fill(m);
  assert.equal(m.play(event('extra'),at),'capacity');assert.equal(m.play(event('important','break'),at),'replacing');
  assert.equal(c.sources.length,12);assert.equal(c.sources[0].stopped,.008);assert.equal(m.stats().pending,1);
  c.currentTime=.008;c.sources[0].end();assert.equal(c.sources.length,13);assert.equal(m.stats().voices,12);
  assert.equal(m.stats().pending,0);m.dispose();b.dispose();assert.ok(c.sources.every(s=>!s.links.length));
});
test('late replacement and interruption discard pending without catch-up',async()=>{
  const {context:c,bus:b,mixer:m}=setup();await b.unlockFromGesture(true);fill(m);
  m.play(event('urgent','denied'),at);c.currentTime=.1;c.sources[0].end();assert.equal(c.sources.length,12);
  m.play(event('new'),at);m.play(event('urgent2','denied'),at);await b.suspend();assert.equal(m.stats().voices,0);
  for(const s of c.sources)s.end();assert.equal(c.sources.length,13);await b.unlockFromGesture(true);
  assert.equal(m.play(event('urgent2','denied'),at),'duplicate');assert.equal(m.stats().voices,0);
  c.state='interrupted';c.dispatchEvent(new Event('statechange'));assert.equal(m.play(event('int'),at),'inactive');m.dispose();b.dispose();
});
test('independent mute, failed start cleanup, bounded IDs and disposal',async()=>{
  const {context:c,bus:b,mixer:m}=setup();await b.unlockFromGesture(true);b.setRoute('sfx',{muted:true});
  assert.equal(b.inputs.sfx.gain.value,0);assert.equal(b.inputs.ambience.gain.value,.25);
  c.fail=true;assert.equal(m.play(event('failure'),at),'failed');assert.equal(m.stats().voices,0);assert.equal(c.sources[0].links.length,0);
  for(let i=0;i<2200;i++)m.play(event('d'+i,'break',[25,0,0]),at);assert.equal(m.stats().remembered,2048);
  m.dispose();m.dispose();assert.equal(m.stats().buffers,0);assert.equal(m.play(event('disposed'),at),'invalid');assert.equal(b.active(),true);b.dispose();
});
