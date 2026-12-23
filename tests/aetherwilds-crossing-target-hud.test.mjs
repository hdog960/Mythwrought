import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../src/main.mjs',import.meta.url),'utf8');
const match=source.match(/    function applyCrossingLocation\(point,savedPose=null\)\{[\s\S]*?\n    \}\n    function observeFirstPair/);
assert(match,'Missing actual crossing location implementation');const fn=match[0].slice(0,match[0].lastIndexOf('\n    function observeFirstPair'));
// Exact historical actual Verdant crossing diagnostic recorded the old Overworld target 136,-26,118 while in Aetherwilds.
// The function under test is the production crossing function, not a duplicate implementation or navigation mock receipt.
function fixture({fail=false}={}){
 let transfers=0;const native={world:{},restoreWildlife(){},preparePosition(){return true;},close(){}};
 const context={pair:{b:{dimension:'aetherwilds_v1'}},nativeDimension:null,destination:native,savedNativeWildlife:null,
  ensureDestination(){if(fail)throw Error('destination unavailable');return native;},ensureMainLanding(){if(fail)throw Error('home unavailable');},collides(){return false;},
  mobSession:{dismount(){}},cancelAllPointers(){transfers++;},player:{x:136.5,feet:-25,z:122.57,vX:1,vY:2,vZ:3,onGround:true},
  seedLabel:{textContent:'WORLD 39092'},world:{seed:39092},canvas:{dataset:{activeDimension:'main',targetBlock:'136,-26,118',targetPlace:'136,-25,118',canPlace:'true'}},
  targetInfo:{textContent:'ANCIENT RUNE MASONRY'},lastTargetText:'ANCIENT RUNE MASONRY',healthRealm:'main',performance:{now:()=>0}};
 runInNewContext(fn,context);return {context,transfers:()=>transfers};
}
const target=ctx=>[ctx.canvas.dataset.targetBlock,ctx.canvas.dataset.targetPlace,ctx.canvas.dataset.canPlace,ctx.targetInfo.textContent,ctx.lastTargetText];
test('actual authoritative crossing clears stale realm targeting in both directions and forces new HUD refresh',()=>{
 const {context:c,transfers}=fixture();const entered=c.applyCrossingLocation({dimension:'aetherwilds_v1',x:348,y:34,z:-570});assert.equal(entered,false);
 assert.equal(c.canvas.dataset.activeDimension,'aetherwilds_v1');assert.equal(c.seedLabel.textContent,'AETHERWILDS');assert.deepEqual(target(c),['','','false','','']);
 assert.deepEqual([c.player.x,c.player.feet,c.player.z,c.player.vX,c.player.vY,c.player.vZ],[348.5,34.001,-569.5,0,0,0]);
 const nativeUpdate=source.match(/if\(targetInfo\.textContent!==label\)targetInfo\.textContent=label;/)?.[0];assert(nativeUpdate);
 c.label='AETHERWILDS LANDMARK';runInNewContext(nativeUpdate,c);assert.equal(c.targetInfo.textContent,c.label);
 c.canvas.dataset.targetBlock='349,34,-570';c.canvas.dataset.targetPlace='349,35,-570';c.canvas.dataset.canPlace='true';c.targetInfo.textContent='AETHERWILDS LANDMARK';c.lastTargetText='ANCIENT RUNE MASONRY';
 c.applyCrossingLocation({dimension:'main',x:136,y:-25,z:119});assert.equal(c.canvas.dataset.activeDimension,'main');assert.equal(c.seedLabel.textContent,'WORLD 39092');assert.deepEqual(target(c),['','','false','','']);assert.equal(c.nativeDimension,null);assert.equal(transfers(),2);
 const ordinaryUpdate=source.match(/      if\(display!==lastTargetText\)\{[\s\S]*?\n      \}\n      const echo/)?.[0];assert(ordinaryUpdate);
 c.display='ANCIENT RUNE MASONRY';c.focused=null;c.status={textContent:'Ready'};c.message=()=>{throw Error('unexpected message')};
 runInNewContext(ordinaryUpdate.slice(0,ordinaryUpdate.lastIndexOf('\n      const echo')),c);
 assert.equal(c.targetInfo.textContent,c.display);assert.equal(c.lastTargetText,c.display);
});
test('failed destination admission retains current realm HUD and movement',()=>{
 const {context:c,transfers}=fixture({fail:true}),before=target(c);assert.throws(()=>c.applyCrossingLocation({dimension:'aetherwilds_v1',x:348,y:34,z:-570}),/destination unavailable/);
  assert.deepEqual(target(c),before);assert.equal(c.canvas.dataset.activeDimension,'main');assert.equal(c.player.x,136.5);assert.equal(transfers(),0);
 c.nativeDimension=c.destination;c.canvas.dataset.activeDimension='aetherwilds_v1';c.targetInfo.textContent='AETHERWILDS';c.player.x=348.5;
 const nativeBefore=target(c);assert.throws(()=>c.applyCrossingLocation({dimension:'main',x:136,y:-25,z:119}),/home unavailable/);
 assert.deepEqual(target(c),nativeBefore);assert.equal(c.canvas.dataset.activeDimension,'aetherwilds_v1');assert.equal(c.player.x,348.5);assert.equal(transfers(),0);
});
