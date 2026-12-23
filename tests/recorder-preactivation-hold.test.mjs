import test from 'node:test';import assert from 'node:assert/strict';import {recorderMp4Fixture} from './recorder-preactivation-hold-fixture.mjs';import {shortenRecorderPreactivationHold} from '../src/recorder-preactivation-hold.mjs';
const timing={requestedMs:7800,activeMs:3200};
const top=(b,kind)=>{for(let at=0;at+8<=b.length;){const n=b.readUInt32BE(at);if(b.toString('ascii',at+4,at+8)===kind)return b.subarray(at,at+n);at+=n;}throw Error(kind);};
test('lossless timing correction shortens one verified preactivation hold and preserves every encoded byte',()=>{
 const a=recorderMp4Fixture(),copy=Buffer.from(a),r=shortenRecorderPreactivationHold(a,timing);assert(r);assert.deepEqual(a,copy);assert.equal(r.bytes.length,a.length);
 const b=Buffer.from(r.bytes);assert.deepEqual(top(a,'mdat'),top(b,'mdat'));assert.deepEqual(top(a,'mfra'),top(b,'mfra'));assert(r.afterMs>=timing.activeMs&&r.afterMs<=4500);assert(r.removedMs>3000);assert(r.holdStartMs+r.removedMs<r.safePreactivationEndMs);
});
test('uncertain, malformed, unsupported or non-preactivation timing fails closed',()=>{
 for(const options of [{handler:'soun'},{extraTrack:true},{trunFlags:0x01000f05},{offset:4},{tfdt:1},{firstFlags:0},{declaredOffset:42}])assert.equal(shortenRecorderPreactivationHold(recorderMp4Fixture(options),timing),null);
 const normal=Array(51).fill(2400),late=Array.from({length:51},(_,i)=>i===45?105000:i===50?1000:2400),two=Array.from({length:51},(_,i)=>[10,20].includes(i)?62000:2400),tail=Array.from({length:51},(_,i)=>i===10?105000:i===50?10000:2400);
 for(const durations of [normal,late,two,tail])assert.equal(shortenRecorderPreactivationHold(recorderMp4Fixture({durations}),timing),null);
 const valid=recorderMp4Fixture();for(const t of [{requestedMs:10500,activeMs:3200},{requestedMs:7300,activeMs:3200},{requestedMs:7800,activeMs:7200},{requestedMs:7800,activeMs:2000}])assert.equal(shortenRecorderPreactivationHold(valid,t),null);
 assert.equal(shortenRecorderPreactivationHold(valid.subarray(0,-1),timing),null);assert.equal(shortenRecorderPreactivationHold(new Uint8Array(100),timing),null);
});
