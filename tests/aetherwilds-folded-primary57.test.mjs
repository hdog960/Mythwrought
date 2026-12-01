import assert from 'node:assert/strict';
import {foldedPrimaryLayout57,diagnoseFoldedPrimary57,foldedPrimaryOverlay57,surveyFoldedPrimary57} from '../src/aetherwilds/folded-primary-fiftyseven.mjs';
import {roomCatalog19} from '../src/aetherwilds/functionality-nineteen.mjs';
import {deviceTrial23} from '../src/aetherwilds/puzzle-devices-twentythree.mjs';
import {createAetherwildsProvider} from '../src/aetherwilds/provider.mjs';
import {createComposedWorld} from '../src/aetherwilds/composed-world.mjs';
const key=(x,y,z)=>[x,y,z].join(','),AIR='aw:air',summary=[];
for(const side of [1,-1]){
 const p=foldedPrimaryLayout57(side);assert.ok(p);assert.equal(p.roomIds.length,4);assert.equal(p.gates.length,3);assert.ok(p.cells.length<=96000);
 const rows=roomCatalog19(1).slice(0,4);rows[1]=deviceTrial23(1);const cells=new Map(p.cells.map(v=>[key(v.x,v.y,v.z),v.material]));assert.equal(cells.size,p.cells.length);
 let authored=0;for(let i=0;i<4;i++){const a=p.anchors[i];for(const c of rows[i].cells){assert.equal(cells.get(key(a.x+a.direction*c.x,c.y,a.z+a.direction*c.z)),c.material);authored++;}}assert.equal(authored,p.authoredCount);
 for(let i=1;i<p.route.length;i++){const a=p.route[i-1],b=p.route[i];assert.equal(Math.abs(a.x-b.x)+Math.abs(a.z-b.z),1);assert.equal(cells.get(key(b.x,b.y,b.z)),AIR);assert.equal(cells.get(key(b.x,b.y+1,b.z)),AIR);assert.ok(cells.get(key(b.x,b.y-1,b.z))!==AIR);}
 for(const g of p.gates){assert.ok(g.cells.every(v=>cells.get(key(v.x,v.y,v.z))===AIR));assert.ok(p.route.some(v=>key(v.x,v.y,v.z)===key(g.cells[0].x,g.cells[0].y,g.cells[0].z)));}
 summary.push({side,authored,cells:p.cells.length,route:p.route.length,span:p.span,devices:p.devices.length});
}
assert.equal(foldedPrimaryLayout57(0),null);assert.equal(surveyFoldedPrimary57({experimental:true,maxAttempts:481}),null);
const survey=surveyFoldedPrimary57({experimental:true,maxCenters:384,maxAttempts:480});assert.ok(survey);assert.ok(survey.stats.attempts<=480);assert.equal(Object.values(survey.stats.reasons).reduce((a,b)=>a+b,0),survey.stats.attempts);
for(const r of survey.records){const p=r.plan,o=foldedPrimaryOverlay57(r.w,p,{experimental:true,open:[0,1,2]}),c=foldedPrimaryOverlay57(r.w,p,{experimental:true});assert.ok(o&&c);assert.equal(foldedPrimaryOverlay57(r.w,{...p},{experimental:true}),null);assert.ok(o.changes.length<=96000);for(const v of p.route){assert.equal(o.cell(v.x,v.y,v.z),AIR);assert.equal(o.cell(v.x,v.y+1,v.z),AIR);assert.ok(o.cell(v.x,v.y-1,v.z)!==AIR);}for(const g of p.gates)for(const v of g.cells)assert.ok(c.cell(v.x,v.y,v.z)!==AIR);}
console.log(JSON.stringify({summary,survey:survey.stats,records:survey.records.map(r=>({seed:r.seed,x:r.x,y:r.y,z:r.z,rotation:r.rotation,side:r.side,changes:r.plan.changes,route:r.plan.route.length}))}));
