// No live actions. An in-memory review-shape fixture exercises the success
// path without issuing an approval, invoking a writer or persisting a token.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {inspectSunglassSeedSorting,checkSettingsContext} from '../tools/civilization/reviewed-sunglass-seed-sorting.mjs';
import {verifyReviewedSeedSorting} from '../tools/civilization/reviewed-seed-sorting-two-site.mjs';
import {verifyBoundAudit} from '../tools/civilization/sunglass-closed-audit.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const base=resolve(process.env.MW_Q1463_ARCHIVE_ROOT??'q1463','../q1463c/writer/sunglass-draft');
const read=f=>readFileSync(resolve(base,f)),json=f=>JSON.parse(read(f));
test('Sunglass original + independent, isolated closures',{skip:!process.env.MW_Q1463_ARCHIVE_ROOT},async t=>{
 const {entry,definitions,reviewedSeedSortingArtifacts:a}=json('owner-writer-receipts.draft.json'),map=json('artifact-pin-map.json');
 const [prefab,...sites]=definitions.map(x=>JSON.parse(x.bytes));
 const file=pin=>read(map[pin]),doc=pin=>JSON.parse(file(pin));
 const load=rel=>file(doc(a.original).pinmap[rel]);
 const data={entry,prefab,sites,artifacts:a},ports={...data,readArtifact:file};
 const proof=await inspectSunglassSeedSorting(ports);
 assert.equal(proof.pins.length,130);
 const images=[...proof.visual,...proof.functional];
 assert.equal(images.length,24);
 assert.deepEqual(images.map(v=>({...v,accepted:null})),[...doc(a.direct).visual,...doc(a.direct).functional]);
 await t.test('original drafts cannot sign or approve',()=>assert.rejects(verifyReviewedSeedSorting(ports),/requires independent Root/));
 for(const [i,leg] of ['A2','B'].entries()){
   const c=a.sites[i].corrective;
   for(const file of ['report.json','saved.png','ledger.json','cold-recovery.json','workday.json']){
     const path='sunglass-'+leg+'-service/'+file;
     const pin=doc(a.original).pinmap[path];
     await t.test('reject omitted '+path,()=>assert.rejects(inspectSunglassSeedSorting({...ports,readArtifact:p=>p===pin?null:ports.readArtifact(p)}),/Omitted/));
   }
   const save=doc(c.saveReport),cold=doc(c.coldReport);
   for(const [name,mutate] of Object.entries({
     'opaque menu substituted':r=>r.screenshots['confirmation.png']=r['confirmation.png'].sha256=sha(load('sunglass-'+leg+'-service/saved.png')),
     'reuse settings as confirmation':r=>r.screenshots['confirmation.png']=r['confirmation.png'].sha256=r.screenshots['settings.png'],
     'hidden status':r=>r['confirmation.png'].post.status.shown=false,
     'wrong seed':r=>r['confirmation.png'].pre.seed.text='WORLD 0',
     'untrusted save':r=>r.saveClicks[0].trusted=false,
     'second save':r=>r.saveClicks.push(r.saveClicks[0]),
     'hidden menu capture':r=>r['confirmation.png'].post.menu=true,
     'same frame':r=>r['confirmation.png'].post.frame=r['confirmation.png'].pre.frame,
     'stale status':r=>r.preSave.status.text=r.postSave.status.text,
     'wrong cold world':(_,s)=>s.scope.seed++,
     'online cold':(_,s)=>s['reopen.png'].post.online=true,
     'cold save':(_,s)=>s.saveInvoked=true
   })){
     await t.test(leg+' rejects '+name,()=>{const r=structuredClone(save),s=structuredClone(cold);mutate(r,s);assert.throws(()=>checkSettingsContext(r,s));});
   }
   for(const [name,change] of Object.entries({
     'lost history entry':d=>d.closed.history.rows.pop(),
     'omitted session':d=>d.closed.sessions.pop(),
     'wrong closed workday':d=>d.closed.role.sha256='0'.repeat(64),
     'missing retained session':d=>delete d.closed.saveSessions,
     'absent callback':(_,r)=>delete r.closedMs,
     'no origin refusal':(_,r)=>delete r.afterClosure,
     'changed ledger':(_,r)=>r.ledgerSha256='0'.repeat(64),
     'role replay':(_,r)=>r.workdayReplayed=true,
     'no previous closure':(_,r,p)=>p.closed.history.rows.pop()
   })){
     await t.test(leg+' rejects '+name,()=>{
       const d=doc(c.coldAudit),r=doc(c.coldReport),p=doc(c.saveAudit);change(d,r,p);
       assert.throws(()=>verifyBoundAudit(d,r,p,load));
     });
   }
   for(const name of ['contextIndex','coldAudit','coldReport','confirmation']){
     const pin=c[name];
     await t.test(leg+' requires '+name,()=>assert.rejects(inspectSunglassSeedSorting({...ports,readArtifact:p=>p===pin?null:file(p)}),/Omitted/));
   }
 }
 for(const [name,mutate]of Object.entries({
   'wrong source blob':x=>x.entry.source.blob='0'.repeat(40),
   'changed dependency closure':x=>x.entry.prefabDependenciesSha256='0'.repeat(64),
   'foreign original':x=>x.artifacts.original='0'.repeat(64),
   'swapped branches':x=>x.artifacts.sites.reverse(),
   'reused context':x=>x.artifacts.sites[1].corrective=x.artifacts.sites[0].corrective,
   'original as final cold':x=>x.sites[0].evidence.offlineRecovery.artifactSha256=x.artifacts.sites[0].report
 })){
   await t.test('reject '+name,()=>{const copy=structuredClone(data);mutate(copy);return assert.rejects(verifyReviewedSeedSorting({...copy,readArtifact:file}));});
 }
 const simulate=async mutate=>{
   const copy=structuredClone(data),memory=new Map(),x=copy.artifacts;
   const fixture=pin=>({...doc(pin),draft:false,approved:true,reviewer:'TEST ONLY',reviewedUtc:'2000-01-01T00:00:00Z'});
   const store=d=>{const b=Buffer.from(JSON.stringify(d));memory.set(sha(b),b);return sha(b);};
   x.independent=store(fixture(a.independent));
   const d={...fixture(a.direct),independentReviewSha256:x.independent,visual:structuredClone(proof.visual),functional:structuredClone(proof.functional)};
   mutate?.(d);x.direct=store(d);copy.prefab.evidence.visual.artifactSha256=x.direct;
   return verifyReviewedSeedSorting({...copy,readArtifact:p=>memory.get(p)??file(p)});
 };
 await t.test('shape only, all exact evidence consumed in memory',async()=>assert.equal((await simulate()).length,132));
 await t.test('reject copied approval image',()=>assert.rejects(simulate(d=>d.functional[1]=d.functional[0])));
 await t.test('reject omitted settled view',()=>assert.rejects(simulate(d=>d.visual.pop())));
 await t.test('reject old independent pin',()=>assert.rejects(simulate(d=>d.independentReviewSha256=a.independent)));
});
