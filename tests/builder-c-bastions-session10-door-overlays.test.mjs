import test from 'node:test';
import assert from 'node:assert/strict';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {getBuilderCSession10DoorOverlays} from '../src/building-pool/builder-c-bastions/session10-door-overlays.mjs';
import {transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
test('S09 paired static doors and isolated atomic guards',()=>{let n=0;for(const b of getBuilderCSession10DoorOverlays(p2)){assert.ok(b.exterior.openClear&&b.exterior.closedBlocks);assert.ok(b.exterior.largestClosedProjectedGap<.56);assert.equal(b.interior.unresolved.length,0);for(const pair of b.interior.pairs){const s={open:true},[x,y,z]=pair.center;const reject=transitionPair(pair,s,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);assert.equal(reject.ok,false);assert.equal(reject.state,s);const c=transitionPair(pair,s,false),o=transitionPair(pair,c.state,true);assert.ok(c.ok&&o.ok);assert.ok(o.state.panels.every(p=>p.open));n++;}}assert.equal(n,11);});
