import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {passiveEvidenceProfile,compilePassiveAccess,preflightPassiveStops} from '../tools/civilization/passive-evidence-profile.mjs';
import {verifyReviewedArchiveSite} from '../tools/civilization/reviewed-archive-passive-site.mjs';
import {recordReviewedArchiveLifecycle,lifecycleBuild,lifecycleHarness} from '../tools/civilization/record-reviewed-archive-lifecycle.mjs';

const root=new URL('../',import.meta.url),dir=new URL('assets/civilization/reviewed-wispglass-upper/',root);
const file=name=>fileURLToPath(new URL(name,dir)),read=name=>readFileSync(file(name));
const sha=b=>createHash('sha256').update(b).digest('hex');
const version='011f4ebe38b55c1ee786fa8f8d8120b1820657d3c2fd9e44fde5c5324afe9085';
const sourceBytes=read('source.json'),source=JSON.parse(sourceBytes);
const sites=[{pair:'pair.json'},{pair:'alternate-pair.json',measurement:'alternate-measurement.json'}];

// Ground stops on authored floor: every inside portal, one cell beside each of the seven inert features, end in the study.
function stopsFor(blueprint){
 const walk=new Set(blueprint.walkable.map(p=>p.join())),c=([x,y,z])=>[x+.5,y,z+.5],stops=[];
 const beside=([x,y,z])=>[[x,y,z-1],[x-1,y,z],[x+1,y,z],[x,y,z+1]].find(p=>walk.has(p.join()));
 const portal=at=>stops.push(c(at)),feature=at=>stops.push(c(beside(at)));
 const f=Object.fromEntries(blueprint.placements.filter(p=>p.role==='furnishing').map(p=>[p.purpose,p.at]));
 feature(f['inactive-glowing-seed-rack']);feature(f['enchanted-fern-stone-base']);portal([20,1,11]);feature(f['moon-orchid-chart']);
 portal([13,1,20]);feature(f['empty-mushroom-tray']);portal([27,1,22]);feature(f['root-glass-sample']);portal([20,1,26]);
 feature(f['glasshouse-plant-ledger']);portal([31,1,37]);feature(f['elder-fern-record']);stops.push(c([35,1,36]));
 return stops;
}

test('Wispglass gets the exact flat inactive direct profile; any other bytes or producer get none',()=>{
 assert.equal(sha(sourceBytes),version);
 const profile=passiveEvidenceProfile(source,'frozen-builder');
 assert(profile.wispglass&&!profile.paired&&!profile.recessed&&!profile.lighthouse);
 assert.equal(profile.roomId,'southeast-side-study');
 const access=compilePassiveAccess(source,profile);
 assert.equal(access.browserPortals.length,6);assert.equal(access.indoorBrowserPortals.length,5);
 assert.deepEqual(access.declaredAdjacent,source.placements.filter(p=>p.role==='furnishing').map(p=>p.at));
 assert.equal(access.declaredAdjacent.length,7);assert(access.declaredAdjacent.some(at=>at.join()==='25,1,7'),'original fern base');
 const changed=structuredClone(source);changed.placements[0].purpose='invented';
 assert.throws(()=>passiveEvidenceProfile(changed,'frozen-builder'),/No existing passive receipt profile/);
 assert.throws(()=>passiveEvidenceProfile(source,'other-producer'),/target room/);
});

test('route must visit every inside opening, approach all seven inert features and end in the side study',()=>{
 const profile=passiveEvidenceProfile(source,'frozen-builder'),stops=stopsFor(source);
 const ok=preflightPassiveStops(source,profile,stops);
 assert.equal(ok.receiptRoom,'southeast-side-study');assert.equal(ok.browserInteriorPortals.length,5);
 assert.throws(()=>preflightPassiveStops(source,profile,stops.filter(p=>p.join()!=='20.5,1,26.5')),/authored portal 20,1,26/);
 assert.throws(()=>preflightPassiveStops(source,profile,stops.filter((p,i)=>i!==1)),/authored display 25,1,7/);
 assert.throws(()=>preflightPassiveStops(source,profile,[...stops.slice(0,-1),[20.5,1,26.5]]),/receipt room/);
 assert.throws(()=>preflightPassiveStops(source,profile,[...stops.slice(0,-1),[60.5,1,60.5],stops.at(-1)]),/walkable/);
 assert.throws(()=>preflightPassiveStops(source,profile,Array(33).fill(stops.at(-1))));
 const working=structuredClone(source);working.placements.find(p=>p.role==='furnishing').workingMechanics=true;
 assert.throws(()=>preflightPassiveStops(working,profile,stops),/Functional source/);
});

