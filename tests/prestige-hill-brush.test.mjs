import assert from 'node:assert/strict';
import test from 'node:test';
import {planPrestigeHillBrush} from '../src/civilization/prestige-hill-brush.mjs';
const scope={seed:17,site:'civ:surface-v1:17:0:0',generator:'mythwrought-world-ascension-v120',beforeSha256:'a'.repeat(64)};
const terrain=(x,y,z)=>y<=0?{kind:'solid',id:3}:{kind:'empty',id:0};
const opts={scope,biome:'desert',footprint:{min:[0,0],max:[9,9]},padY:6,clearHeight:2,readCell:terrain,current:()=>true};
test('minimum merged 11×11 core, deterministic irregular geology and bounded edits',()=>{
 const a=planPrestigeHillBrush(opts);assert.ok(a.ok);assert.deepEqual(a.platform,{min:[-1,-1],max:[10,10],topY:6});
 assert.deepEqual(a,planPrestigeHillBrush(opts));
 const entries=a.edits.map(e=>e.at.join(','));assert.equal(entries.length,new Set(entries).size);
 assert.ok(a.edits.every(e=>e.at[1]>0&&e.at[1]<=6&&e.prior===0));
 const shapes=['desert','snow','mountain','enchanted-forest','temperate'].map(b=>planPrestigeHillBrush({...opts,biome:b}));
 assert.ok(shapes.every(x=>x.ok));assert.equal(new Set(shapes.map(x=>JSON.stringify(x.edits.map(e=>e.at)))).size,5);
 assert.equal(new Set(shapes.map(x=>x.palette.surface)).size,5);
 const rim=a.columns.filter(q=>q.zone==='slope');assert.ok(new Set(rim.map(q=>q.topY)).size>1);
});
test('protect water halo and allow second-ring lowest toe only; unreadable lookahead aborts',()=>{
 const water=(v,y,z)=>v===5&&z===5&&y===0?{kind:'water',id:14}:terrain(v,y,z);
 assert.match(planPrestigeHillBrush({...opts,readCell:water}).reason,/water-(halo|second-ring-platform)/);
 const near=(v,y,z)=>v===-7&&z===-6&&y===0?{kind:'water',id:14}:terrain(v,y,z);
 const result=planPrestigeHillBrush({...opts,readCell:near});assert.ok(result.ok);
 const second=result.edits.filter(({at:[x,,z]})=>Math.max(Math.abs(x+7),Math.abs(z+6))===2);
 assert.deepEqual(second.map(e=>e.at),[[-5,1,-4]]);
 assert.ok(result.edits.every(({at:[x,,z]})=>Math.max(Math.abs(x+7),Math.abs(z+6))>1));
 const missing=(x,y,z)=>x===-4&&y===0&&z===0?null:terrain(x,y,z);
 assert.equal(planPrestigeHillBrush({...opts,readCell:missing}).reason,'unverified-cell');
});
test('10-deep solid contact, protrusion, independently bounded cave, no partial edits or writes',()=>{
 const atLimit=(x,y,z)=>y<=-4?{kind:'solid',id:3}:{kind:'empty',id:0};
 assert.ok(planPrestigeHillBrush({...opts,readCell:atLimit}).ok);
 const deep=(x,y,z)=>y<=-5?{kind:'solid',id:3}:{kind:'empty',id:0};
 const bad=planPrestigeHillBrush({...opts,readCell:deep});assert.equal(bad.reason,'no-solid-contact');assert.deepEqual(bad.edits,[]);
 const protrusion=(x,y,z)=>x===2&&z===3&&y===7?{kind:'solid',id:3}:terrain(x,y,z);
 assert.equal(planPrestigeHillBrush({...opts,readCell:protrusion}).reason,'protrusion');
 const cave=(x,y,z)=>x===2&&z===3&&y===2?{kind:'local-cave',id:0}:terrain(x,y,z);
 assert.equal(planPrestigeHillBrush({...opts,readCell:cave}).reason,'unverified-local-cave');
 assert.ok(planPrestigeHillBrush({...opts,readCell:(x,y,z)=>x===2&&z===3&&y===2?{kind:'local-cave',id:0,verifiedBounded:true}:terrain(x,y,z)}).ok);
 assert.equal(planPrestigeHillBrush({...opts,biome:'bog'}).reason,'invalid-input');
 const budget=planPrestigeHillBrush({...opts,maxEdits:20});assert.equal(budget.reason,'local-edit-budget');assert.deepEqual(budget.edits,[]);
});

