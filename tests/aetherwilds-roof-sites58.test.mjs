import assert from 'node:assert/strict';
import {roofProfile58,surveyDeepRoof58} from '../src/aetherwilds/roof-sites-fiftyeight.mjs';
import {foldedPrimaryOverlay57,foldedPrimaryLayout57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
const AIR='aw:air',key=v=>[v.x,v.y,v.z].join(',');
const s=surveyDeepRoof58({experimental:true,maxSites:48,maxProfiles:4800,maxFull:16});assert.ok(s);assert.ok(s.stats.profiles<=4800);assert.ok(s.stats.full<=16);assert.equal(s.stats.profileClear,s.stats.full);
assert.equal(s.stats.profiles,Object.values(s.stats.reasons).reduce((a,b)=>a+b,0)+s.stats.profileClear);assert.equal(surveyDeepRoof58({experimental:true,maxSites:49}),null);
const results=[];
for(const r of s.records){const p=r.plan,w=r.w,o=foldedPrimaryOverlay57(w,p,{experimental:true,open:[0,1,2]}),c=foldedPrimaryOverlay57(w,p,{experimental:true});assert.ok(o&&c);assert.equal(foldedPrimaryOverlay57(w,{...p},{experimental:true}),null);
 const q=foldedPrimaryLayout57(r.side),keys=new Set();let checked=0;
 for(const v of o.changes){assert.ok(!keys.has(key(v)));keys.add(key(v));assert.equal(w.cell(v.x,v.y,v.z),v.old);assert.equal(o.cell(v.x,v.y,v.z),v.material);checked++;}
 for(const v of p.approach){assert.equal(o.cell(v.x,v.y-1,v.z),w.cell(v.x,v.y-1,v.z));assert.equal(o.cell(v.x,v.y,v.z),AIR);assert.equal(o.cell(v.x,v.y+1,v.z),AIR);}
 for(const v of p.route){assert.ok(o.cell(v.x,v.y-1,v.z)!==AIR);assert.equal(o.cell(v.x,v.y,v.z),AIR);assert.equal(o.cell(v.x,v.y+1,v.z),AIR);}
 for(const g of p.gates)for(const v of g.cells){assert.equal(o.cell(v.x,v.y,v.z),AIR);assert.ok(c.cell(v.x,v.y,v.z)!==AIR);}
 results.push({seed:r.seed,x:r.x,y:r.y,z:r.z,rotation:r.rotation,side:r.side,id:p.id,changes:checked,approach:p.approach.length,route:p.route.length});
}
console.log(JSON.stringify({stats:s.stats,results}));
