import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {saveFingerprint} from '../src/persistence.mjs';
import {rimecroftFeedWorkplace} from '../src/civilization/rimecroft-feed-stock.mjs';
import {checkLivestockFeedLedger,checkLivestockFeedWorkday,checkLivestockFeeding,livestockFeedBarnFor,
  verifyReviewedLivestockFeedBarn} from '../tools/civilization/reviewed-livestock-feed-barn-job.mjs';

// The real committed site-1 bytes from the normal Alpha Rimecroft run (dev 57ebc2fb).
const dir=new URL('../docs/developer-checkpoints/evidence/2026-12-22/rimecroft-normal-alpha-receiving/',import.meta.url);
const real=name=>readFileSync(new URL(name,dir),'utf8');
const scope={site:'civ:surface-v1:1417612859:-6:-1',seed:1417612859,generator:'mythwrought-world-ascension-v120'};
const plot={canonicalId:rimecroftFeedWorkplace.canonicalId,sourceVersion:rimecroftFeedWorkplace.sourceVersion,origin:[-4158,9,-399],turns:0};
const placementSha256='9c2ebf4c6c2040678020042b8030cba32e85aef9109e921fc5280e7190531f39';
const sha=b=>createHash('sha256').update(b).digest('hex');
const ledger=()=>JSON.parse(real('ledger.json'));
// Re-seal a changed save so a refusal comes from the content rule, not from the checksum.
const reseal=(raw,edit)=>{const e=JSON.parse(raw),p=JSON.parse(e.payload);edit(p);const payload=JSON.stringify(p);
  return JSON.stringify({...e,payload,checksum:saveFingerprint(payload)});};

test('real site-1 bytes: worker cycle, restock, buy-sell-buy, one feed debit and the same owned horse across Save and cold',()=>{
  const {parts,feeds}=checkLivestockFeedLedger(ledger(),scope,plot);
  assert.equal(feeds.length,1);
  assert.equal(checkLivestockFeedWorkday(real('workday.json'),scope,plot,placementSha256).movement.completedCycles,1);
  const roster=real('roster.json');
  assert.deepEqual(checkLivestockFeeding({feed:feeds[0],parts,saved:roster,cold:roster}),{animalId:'mob-ng0d2z-10',species:'horse'});
  // Natural ambient roster churn after cold is not a failure; only the fed animal is compared.
  const ambient=reseal(roster,p=>p.engine.entities.push({id:'mob-ambient-1',species:'rabbit',health:3,position:[0,0,0]}));
  assert(checkLivestockFeeding({feed:feeds[0],parts,saved:roster,cold:ambient}));
});

test('ledger refuses a missing or mispriced trade, a second restock, a foreign site, a forged feed or a wrong policy',()=>{
  const bad=(edit,pattern)=>{const l=ledger();edit(l);assert.throws(()=>checkLivestockFeedLedger(l,scope,plot),pattern);};
  const action=(l,i)=>l.receipts.filter(r=>r.request.source==='civ:commerce:action')[i];
  bad(l=>{l.receipts=l.receipts.filter(r=>r!==action(l,1));},/one buy, one sell/);
  bad(l=>{const r=action(l,0);r.outcome=r.outcome.replace('"totalUnits":120','"totalUnits":100');},/approved buy at 120/);
  bad(l=>{const r=action(l,2);r.request.evidence=r.request.evidence.replace('medium-002-feed-v1','medium-002-grain-v1');},/Trade request differs/);
  bad(l=>{const r=action(l,2);r.request.evidence=r.request.evidence.replace('rimecroft-feed-v1','rimecroft-other-v1');},/Trade request differs/);
  bad(l=>{l.receipts.push({...l.receipts.find(r=>r.request.source==='civ:commerce:restock'),revision:99});},/one worker restock/);
  bad(l=>{l.scope=l.scope.replace(':-6:-1',':-6:-2');},/not this site/);
  bad(l=>{const r=l.receipts.find(r=>r.request.source==='livestock:feed-v1');r.revision++;},/stock debit/);
  bad(l=>{const s=JSON.parse(l.state);s.inventory.stock['artifice:material:livestock-feed']=1;l.state=JSON.stringify(s);},/feed count/);
  bad(l=>{const s=JSON.parse(l.state);s.merchantAccount.wallet=880;l.state=JSON.stringify(s);},/buy-sell-buy/);
  bad(l=>{const s=JSON.parse(l.state);s.merchantOffer.terms.stockPolicyRevision='adventure:ad6:other';l.state=JSON.stringify(s);},/No stock feed offer/);
  assert.throws(()=>checkLivestockFeedLedger(ledger(),scope,{...plot,origin:[-4158,9,-398]}),/placement differs/);
});

