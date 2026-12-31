import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {BLOCK} from '../src/voxel.mjs';
import {planForegroundClearExterior,recheckForegroundExteriorPlan,foregroundCandidateDiagnostics} from '../tools/civilization/prestige-foreground-clear-exterior-cached-DOT-dense-proposal.mjs';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const rows=[];for(let x=-7;x<=7;x++)for(let z=-5;z<=5;z++)for(let y=0;y<=8;y++)if(x===-7||x===7||z===-5||z===5||y===8)rows.push({at:[x,y,z],role:y===8?'roof':'wall'});
const source=new Set(rows.map(r=>r.at.join())),world={get:(x,y,z)=>y<0||source.has([x,y,z].join())?BLOCK.STONE:BLOCK.AIR};
const identity={viewport:{width:820,height:595},plot:{canonicalId:'test:fixture',sourceVersion:'a'.repeat(64),origin:[-7,0,-5],turns:0},manifestSha256:'b'.repeat(64),pairSha256:'c'.repeat(64),nativeSha256:'d'.repeat(64)},options={...identity,bearings:16,gaps:[7,11,15,20],targets:[.41],band:[-2,8]};
test('opt-in diagnostic candidate inventory leaves accepted stock plan and recheck unchanged',()=>{
 const original=planForegroundClearExterior(world,rows,options),observed=planForegroundClearExterior(world,rows,{...options,includeCandidateDiagnostics:true}),{candidateDiagnostics:d,...plan}=observed;
 assert(original.ready);assert.deepEqual(plan,original);assert(recheckForegroundExteriorPlan(world,rows,observed,identity));
 assert.equal(d.rows.length,observed.candidateCount);assert(!d.authority&&!d.installed&&!d.verified&&d.candidateOnly);assert.equal(d.ownersSha256,hash(plan.owners));
 for(const x of d.rows){assert.deepEqual(x.seat,x.candidate.seat);assert.equal(x.angle,x.candidate.angle);assert.equal(x.countableSha256,hash(x.countable));assert.equal(x.candidateSha256,hash(x.candidate));assert.deepEqual(x.missing,plan.owners.filter(k=>!x.countable.includes(k)));}
});
test('same-side lawful candidates remain visible to diagnostics without creating complementary acceptance',()=>{
 const opts={...options,seatFilter:([x,,z])=>z>15&&Math.abs(x)<12},base=planForegroundClearExterior(world,rows,opts),withDiagnostic=planForegroundClearExterior(world,rows,{...opts,includeCandidateDiagnostics:true}),{candidateDiagnostics:d,...plain}=withDiagnostic;
 assert(!base.ready&&base.views.length===0&&base.candidateCount>0);assert.deepEqual(plain,base);assert.equal(d.rows.length,base.candidateCount);assert.deepEqual(base.uncovered,base.owners);assert.throws(()=>recheckForegroundExteriorPlan(world,rows,withDiagnostic,opts));
});
test('candidate diagnostics distinguish incomplete and ineligible coverage and cannot mutate already-computed candidates',()=>{
 const owners=['g','sky'],base={seat:[0,0,15],target:[0,4,0],angle:0,countable:['g'],visible:owners,ineligible:['sky']},full={...base,countable:owners.slice(),ineligible:[]};
 const d=foregroundCandidateDiagnostics([base,full],owners);assert(!d.rows[0].fullSource&&d.rows[1].fullSource);assert.deepEqual(d.rows[0].missing,['sky']);d.rows[0].candidate.seat[0]=99;d.rows[0].countable.push('sky');assert.deepEqual(base.seat,[0,0,15]);assert.deepEqual(base.countable,['g']);
 assert.throws(()=>foregroundCandidateDiagnostics([{...base,countable:['foreign']}],owners));assert.throws(()=>planForegroundClearExterior(world,rows,{...options,includeCandidateDiagnostics:'yes'}));
});
