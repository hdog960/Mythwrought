import test from 'node:test';
import assert from 'node:assert/strict';
import * as p2 from '../src/builder-assets/pack2.mjs';
import {getBuilderCSession18DoorOverlays} from '../src/building-pool/builder-c-bastions/session18-door-overlays.mjs';
import {transitionPair} from '../src/building-pool/builder-c-bastions/session7-interior-doors.mjs';
test('S17 actual static paired geometry and isolated atomic transitions',()=>{let exterior=0,interior=0,panels=0;for(const b of getBuilderCSession18DoorOverlays(p2)){assert.ok(b.exterior.openClear&&b.exterior.closedBlocks);assert.ok(b.exterior.largestClosedProjectedGap<.56);exterior++;panels+=b.exterior.leaves.length;assert.equal(b.interior.unresolved.length,0);for(const p of b.interior.pairs){const s={open:true},[x,y,z]=p.center,reject=transitionPair(p,s,false,[[x-.28,y,z-.28,x+.28,y+1.78,z+.28]]);assert.equal(reject.ok,false);assert.equal(reject.state,s);const c=transitionPair(p,s,false),o=transitionPair(p,c.state,true);assert.ok(c.ok&&o.ok);assert.ok(o.state.panels.every(p=>p.open));assert.ok(p.gap<.56);interior++;panels+=p.panels.length;}}assert.deepEqual([exterior,interior,panels],[2,14,64])});