test('workday refuses no completed cycle, another placement, an off-station worker or a corrupt envelope',()=>{
  const day=real('workday.json'),bad=(raw,pattern,pin=placementSha256)=>assert.throws(()=>checkLivestockFeedWorkday(raw,scope,plot,pin),pattern);
  bad(reseal(day,p=>{p.movement.completedCycles=0;}),/one durable cycle/);
  bad(day,/one durable cycle/,'0'.repeat(64));
  bad(reseal(day,p=>{p.movement.position[2]+=2;}),/authored station/);
  bad(reseal(day,p=>{p.id=p.id.replace('barn-worker','farmhand');}),/one durable cycle/);
  bad(day.replace('"checksum":"','"checksum":"0'),/Corrupt save envelope/);
});

test('feeding refuses a lost receipt, a lost or increased timer, another owner or species, a revision mismatch',()=>{
  const {parts,feeds}=checkLivestockFeedLedger(ledger(),scope,plot),roster=real('roster.json');
  const bad=(saved,cold,pattern,feed=feeds[0])=>assert.throws(()=>checkLivestockFeeding({feed,parts,saved,cold}),pattern);
  bad(roster,reseal(roster,p=>{delete p.livestockFeedReceipt;}),/changed across Save and cold/);
  bad(roster,reseal(roster,p=>{p.livestockCare[0][1]=120001;}),/lost or increased/);
  bad(reseal(roster,p=>{p.tamed=[];}),roster,/player-owned/);
  bad(reseal(roster,p=>{p.engine.entities[0].species='wolf';}),roster,/player-owned/);
  bad(reseal(roster,p=>{p.livestockCare=[];}),roster,/nourishment timer/);
  bad(roster,roster,/this feed receipt/,{...feeds[0],revision:feeds[0].revision+1});
});

