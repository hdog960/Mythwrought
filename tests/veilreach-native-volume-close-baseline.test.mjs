import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareVeilreachCloseBaseline,veilreachCloseAnchor,veilreachProxyRayOwner} from '../src/veilreach/native-volume-close-baseline.mjs';
const row={key:'sky:0,0,1',values:Array(54).fill(0)};
const finish=g=>{let r;do{r=g.next()}while(!r.done);return r.value;};
test('close anchor uses exact signed section centers, private partial rows and current mask',()=>{
  let revision=4,masked=new Set(['old']),seen,closed=0;
  const args={terrain:{},world:{edits:new Map()},focus:{x:-.1,z:31.99,feet:115.6},revision,readRevision:()=>revision,readMasked:()=>masked,
    makeAtlas:function*(terrain,x,z,world,feet,stats,focus){try{assert.deepEqual([x,z,feet],[-8,24,120]);assert.equal(world.edits.size,0);yield [row];seen=focus();return [row];}finally{closed++;}}};
  assert.deepEqual(veilreachCloseAnchor(args.focus),{x:-8,z:24,feet:120});
  const g=prepareVeilreachCloseBaseline(args);assert.deepEqual(g.next(),{done:false,value:undefined});masked=new Set(['new']);
  const result=g.next().value;assert.ok(result.accepted);assert.equal(result.owners,1);assert.equal(result.vertices,6);assert.deepEqual([...seen.masked],['new']);assert.equal(closed,1);
  const stale=prepareVeilreachCloseBaseline(args);stale.next();revision++;assert.deepEqual(stale.next().value,{accepted:false,reason:'stale'});assert.equal(closed,2);
  revision=4;const canceled=prepareVeilreachCloseBaseline(args);canceled.next();canceled.return();assert.equal(closed,3);
  assert.equal(finish(prepareVeilreachCloseBaseline({...args,makeAtlas:function*(){return [row,row]}})).reason,'invalid-rows');
  assert.equal(finish(prepareVeilreachCloseBaseline({...args,makeAtlas:function*(){return [{...row,values:{length:54*6145}}]}})).reason,'budget');
});
test('proxy ray diagnostic identifies nearest front face and excludes physical keys',()=>{
  const quad=(x,key)=>({key,values:[[x,0,0],[x,0,2],[x,2,2],[x,0,0],[x,2,2],[x,2,0]].flatMap(p=>[...p,1,1,1,0,0,512])});
  const a=quad(3,'near'),b=quad(5,'far');
  assert.deepEqual(veilreachProxyRayOwner([b,a],[0,1,1],[1,0,0]),{key:'near',t:3,axis:0,area:4,nativeSectionShell:false});
  assert.equal(veilreachProxyRayOwner([a,b],[0,1,1],[1,0,0],new Set(['near'])).key,'far');
  assert.equal(veilreachProxyRayOwner([a,b],[0,2,1],[1,0,0]),null);
  assert.equal(veilreachProxyRayOwner([a,b],[6,1,1],[-1,0,0]),null);
});

test('current upward capacity reserve is sampled at detail selection, not request creation',()=>{
  let upward=false,seen=null;
  const g=prepareVeilreachCloseBaseline({terrain:{},world:{},focus:{x:42,z:28,feet:49},revision:1,readRevision:()=>1,readMasked:()=>new Set(),
    reserveConnected:()=>upward,makeAtlas:function*(terrain,x,z,world,feet,stats,focus){yield;seen=focus();return [row];}});
  assert.equal(g.next().done,false);upward=true;
  const done=g.next();assert.ok(done.done&&done.value.accepted);assert.equal(seen.reserveConnected,true);
  assert.equal(done.value.vertices,6);
});
