import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planHeightStream} from '../src/world-height-stream.mjs';
import {runtimeMeshKey,UpperIndexedMap} from '../src/world-height.mjs';
import {chunkWindow} from '../src/voxel.mjs';
import {markMobSourceMutation} from '../src/mobs/source-edit-epoch.mjs';

test('outer roof bases use spare ground slots without displacing selected construction',()=>{
 // Recorded Meadowacre section coordinates and road position. The added
 // neighbor and owner maps are controls, not evidence of another placement.
 const player={x:-1914.5,feet:9,z:3442.5};
 const legacy=chunkWindow(player.x,player.z).map(c=>({...c,section:0}));
 const columns=['-121,215','-120,215','-121,216','-120,216','-119,216','-121,217','-120,217','-119,217'];
 const roofs=new Set(columns.map(k=>'sky:'+k+',0'));
 const edits=new UpperIndexedMap(columns.map(k=>{
  const [x,z]=k.split(',').map(Number);
  return [[x*16,11,z*16].join(','),3];
 }));
 const world={get(){throw Error('no voxel reads');},edits,pack2Cells:new UpperIndexedMap(),
  pack3Runtime:{entries:()=>[],upperOccupied:k=>roofs.has(k)},
  manual14Layer:{entriesInSection:()=>[],upperOccupied:()=>false},
  pack5Layer:{count:()=>0,upperOccupied:()=>false}};
 const read=()=>{
  const keys=planHeightStream(world,player,legacy).map(c=>runtimeMeshKey(c.cx,c.cz,c.section));
  assert.equal(keys.length,25);assert.equal(new Set(keys).size,25);
  for(const c of legacy.filter(c=>c.distance<=2))assert(keys.includes(runtimeMeshKey(c.cx,c.cz,0)));
  for(const k of [...columns,...roofs])assert(keys.includes(k),k);
  return keys;
 };
 const first=read();
 assert(!first.includes('-122,214')&&!first.includes('-118,214'));
 edits.set([-122*16,7,214*16].join(','),3);
 markMobSourceMutation(world);
 assert(read().includes('-122,214'));
 world.manual14Layer.entriesInSection=(x,z)=>x===-118&&z===214?[{}]:[];
 const both=read();
 assert(both.includes('-122,214')&&both.includes('-118,214'));
 // A multi-cell furnishing has no authoritative column index here.
 world.pack5Layer.count=()=>1;
 const actual=planHeightStream(world,player,legacy);
 const fallback=planHeightStream({...world,manual14Layer:null},player,legacy);
 assert.deepEqual(actual,fallback);
 world.pack5Layer.count=()=>0;
 for(const feet of [2,16,32])assert.deepEqual(planHeightStream(world,{...player,feet},legacy),
  planHeightStream({...world,manual14Layer:null},{...player,feet},legacy));
});
