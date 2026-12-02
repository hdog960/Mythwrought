import test from 'node:test';
import assert from 'node:assert/strict';
import {BODY_RADIUS,BODY_HEIGHT} from '../src/voxel.mjs';
import {getHearthsDoorSuccessors,hearthsDoorBoxes,hearthsDoorCrossing,hearthsDoorCrossingSweep,transitionHearthsDoor} from '../src/building-pool/builder-b-hearths/session08-door-successors.mjs';
const overlap=(a,b)=>[0,1,2].every(i=>Math.min(a[i+3],b[i+3])>Math.max(a[i],b[i]));
test('HB6 S08 actual paired source door closure, offset crossing and atomic state',()=>{
 const successors=getHearthsDoorSuccessors();assert.equal(successors.length,12);
 let n=0,pairs=0,closure=0,unchanged=0;
 for(const s of successors){
  assert.equal(s.id,s.original.id);assert.equal(s.quotaDelta,0);assert.equal(s.worldPlacement,false);assert.equal(s.liveIntegration,false);
  assert.equal(s.staticPlacements.length,s.original.placements.length);
  for(let i=0;i<s.original.placements.length;i++){
   const p=s.original.placements[i],q=s.staticPlacements[i];
   if(p.role!=='door'){assert.equal(p,q);unchanged++;}
   else assert.ok(q.at.join(',')===p.at.join(',')&&['wall','partition'].includes(q.role));
  }
  for(const d of s.doors){
   n++;const open=hearthsDoorBoxes(d,true),closed=hearthsDoorBoxes(d,false),sweep=hearthsDoorCrossingSweep(d);
   assert.ok(open.length===6&&closed.length===6);
   assert.ok(!open.some(b=>overlap(b,sweep)));
   for(let k=0;k<=22;k++){
    const offset=Math.max(-(.5-BODY_RADIUS),Math.min(.5-BODY_RADIUS,-.22+.02*k));
    assert.ok(closed.some(b=>overlap(b,hearthsDoorCrossingSweep(d,offset))));closure++;
   }
   const occupied=hearthsDoorCrossing(d,0),blocked=transitionHearthsDoor(d,true,[occupied]);
   assert.ok(!blocked.ok&&blocked.open===true);
   const c=transitionHearthsDoor(d,true,[]),o=transitionHearthsDoor(d,false,[]);
   assert.ok(c.ok&&c.open===false&&c.panels.length===2&&c.panels.every(p=>p.open===false));
   assert.ok(o.ok&&o.open===true&&o.panels.length===2&&o.panels.every(p=>p.open===true));
   for(const e of s.doors.filter(x=>x!==d)){pairs++;assert.ok(![...hearthsDoorBoxes(e,true),...hearthsDoorBoxes(e,false)].some(b=>overlap(b,sweep)));}
  }
 }
 assert.deepEqual([n,pairs,closure,unchanged],[111,950,2553,109821]);
 assert.equal(BODY_RADIUS,.28);assert.equal(BODY_HEIGHT,1.78);
});
test('HB6 S08 source roof load path categorization is not span certification',()=>{
 const totals={direct:0,window:0,door:0,span:0,other:0};
 for(const s of getHearthsDoorSuccessors()){
  const v=new Map(s.staticPlacements.map(p=>[p.at.join(','),p])),doorCols=new Set(s.doors.map(d=>d.portalAt[0]+','+d.portalAt[2]));
  for(const p of s.staticPlacements.filter(p=>p.role==='roof')){
   const [x,,z]=p.at,col=[1,2,3,4].map(y=>v.get([x,y,z].join(',')));
   if(doorCols.has(x+','+z))totals.door++;
   else if(col.some(q=>q?.role==='window'))totals.window++;
   else if(col.every(q=>q&&['wall','partition','support'].includes(q.role)&&['live:wood','pack1:006','pack2:013','pack5:080'].includes(q.asset)))totals.direct++;
   else if(col.some(q=>!q))totals.span++;
   else totals.other++;
  }
 }
 assert.deepEqual(totals,{direct:3273,window:202,door:111,span:16768,other:24});
});
