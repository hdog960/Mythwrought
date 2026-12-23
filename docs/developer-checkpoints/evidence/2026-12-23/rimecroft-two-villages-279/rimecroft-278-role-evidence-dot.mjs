import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync as mkdir} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {packLivestockFeedBarnSite} from './tools/civilization/pack-livestock-feed-barn-site.mjs';
const t='C:/Users/Hunter/AppData/Local/Temp', sha=x=>createHash('sha256').update(x).digest('hex'), j=p=>JSON.parse(read(p));
const specs=[
 ['Rimecroft-141m6m1-1562200-FreshNative-DOT','Rimecroft-276-Normal-Receiving5-DOT','Rimecroft-276-Site1-ColdExport-DOT','Rimecroft-276-First-Visual-DOT','docs/developer-checkpoints/evidence/2026-12-22/rimecroft-normal-alpha-receiving/runner.mjs'],
 ['Rimecroft-276-Pinewick-Second-Native-DOT','Rimecroft-276-Pinewick-Second-Worker-DOT','Rimecroft-276-Site2-ColdExport-DOT','Rimecroft-276-Second-Visual-DOT','rimecroft-276-second-workday-dot.mjs']
];
for(const [idx,[pn,wn,cn,vn,runner]] of specs.entries()){
 const pair=join(t,pn,'pair.json'), warm=join(t,wn,'report.json'), cold=join(t,cn,'report.json'), visual=join(t,vn,'report.json');
 if(process.argv[2]&&Number(process.argv[2])!==idx+1)continue;
 const w=j(warm),c=j(cold),v=j(visual),p=j(pair), runnerText=read(runner,'utf8');
 assert.equal(w.pair,sha(read(pair))); assert.equal(c.pair,w.pair); assert.equal(v.pairPin,w.pair);
 assert.deepEqual(w.scope,p.scope);assert.deepEqual(c.scope,p.scope);assert.deepEqual(v.scope,p.scope);
 assert.equal(w.manifest,c.manifest);assert.equal(v.manifestPin,c.manifest);
 assert.deepEqual((w.savedHeld??w.saved).receipts,c.receipts);
 assert.deepEqual(v.plot,c.plot);assert.equal(c.readOnly,true);assert(c.ok&&v.ok);
 assert.equal(c.originClosed,'ECONNREFUSED'); assert.equal(v.originClosed,c.originClosed);
 assert.equal(v.settingsSave,'World edits verified and saved');
 assert(runnerText.includes('World edits verified and saved')&&runnerText.includes('ECONNREFUSED'),'actual original runner save and recovery checks');
 assert.deepEqual(w.errors,[]);assert.deepEqual(c.errors,[]);assert.deepEqual(v.errors,[]);
 if(idx===0)assert(w.fullRoleQualified&&w.normalAlphaWithoutExtraFlag);
 else {assert(w.workProof.ok&&w.workProof.last.worker.completedCycles===1);assert(w.error.includes('roster'));assert.deepEqual(w.cold.receipts,w.saved.receipts);}
 const out=join(t,'Rimecroft-278-RoleEvidence-DOT','site'+(idx+1));mkdir(out,{recursive:true});
 const record={schema:'mythwrought.composite-actual-barn-run.v1',scope:c.scope,plot:c.plot,manifest:c.manifest,settingsSave:v.settingsSave,originClosed:c.originClosed,errors:[],sources:{warm:sha(read(warm)),cold:sha(read(cold)),visual:sha(read(visual)),originalRunner:sha(read(runner)),note:'Original paid work and normal Settings Save; independently stopped-origin reopened exact ledger/workday; visual proof is separate installed same pair and build.'}};
 const report=join(out,'composite.json');write(report,JSON.stringify(record));
 const warmWD=join(t,wn,'workday.json'), coldWD=join(t,cn,'workday.json'), savedWorkday=join(out,'saved-workday.json');
 const raw=read(warmWD);const decoded=JSON.parse(raw);write(savedWorkday,Array.isArray(decoded)?decoded[0][1]:raw);
 assert.equal(sha(read(savedWorkday)),c['workday.json']);assert.equal(sha(read(coldWD)),c['workday.json']);
 const files={pair,report,warmOriginalReport:warm,coldOriginalReport:cold,visualOriginalReport:visual,originalRunner:runner,rawWarmWorkday:warmWD,savedLedger:join(t,wn,'ledger.json'),coldLedger:join(t,cn,'ledger.json'),savedWorkday,coldWorkday:coldWD,...(idx===0?{savedRoster:join(t,wn,'roster.json'),coldRoster:join(t,cn,'roster.json')}:{})};
 const result=await packLivestockFeedBarnSite({files,out});write(join(out,'record.json'),JSON.stringify(result,null,2));console.log(idx+1,result.recordSha256,result.fed);
}
