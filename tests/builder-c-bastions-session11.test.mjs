import test from 'node:test';
import assert from 'node:assert/strict';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {getBuilderCSession11DoorOverlays} from '../src/building-pool/builder-c-bastions/session11-door-overlays.mjs';
import {transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
import {getBuilderCSession11SupportWitnesses} from '../src/building-pool/builder-c-bastions/session11-support-witnesses.mjs';
test('S10 new static exterior and interior pairs with actual Pack2 geometry',()=>{
 let exterior=0,interior=0,panels=0;
 for(const b of getBuilderCSession11DoorOverlays(p2)){
  assert.ok(b.exterior.openClear&&b.exterior.closedBlocks);assert.ok(b.exterior.largestClosedProjectedGap<.56);
  exterior++;panels+=b.exterior.leaves.length;assert.equal(b.interior.unresolved.length,0);
  for(const p of b.interior.pairs){const s={open:true},[x,y,z]=p.center;
   const reject=transitionPair(p,s,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);
   assert.equal(reject.ok,false);assert.equal(reject.state,s);
   const c=transitionPair(p,s,false),o=transitionPair(p,c.state,true);
   assert.ok(c.ok&&o.ok);assert.ok(o.state.panels.every(p=>p.open));assert.ok(p.gap<.56);
   interior++;panels+=p.panels.length;
  }
 }
 assert.deepEqual([exterior,interior,panels],[2,10,48]);
});
test('24 excluded inherited columns retain openings and equipment with bounded lateral witnesses',()=>{
 let n=0,open=0,equipment=0;
 for(const b of getBuilderCSession11SupportWitnesses()){
  assert.equal(b.changedCells,0);assert.equal(b.quotaDelta,0);
  for(const w of b.witnesses){assert.equal(w.anchors.length,2);assert.equal(w.anchors[0].distance,1);assert.ok(w.anchors[1].distance<=2);assert.notDeepEqual(w.anchors[0].at,w.anchors[1].at);n++;if(w.type==='opening')open++;else equipment++;}
 }
 assert.deepEqual([n,open,equipment],[24,16,8]);
});
