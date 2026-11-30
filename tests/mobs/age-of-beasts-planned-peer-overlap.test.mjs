import test from 'node:test';
import assert from 'node:assert/strict';
import {planBodyVolume,bodiesOverlap,plannedBodiesOverlap} from '../../src/mobs/age-of-beasts/body-contract.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
test('cached full peer plans preserve exact overlap, contact and unknown rejection across all 60 expansion bodies',()=>{
 const catalog=completeBeastCandidateCatalog(),body=catalog.candidates.map(c=>c.record.body);
 let cases=0;
 for(let i=0;i<body.length;i++){
  const a=body[i],b=body[(i*17+3)%body.length],p=[15.75,-35,16.25],ap=planBodyVolume(p,a);
  assert.ok(ap);
  for(const delta of [-.02,0,.000005,.00002,.02]){
   const q=[p[0]+a.radius+b.radius+delta,p[1],p[2]],bp=planBodyVolume(q,b);
   assert.ok(bp);
   const expected=delta<-.00001;
   assert.equal(plannedBodiesOverlap(ap,bp),expected);
   assert.equal(bodiesOverlap(p,a,q,b),expected);cases++;
   const y=[p[0],p[1]+a.height+delta,p[2]],yp=planBodyVolume(y,b);
   assert.ok(yp);
   assert.equal(plannedBodiesOverlap(ap,yp),expected);
   assert.equal(bodiesOverlap(p,a,y,b),expected);cases++;
  }
  assert.equal(plannedBodiesOverlap(ap,null),null);
  assert.equal(plannedBodiesOverlap(null,ap),null);
 }
 assert.equal(cases,600);console.log('AB45 planned peer overlap cases',cases);
});
