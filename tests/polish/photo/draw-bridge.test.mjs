import test from 'node:test';
import assert from 'node:assert/strict';
import {createPhotoDrawBridge} from '../../../src/polish/photo/draw-bridge.mjs';

test('only a confirmed current canvas draw delivers synchronously, once',()=>{
  const canvas={},other={};let eligible=false,checks=0,calls=0;
  const b=createPhotoDrawBridge({canvas,canConfirm(){checks++;return eligible;}});
  assert.equal(b.confirmDraw(canvas),false);assert.equal(checks,0);
  b.afterDraw(value=>{assert.equal(value,canvas);calls++;});
  assert.equal(b.confirmDraw(other),false);assert.equal(checks,0);
  assert.equal(b.confirmDraw(canvas),false);assert.equal(calls,0);
  eligible=true;assert.equal(b.confirmDraw(canvas),true);assert.equal(calls,1);
  assert.equal(b.confirmDraw(canvas),false);assert.equal(checks,2);
});
test('one request, identity-safe cancellation and no stale capture after dispose',()=>{
  const canvas={},b=createPhotoDrawBridge({canvas,canConfirm:()=>true});let calls=0;
  const cancel=b.afterDraw(()=>calls++);assert.throws(()=>b.afterDraw(()=>{}));
  cancel();b.afterDraw(()=>calls++);cancel();assert.equal(b.confirmDraw(canvas),true);
  b.afterDraw(()=>calls++);b.dispose();b.dispose();assert.equal(b.confirmDraw(canvas),false);
  assert.throws(()=>b.afterDraw(()=>{}));assert.equal(calls,1);
});
test('invalid host or failed eligibility does not produce a photo',()=>{
  assert.throws(()=>createPhotoDrawBridge({canvas:{}}));
  const canvas={};let fail=true,calls=0;
  const b=createPhotoDrawBridge({canvas,canConfirm(){if(fail)throw Error('context lost');return true;}});
  b.afterDraw(()=>calls++);assert.equal(b.confirmDraw(canvas),false);assert.equal(calls,0);
  fail=false;assert.equal(b.confirmDraw(canvas),true);assert.equal(calls,1);
});
test('reentrant confirmation cannot consume a new request in the same delivery',()=>{
  const canvas={},b=createPhotoDrawBridge({canvas,canConfirm:()=>true});let calls=0;
  b.afterDraw(()=>{calls++;b.afterDraw(()=>calls++);assert.equal(b.confirmDraw(canvas),false);});
  assert.equal(b.confirmDraw(canvas),true);assert.equal(calls,1);
  assert.equal(b.confirmDraw(canvas),true);assert.equal(calls,2);
});
test('eligibility callback cannot replace or recursively deliver the pending request',()=>{
  const canvas={};let replace=true,calls=0,cancel;
  const b=createPhotoDrawBridge({canvas,canConfirm(){if(replace){replace=false;cancel();b.afterDraw(()=>calls++);assert.equal(b.confirmDraw(canvas),false);}return true;}});
  cancel=b.afterDraw(()=>assert.fail('cancelled request delivered'));
  assert.equal(b.confirmDraw(canvas),false);assert.equal(calls,0);
  assert.equal(b.confirmDraw(canvas),true);assert.equal(calls,1);
});
