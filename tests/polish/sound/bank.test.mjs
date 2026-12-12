import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createSoundBank,createMaterialResolver,SFX_MAX_BYTES,SFX_PEAK,SFX_SAMPLE_RATE} from '../../../src/polish/sound/bank.mjs';
import {createSoundEvent,soundFromEdit} from '../../../src/polish/sound/events.mjs';
const bank=createSoundBank();
const event=(kind,material,id='cue:1')=>createSoundEvent({id,kind,material,at:[0,0,0],confirmed:true});
const digest=pcm=>createHash('sha256').update(Buffer.from(pcm.buffer,pcm.byteOffset,pcm.byteLength)).digest('hex');
test('complete cached bank is bounded mono PCM with finite values and click-safe endpoints',()=>{
  assert.equal(bank.size,51);
  let bytes=0;
  const hashes=new Set();
  for (const cue of bank.entries()) {
    assert.equal(cue.sampleRate,SFX_SAMPLE_RATE);
    assert.ok(cue.pcm instanceof Float32Array);
    assert.ok(cue.pcm.length<=.22*SFX_SAMPLE_RATE);
    assert.equal(Math.abs(cue.pcm[0]),0); assert.equal(Math.abs(cue.pcm.at(-1)),0);
    let peak=0,energy=0;
    for(const s of cue.pcm){assert.ok(Number.isFinite(s)); peak=Math.max(peak,Math.abs(s));energy+=s*s;}
    assert.ok(peak<=SFX_PEAK+1e-7 && peak>=.29);
    assert.ok(energy/cue.pcm.length>1e-5);
    bytes+=cue.pcm.byteLength;hashes.add(digest(cue.pcm));
  }
  assert.equal(hashes.size,51);assert.equal(bytes,bank.bytes);assert.ok(bytes<=SFX_MAX_BYTES);
});
test('rebuilding produces exact same PCM and IDs select cached variants without allocation',()=>{
  const other=createSoundBank();
  assert.deepEqual([...bank.entries()].map(c=>digest(c.pcm)),[...other.entries()].map(c=>digest(c.pcm)));
  const used=new Set();
  for(let i=0;i<32;i++){
    const e=event('break','stone',`edit:${i}`);
    assert.equal(bank.select(e),bank.select(e));used.add(bank.select(e).key);
  }
  assert.equal(used.size,3);
});
test('four surface steps and neutral fallback have distinct signals',()=>{
  const hashes=['stone','soil','wood','snow','neutral'].map(m=>digest(bank.select(event('footstep',m)).pcm));
  assert.equal(new Set(hashes).size,5);
  assert.equal(bank.select(event('footstep','other')),bank.select(event('footstep','neutral')));
  assert.notEqual(bank.select(event('break','wood')).key,bank.select(event('place','wood')).key);
});
test('material lookup consumes host names without allocating or modifying numeric IDs',()=>{
  const names=Object.freeze({1:'grass',2:'earth',3:'stone',4:'timber',7:'leaf canopy',400:'Mountain slate',407:'Snow-laden conifer needles',502:'Alpine snow',511:'Alpine dwarf pine trunk',900:'Unknown stone-look object'});
  const resolve=createMaterialResolver(names);
  assert.deepEqual([1,2,3,4,7,400,407,502,511,900,999,-1,'3'].map(resolve),
    ['soil','soil','stone','wood','neutral','stone','snow','snow','wood','neutral','neutral','neutral','neutral']);
  assert.equal(createMaterialResolver(null)(3),'neutral');
  assert.equal(createMaterialResolver(Object.create({3:'stone'}))(3),'neutral');
});
test('confirmed edit event routes removed/placed material; rejection stays silent unless explicitly blocked',()=>{
  const materialForBlock=createMaterialResolver({3:'stone',4:'timber'});
  for(const [mode,block,kind,material] of [['mine',3,'break','stone'],['place',4,'place','wood']]){
    const e=soundFromEdit({id:'edit:1',result:{ok:true,mode,block,cell:[0,256,0]},materialForBlock});
    assert.match(bank.select(e).key,new RegExp(`^${kind}:${material}:`));
  }
  const rejection={id:'edit:2',result:{ok:false,reason:'Placement space occupied'},blockedCell:[0,-210,0]};
  assert.equal(bank.select(soundFromEdit(rejection)),null);
  assert.match(bank.select(soundFromEdit({...rejection,blockedCue:true})).key,/^denied:neutral:/);
  assert.equal(bank.select(soundFromEdit({...rejection,blockedCue:true,result:{...rejection.result,requiresRecovery:true}})),null);
});
test('invalid event metadata is rejected and non-material cues share neutral bank',()=>{
  for(const e of [null,{}, {version:2,id:'a',kind:'break'},{version:1,id:'!',kind:'break'},{version:1,id:'a',kind:'unknown'}]) assert.equal(bank.select(e),null);
  for(const kind of ['denied','interaction']) assert.equal(bank.select(event(kind,'wood')),bank.select(event(kind,'snow')));
});