test('clips a whole optional skirt column without clipping the required apron',()=>{
 const blocked=(x,y,z)=>x===-2&&z===4&&y===2?{kind:'protected',id:0}:terrain(x,y,z);
 const planned=planPrestigeHillBrush({...opts,readCell:blocked});
 assert.ok(planned.ok);assert.ok(!planned.columns.some(c=>c.xz.join(',')==='-2,4'));
 assert.ok(!planned.edits.some(e=>e.at[0]===-2&&e.at[2]===4));
 const required=(x,y,z)=>x===-1&&z===4&&y===2?{kind:'protected',id:0}:terrain(x,y,z);
 assert.equal(planPrestigeHillBrush({...opts,readCell:required}).reason,'protected-fill');
});

test('custom footprints smaller than the example retain a full apron',()=>{
 const p=planPrestigeHillBrush({...opts,footprint:{min:[0,0],max:[3,5]}});
 assert.ok(p.ok);assert.deepEqual(p.platform,{min:[-1,-1],max:[4,6],topY:6});
});

test('a stock neighbor veto clips only known protected slope, never an uncertain or required edit',()=>{
 const at=(x,y,z,tx,tz)=>x===tx&&z===tz&&y===2;
 const run=(tx,tz,verdict)=>planPrestigeHillBrush({...opts,
   inspectFill:(x,y,z)=>at(x,y,z,tx,tz)?verdict:'clear'});
 const clipped=run(-2,4,'protected');assert.ok(clipped.ok);
 assert.ok(!clipped.edits.some(e=>e.at[0]===-2&&e.at[2]===4));
 assert.equal(run(-1,4,'protected').reason,'protected-fill');
 assert.equal(run(-2,4,'unverified').reason,'unverified-fill');
});

test('unsupported decorative skirt is clipped but the pad and required shoulder still need solid contact',()=>{
 const mountain={...opts,biome:'mountain'};
 const voidAt=(tx,tz)=>(x,y,z)=>x===tx&&z===tz?{kind:'empty',id:0}:terrain(x,y,z);
 const result=planPrestigeHillBrush({...mountain,readCell:voidAt(-2,4)});
 assert.ok(result.ok);assert.ok(!result.columns.some(c=>c.xz.join(',')==='-2,4'));
 assert.ok(!result.edits.some(e=>e.at[0]===-2&&e.at[2]===4));
 for(const [x,z] of [[-1,4],[1,4]]){
   const bad=planPrestigeHillBrush({...mountain,readCell:voidAt(x,z)});
   assert.equal(bad.reason,'no-solid-contact');assert.deepEqual(bad.edits,[]);
 }
 const shoulder=planPrestigeHillBrush({...mountain,shoulders:[[-2,4]],readCell:voidAt(-2,4)});
 assert.equal(shoulder.reason,'no-solid-contact');assert.deepEqual(shoulder.edits,[]);
});
test('retained pad cap over authenticated shallow void is supported without replacing cap',()=>{
 const cap=(x,y,z)=>x===2&&z===3&&y===6?{kind:'solid',id:3}:terrain(x,y,z);
 const fill=planPrestigeHillBrush({...opts,readCell:cap,inspectFill:()=> 'clear'});
 assert.ok(fill.ok,JSON.stringify(fill));
 assert.deepEqual(fill.edits.filter(e=>e.at[0]===2&&e.at[2]===3).map(e=>e.at[1]),[1,2,3,4,5]);
 assert.ok(fill.edits.filter(e=>e.at[0]===2&&e.at[2]===3).every(e=>e.state.id===fill.palette.subsurface));
 assert.equal(planPrestigeHillBrush({...opts,readCell:cap,inspectFill:(x,y,z)=>x===2&&z===3&&y===5?'protected':'clear'}).reason,'protected-fill');
});