test('typed routing: Rimecroft only; Whitehook stays on the grain proof; one site, one seed or a non-Snow-Village site refuse',async()=>{
  assert(livestockFeedBarnFor({canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion}));
  assert.equal(livestockFeedBarnFor({canonicalId:plot.canonicalId,sourceVersion:'0'.repeat(64)}),undefined);
  assert.equal(livestockFeedBarnFor({canonicalId:'r1:farm-barn:snow:small:003',sourceVersion:'0'.repeat(64)}),undefined);
  for(const file of ['../tools/civilization/prepublish-prestige.mjs','../tools/civilization/write-original-service-production.mjs']){
    const text=readFileSync(new URL(file,import.meta.url),'utf8');
    assert(/livestockFeedBarnFor\(entry\)/.test(text)&&/verifyReviewedSnowBarn/.test(text),file);
  }
  const receiver=readFileSync(new URL('../tools/civilization/reviewed-livestock-feed-barn-job.mjs',import.meta.url),'utf8');
  assert(!/writeFile|write-original-service-production|production-approvals/.test(receiver),'receiver must never write');
  // Control fixture only: a minimal native workday row so the site rules can be reached.
  const native={results:[{canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,state:'native-compatible',turns:0,
    workday:{derivedFromOriginalRooms:true,route:rimecroftFeedWorkplace.routeOffset,verifiedMovementTicks:[9,9]}}]};
  const store=new Map(),put=v=>{const b=Buffer.from(JSON.stringify(v));store.set(sha(b),b);return sha(b);};
  const records=[1417612859,1775983142].map(seed=>put({schema:'mythwrought.livestock-feed-barn-site.v1',scope:{site:'record-'+seed}}));
  const prefab={subject:{role:'barn-worker'},evidence:{authoredRole:{artifactSha256:put({archivedPhysicalSha256:put(native),reservedWitness:{livestockFeedSites:records}})}}};
  const noRecords={subject:{role:'barn-worker'},evidence:{authoredRole:{artifactSha256:put({archivedPhysicalSha256:put(native)})}}};
  const entry={canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,role:'barn-worker',biome:'snow',classes:['village']};
  const site=(seed,rx,rz)=>({scope:{site:['civ:surface-v1',seed,rx,rz].join(':'),seed,generator:scope.generator,placementAuthority:'prestige',
    servicePath:'ordinary',classification:'village',biome:'snow',turns:0,origin:plot.origin},evidence:{}});
  const run=sites=>verifyReviewedLivestockFeedBarn({entry,prefab,sites,readArtifact:p=>store.get(p)});
  await assert.rejects(run([site(1417612859,-6,-1)]),/Two independent seeds/);
  await assert.rejects(run([site(1417612859,-6,-1),site(1417612859,-3,3)]),/Two independent seeds/);
  await assert.rejects(run([site(1775983142,-3,4),site(1417612859,-6,-1)]),/ordinary Snow Village/);
  await assert.rejects(run([site(1775983142,0,0),site(1417612859,-6,-1)]),/ordinary Snow Village/);
  // Root's two named sites are both primary Snow Villages: the next refusal is the missing job record itself.
  await assert.rejects(run([site(1775983142,-3,3),site(1417612859,-6,-1)]),/No single job record/);
  await assert.rejects(verifyReviewedLivestockFeedBarn({entry,prefab:noRecords,sites:[site(1775983142,-3,3),site(1417612859,-6,-1)],
    readArtifact:p=>store.get(p)}),/Two livestock-feed site records/);
  await assert.rejects(verifyReviewedLivestockFeedBarn({entry:{...entry,classes:['town']},prefab,sites:[],readArtifact:()=>null}));
});

test('site-record packer refuses a run report without its own Save and cold fields, and unequal cold bytes',async()=>{
  const {packLivestockFeedBarnSite}=await import('../tools/civilization/pack-livestock-feed-barn-site.mjs');
  const {mkdtemp,writeFile}=await import('node:fs/promises'),{tmpdir}=await import('node:os'),{join}=await import('node:path');
  const t=await mkdtemp(join(tmpdir(),'feed-pack-')),f=name=>fileURLToPath(new URL(name,dir));
  const pair=join(t,'pair.json');await writeFile(pair,JSON.stringify({scope,placement:'unused'}));
  const files={pair,report:f('report.json'),savedLedger:f('ledger.json'),coldLedger:f('ledger.json'),savedWorkday:f('workday.json'),
    coldWorkday:f('workday.json'),savedRoster:f('roster.json'),coldRoster:f('roster.json')};
  // The committed normal Alpha site-1 report records no settingsSave or originClosed field of its own.
  await assert.rejects(packLivestockFeedBarnSite({files,out:join(t,'out')}),/Run report has no (plot|settingsSave)/);
  const report=join(t,'report.json');
  await writeFile(report,JSON.stringify({scope,plot,manifest:'a'.repeat(64),settingsSave:'World edits verified and saved',originClosed:'ECONNREFUSED',errors:[]}));
  const other=join(t,'other-ledger.json');await writeFile(other,real('ledger.json')+' ');
  await assert.rejects(packLivestockFeedBarnSite({files:{...files,report,coldLedger:other},out:join(t,'out')}),/Cold ledger bytes differ/);
});
