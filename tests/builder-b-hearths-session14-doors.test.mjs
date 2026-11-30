import test from 'node:test';
import assert from 'node:assert/strict';
import {validateBlueprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
import {auditHearthsLintels,effectiveHearthsStatic} from '../src/building-pool/builder-b-hearths/session09-support.mjs';
import {getHearthsSession14DoorSuccessors} from '../src/building-pool/builder-b-hearths/session14-houses.mjs';
import {hearthsDoorBoxes,hearthsDoorCrossing,hearthsDoorCrossingSweep,transitionHearthsDoor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
import {BODY_RADIUS} from '../src/voxel.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
test('HB6 S14 two new paired door overlays',()=>{
 let n=0,probes=0,pairs=0,unchanged=0,lintels=0;
 for(const s of getHearthsSession14DoorSuccessors()){
  const b=s.original;for(let i=0;i<b.placements.length;i++){const p=b.placements[i],q=s.staticPlacements[i];if(p.role!=='door'){assert.equal(p,q);unchanged++;}else assert.ok(q.at.join(',')===p.at.join(',')&&['wall','partition'].includes(q.role));}
  for(const d of s.doors){n++;const o=hearthsDoorBoxes(d,true),c=hearthsDoorBoxes(d,false),sw=hearthsDoorCrossingSweep(d);assert.equal(o.length,6);assert.equal(c.length,6);assert.ok(!o.some(b=>overlap(b,sw)));for(let k=0;k<=22;k++){probes++;const offset=Math.max(-(.5-BODY_RADIUS),Math.min(.5-BODY_RADIUS,-.22+.02*k));assert.ok(c.some(b=>overlap(b,hearthsDoorCrossingSweep(d,offset))));}const reject=transitionHearthsDoor(d,true,[hearthsDoorCrossing(d,0)]),close=transitionHearthsDoor(d,true),open=transitionHearthsDoor(d,false);assert.ok(!reject.ok&&reject.open);assert.ok(close.ok&&!close.open&&close.panels.every(p=>!p.open));assert.ok(open.ok&&open.open&&open.panels.every(p=>p.open));for(const e of s.doors.filter(e=>e!==d)){pairs++;assert.ok(![...hearthsDoorBoxes(e,true),...hearthsDoorBoxes(e,false)].some(b=>overlap(b,sw)));}}
  const e=effectiveHearthsStatic(s);assert.ok(validateBlueprint(e));assert.equal(e.id,b.id);const l=auditHearthsLintels(s);lintels+=l.length;assert.ok(l.every(x=>x.lintel&&x.left&&x.right));
 }
 assert.deepEqual([n,probes,pairs,unchanged,lintels],[20,460,182,20282,70]);
});
