import test from 'node:test';import assert from 'node:assert/strict';import{gunzipSync}from'node:zlib';import{execFileSync}from'node:child_process';import{legacyHashOwnerRows,matchesLegacyOwnerReference}from'./legacy-hash-owner-rows.mjs';import{createPrestigeOwnerIndex}from'./prestige-owner-claims.mjs';
const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:32*1024*1024}),head=git('rev-parse','HEAD').toString().trim(),readBlob=path=>git('cat-file','blob',head+':'+path),approvals=JSON.parse(gunzipSync(readBlob('assets/civilization/ordinary-desert-production/production-approvals.json.gz'))).admissions;
const prefix='docs/developer-checkpoints/evidence/2026-12-23/',fixtures=[
 ['r4:healers-house:temperate:large:01','temperate-large01-healer-catalog-304',[3512,8,-1894]],
 ['r4:healers-house:temperate:large:02','temperate-large02-healer-catalog-306',[3535,9,-1893]],
 ['r4:library:temperate:medium:02','temperate-medium02-library-catalog-312',[3512,9,-1893]],
 ['r4:library:temperate:large:01','temperate-large01-library-catalog-313',[3512,9,-1895]],
 ['r4:library:temperate:large:02','temperate-large02-library-catalog-314',[3519,9,-1890]]];
const inputs=fixtures.map(([id,path])=>({admission:approvals.find(x=>x.canonicalId===id),base:prefix+path,readBlob}));const all=inputs.flatMap(x=>legacyHashOwnerRows(x)),exact=all.filter(x=>x.seed===27051);
test('five actual legacy approved reviews resolve ten exact sites and five real historical owners',()=>{assert.equal(all.length,10);assert.deepEqual(exact.map(x=>x.origin),fixtures.map(x=>x[2]));assert(exact.every(x=>x.roadCoverage==='sealed-paved-cells-only'&&x.road.length===5));});
const first=inputs[0],pair=exact[0].pairPath;
test('wrong source, wrong slot, changed role, forged or missing pair fail closed',()=>{
 assert.throws(()=>legacyHashOwnerRows({...first,admission:{...first.admission,sourceVersion:'0'.repeat(64)}}),/Wrong admitted source/);
 assert.throws(()=>legacyHashOwnerRows({...first,readBlob:path=>path===first.base+'/site2.json'?readBlob(first.base+'/site1.json'):readBlob(path)}),/Changed typed historical site/);
 assert.throws(()=>legacyHashOwnerRows({...first,readBlob:path=>path===first.base+'/entry.json'?Buffer.from(JSON.stringify({...JSON.parse(readBlob(path)),role:'foreign'})):readBlob(path)}),/Foreign legacy site role/);
 assert.throws(()=>legacyHashOwnerRows({...first,readBlob:path=>path===pair?Buffer.from('{}'):readBlob(path)}),/Changed official artifact/);
 assert.throws(()=>legacyHashOwnerRows({...first,readBlob:path=>{if(path===pair)throw Error('missing exact pair');return readBlob(path)}}),/missing exact pair/);
});
const refs=exact.map(v=>({owner:v.owner,version:v.version,seed:v.seed,region:v.region,origin:null,turns:null,dimensions:v.dimensions,stage:'admitted',siteState:'recorded site',source:null}));
const snapshot={schema:'mythwrought.local-claim-snapshot.v1',queueRevision:1,claims:[],reservations:[],unknown:refs};
const bank={owner:'r2:bank:temperate:large:01',version:'736f067e5c8d34006a15f38d22e51383156bc5b07ad17d019d609983bf8128bb',seed:27051,site:'civ:surface-v1:27051:4:-3',origin:[3121,9,-1968],turns:0,dimensions:[84,10,70],road:[]};
test('exact legacy hints resolve only the matching source; overlapping true historical owners remain excluded',()=>{
 const idx=createPrestigeOwnerIndex({ownerSnapshot:snapshot,ownerPairs:all,queueRevision:1}).forSeed(27051);
 const far=idx.review(bank);assert.deepEqual([far.conflicts,far.unresolved,far.hints],[[],[],[]]);
 const close=idx.review({...bank,origin:exact[0].origin});assert(close.conflicts.length>1);assert(close.conflicts.some(v=>v.owner===exact[0].owner));
 const wrongVersion={...refs[0],version:'f'.repeat(64)},different=createPrestigeOwnerIndex({ownerSnapshot:{...snapshot,unknown:[...refs,wrongVersion]},ownerPairs:all,queueRevision:1}).forSeed(27051).review(bank);assert(different.hints.includes(refs[0].owner));
 const wrongPair={...refs[0],pairSha256:'f'.repeat(64)},wrongDimensions={...refs[0],dimensions:[1,1,1]};for(const altered of [wrongPair,wrongDimensions])assert(createPrestigeOwnerIndex({ownerSnapshot:{...snapshot,unknown:[...refs,altered]},ownerPairs:all,queueRevision:1}).forSeed(27051).review(bank).hints.includes(refs[0].owner));
 const released={...refs[0],stage:'released'},notResolved=createPrestigeOwnerIndex({ownerSnapshot:{...snapshot,unknown:[...refs,released]},ownerPairs:all,queueRevision:1}).forSeed(27051).review(bank);assert(notResolved.hints.includes(refs[0].owner));
});
test('unrecorded natural access stays a conservative unresolved envelope, not fabricated paving',()=>{
 const old=exact[0],idx=createPrestigeOwnerIndex({ownerSnapshot:{...snapshot,unknown:[refs[0]]},ownerPairs:[old],queueRevision:1}).forSeed(27051);
 const gap=idx.review({...bank,origin:[3512,8,-1901],dimensions:[1,1,1]});
 assert.deepEqual(gap.conflicts,[]);assert.equal(gap.unresolved[0]?.reason,'historical-road-access-envelope');assert.equal(idx.occupied(3512,-1901),false);
});

test('reconstruction nomination survives exact positive metadata only, never forged markers or geometry',()=>{
 const row=exact[0],hint=refs[0],positive={...hint,origin:row.origin,turns:row.turns,pairSha256:row.pairSha256,legacyReviewSha256:row.legacyReviewSha256,legacySiteReceiptSha256:row.legacySiteReceiptSha256};
 assert(matchesLegacyOwnerReference(hint,row));assert(matchesLegacyOwnerReference(positive,row,{positive:true}));
 for(const bad of [{...positive,legacyReviewSha256:'0'.repeat(64)},{...positive,legacySiteReceiptSha256:'0'.repeat(64)},{...positive,origin:[0,0,0]},{...positive,dimensions:[1,1,1]},{...positive,pairSha256:'0'.repeat(64)},{...positive,nativePairSha256:'0'.repeat(64)},{...positive,stage:'released'}])assert(!matchesLegacyOwnerReference(bad,row,{positive:true}));
 assert(!matchesLegacyOwnerReference({...hint,nativePairSha256:'0'.repeat(64)},row));
});
