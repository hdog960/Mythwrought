import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {createHistoricalAdmittedOwnerReader,verifyHistoricalAdmittedReview,compareHistoricalOwner} from '../tools/civilization/historical-admitted-owner-index.mjs';
const commit='1ece60f7332fba78d2c35dafaf112c38886ca786',env={...process.env,GIT_NO_LAZY_FETCH:'1',GIT_OPTIONAL_LOCKS:'0'};
const blob=p=>execFileSync('git',['--no-replace-objects','cat-file','blob',commit+':'+p],{env,maxBuffer:32<<20});
const {admissions}=JSON.parse(gunzipSync(blob('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
const get=id=>admissions.find(a=>a.canonicalId===id);
const reader=createHistoricalAdmittedOwnerReader({commit});
const ref=(id,seed,region,siteState='recorded site')=>({owner:id,version:get(id).sourceVersion,seed,region,origin:null,stage:'admitted',siteState});
const candidate=(seed,origin,dimensions,road)=>({seed,origin,dimensions,turns:0,road});
const civic01='r4:civic-hall:mountain:medium:01',civic04='r4:civic-hall:mountain:medium:04';

test('official #309 library resolves old nominal reference and exposes Dunespire plot and road overlap',()=>{
 const o=reader.classify(ref('r4:library:desert:small:02',1417612859,[-3,2]));
 assert.equal(o.status,'verified-owner');assert.deepEqual(o.geometry.origin,[-1904,9,1899]);
 const c=candidate(1417612859,[-1899,8,1896],[29,36,35],[[-1893,8,1892],[-1893,8,1891],[-1893,9,1890]]);
 assert.deepEqual(compareHistoricalOwner(c,o).conflicts,['plot-plot','road-road']);
 assert.equal(o.authority,false);
});
test('official #332 stable bundle ref exposes Wispcrest real plot and approach overlap',()=>{
 const o=reader.classify(ref('r1:stable:enchanted-forest:medium:005',167826651,[-3,-3]));
 assert.equal(o.status,'verified-owner');assert.deepEqual(o.geometry.origin,[-1958,8,-1941]);
 const c=candidate(167826651,[-1959,8,-1935],[44,36,47],[[-1950,8,-1939],[-1950,8,-1940],[-1950,7,-1941]]);
 assert.deepEqual(compareHistoricalOwner(c,o).conflicts,['plot-plot','road-plot']);assert.equal(o.authority,false);
});
test('official #370 native report selects exact witness pair under canonical source and physical road pins',()=>{
 const o=reader.classify(ref(civic01,167826651,[8,18]));
 assert.equal(o.status,'verified-owner');
 assert.equal(o.bearingPin,'8bdd28c4e88eedbd01749b3e0f39f345aa903a0831a34d848c66a2400e129161');
 assert.equal(o.pairPin,'6d4857794f649fbff1fcd3c61893c323a79832db3ec574488ef6057503a3eacc');
 assert.deepEqual(o.geometry.origin,[6626,18,14106]);assert.deepEqual(o.geometry.road,[[6639,16,14100],[6639,16,14099],[6639,16,14098],[6639,16,14097],[6639,16,14096]]);
 const c=candidate(167826651,[6504,8,14118],[35,31,38],[[6514,7,14115]]);
 assert.deepEqual(compareHistoricalOwner(c,o),{conflicts:[],unresolvedAccess:false,authority:false});
 // In a legacy pair with no unpaved approach record, adjacent ambiguous access
 // is held instead of being treated as a proven independent road.
 const near=candidate(167826651,[6638,17,14101],[2,2,2],[]);
 assert.equal(compareHistoricalOwner(near,o).unresolvedAccess,true);
});
test('official #385 only confirmed failed/released records become historical, never the admitted actual site',()=>{
 const rejected=ref(civic04,167826651,[8,18],'native rejected actual high-relief terrain and bearing');
 const v=reader.classify(rejected);assert.equal(v.status,'historical-only');
 assert.deepEqual(v.approvedSites,['civ:surface-v1:1775983142:0:3','civ:surface-v1:2131249359:2:1']);
 const released={...rejected,version:null,stage:'released after other distinct site admitted',siteState:undefined};
 assert.equal(reader.classify(released).status,'unresolved');
 assert.equal(reader.classify(released,{pairedRejectedRef:rejected}).status,'historical-only');
 assert.equal(reader.classify({...released,region:[8,19]},{pairedRejectedRef:rejected}).status,'unresolved');
 assert.equal(reader.classify({...rejected,siteState:'recorded site'}).status,'unresolved');
 assert.equal(reader.classify(ref(civic04,1775983142,[0,3],'native rejected?')).status,'verified-owner');
 assert.equal(reader.classify({...rejected,version:'0'.repeat(64)}).status,'unresolved');
});
test('scope-witness swapping, changed source and receipt pins, fabricated road, wrong native wrapper fail closed',()=>{
 const base='docs/developer-checkpoints/evidence/2026-12-24/mountain-medium-civic01-catalog-370',admission=get(civic01);
 function mutate(fn,other=admission){
  const readBlob=p=>{const b=blob(p);if(p===base+'/review.json'){const v=JSON.parse(b);fn(v);return Buffer.from(JSON.stringify(v));}return b;};
  return verifyHistoricalAdmittedReview({admission:other,base,readBlob});
 }
 const ok=mutate(()=>{});assert.equal(ok.actual.length,2);
 assert.throws(()=>mutate(v=>{v.witnesses[0].pair=v.witnesses[1].pair;}),/pair|site|stage|scope/i);
 assert.throws(()=>mutate(v=>{v.witnesses[0].scope.origin[0]++;}),/scope/);
 assert.throws(()=>mutate(v=>{v.witnesses[0].native=v.witnesses[1].native;}),/Native report/);
 assert.throws(()=>mutate(v=>{v.witnesses[1]=structuredClone(v.witnesses[0]);}),/Ambiguous/);
 assert.throws(()=>mutate(v=>{v.sites[0].evidence.road.artifactSha256='0'.repeat(64);}),/canonical placement receipt/);
 assert.throws(()=>mutate(()=>{},{...admission,sourceVersion:'0'.repeat(64)}),/source/);
 assert.throws(()=>mutate(v=>{v.ownerReviewed=false;}),/Unreviewed/);
});