test('both exact archived pairs pass with a current stock owner lifecycle; corrupt pair, source, measurement, revision or record refuse',async()=>{
 const harnessBytes=readFileSync(new URL(lifecycleHarness,root)),build=lifecycleBuild();
 const records=[];
 for(const site of sites){
  const record=await recordReviewedArchiveLifecycle({pairFile:file(site.pair),sourceFile:file('source.json'),measurementFile:site.measurement&&file(site.measurement)});
  assert.equal(record.output.mutationRevoked,true);records.push(Buffer.from(JSON.stringify(record)));
 }
 const args=i=>({pairBytes:read(sites[i].pair),sourceBytes,measurementBytes:sites[i].measurement&&read(sites[i].measurement),
  lifecycleBytes:records[i],harnessBytes,build});
 const [a,b]=[await verifyReviewedArchiveSite(args(0)),await verifyReviewedArchiveSite(args(1))];
 assert.notEqual(a.scope.seed,b.scope.seed);assert.notEqual(a.planSha256,b.planSha256);
 assert.equal(a.pendingIntrinsic,null);assert.equal(b.pendingIntrinsic.sha256,'1492f957931910353b1a139e8739aa23a04f89035cbf7985fd6ccff688e81e40');
 const refuse=async(i,change,pattern)=>{const x=args(i);change(x);await assert.rejects(verifyReviewedArchiveSite(x),pattern);};
 const json=(bytes,edit)=>{const v=JSON.parse(bytes);edit(v);return Buffer.from(JSON.stringify(v));};
 await refuse(0,x=>{x.pairBytes=Buffer.concat([x.pairBytes,Buffer.from(' ')]);},/Not an exact reviewed/);
 await refuse(0,x=>{x.sourceBytes=json(x.sourceBytes,s=>{s.title='Wispglass';});},/Not an exact reviewed/);
 await refuse(0,x=>{x.pairBytes=json(x.pairBytes,p=>{p.placement=p.placement.replace('"revision":1','"revision":2');});},/Not an exact reviewed/);
 await refuse(1,x=>{x.measurementBytes=undefined;},/Not an exact reviewed/);
 await refuse(0,x=>{x.measurementBytes=read(sites[1].measurement);},/Not an exact reviewed/);
 await refuse(0,x=>{x.lifecycleBytes=records[1];},/Lifecycle record/);
 await refuse(0,x=>{x.lifecycleBytes=json(records[0],r=>{r.output.mutationRevoked=false;});},/Lifecycle record/);
 await refuse(0,x=>{x.lifecycleBytes=json(records[0],r=>{r.output.sections=['sky:0,0,0'];});},/Lifecycle record/);
 await refuse(0,x=>{x.build={...build,commit:'0'.repeat(40)};},/Lifecycle record/);
 await refuse(0,x=>{x.harnessBytes=Buffer.concat([harnessBytes,Buffer.from('\n')]);},/Lifecycle record/);
 await refuse(0,x=>{x.lifecycleBytes=json(records[0],r=>{r.lockManager='none';});});
});

test('intake never writes the catalog: the stock qualified writer stays the only writer',()=>{
 for(const name of ['tools/civilization/reviewed-archive-passive-site.mjs','tools/civilization/record-reviewed-archive-lifecycle.mjs']){
  const text=readFileSync(new URL(name,root),'utf8');
  assert(!/write-original-service-production|writeQualified|production-approvals|catalog\.json/.test(text),name);
 }
 const now=readFileSync(new URL('tools/civilization/prepare-passive-prestige-review.mjs',root),'utf8');
 const base=execFileSync('git',['show','57ebc2fb41cd3f0f6245865a1d8aad7da19e6446:tools/civilization/prepare-passive-prestige-review.mjs'],{cwd:fileURLToPath(root)}).toString();
 const calls=t=>(t.match(/writeOriginalServiceProduction\(/g)??[]).length;
 assert.equal(calls(now),calls(base));
});
