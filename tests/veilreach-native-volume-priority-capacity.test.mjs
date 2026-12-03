import test from 'node:test';
import assert from 'node:assert/strict';
import {planVeilreachPriorityCapacity} from '../src/veilreach/native-volume-hybrid.mjs';
test('visible repair fits through whole independent fallback restoration without increasing hard caps',()=>{
 const a={meshVertices:35376,volumeCount:40,addedVertices:108,addedVolumes:1,maxVolumes:51};
 const tiles=[{key:'protected',eligible:false,volumes:4,meshDelta:1000,distance:100},
 {key:'negative',eligible:true,volumes:1,meshDelta:-1000,distance:99},
 {key:'near',eligible:true,volumes:1,meshDelta:84,distance:10},
 {key:'far',eligible:true,volumes:1,meshDelta:120,distance:30}];
 const p=planVeilreachPriorityCapacity({...a,tiles});
 assert.ok(p);assert.deepEqual(p.restore,['far']);assert.equal(p.meshVertices,35364);assert.equal(p.volumeCount,40);
 assert.equal(planVeilreachPriorityCapacity({...a,tiles:tiles.slice(0,2)}),null);
 assert.deepEqual(planVeilreachPriorityCapacity({...a,addedVertices:0,addedVolumes:0,tiles}).restore,[]);
 assert.deepEqual(tiles.map(t=>t.key),['protected','negative','near','far']);
});
