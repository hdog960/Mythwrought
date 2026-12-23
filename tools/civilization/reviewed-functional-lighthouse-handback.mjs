import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
const pin=/^[a-f0-9]{64}$/;
const id='r1:lighthouse:snow:small:001';
const version='07dee143fb77f3a338beee382179d31b9d31916915dcffaf39791e97c2b2b534';
const predecessor='9b5f397fe5accd66fcbb0566da99923a1a21a1b1ae72cb91ebaa9042ea2cd587';
const nativeProposal='784dbbac1f1ce76968489bc5660382449860c6d34e2757eea59c1bd51d46afba';
const proofPin='b4b4e77bed1552aa7e836b79cda99d80f9f867eda8dc1819addf48e09b6b61d2';
const productSeal='3f40534c1f75fbe09192ccfc6e2509dccf38dc94a965dbfc1a01fbfc97bd9911';
export function inspectFunctionalLighthouseHandback({body,input,site,prefab,approvals,current,ops}) {
 const {head,git,checked,same,need,snapshot,hash,sha,changed,area,active,manifest}=ops;
 const {from,to,owner,capture}=body;
 need(body.schema==='prestige-owner-functional-lighthouse-site-review-v1'&&
   body.site===site.sha256&&body.prefab===prefab.sha256,'functional lighthouse review identity');
 same([prefab.subject.canonicalId,prefab.subject.sourceVersion,prefab.subject.role,
   site.scope.classification,site.scope.biome,site.scope.servicePath,site.scope.turns],
   [id,version,'lighthouse-signal','village','snow','ordinary',0],'functional lighthouse role/scope');
 same([head(),current,approvals,site.scope.runtimeDependenciesSha256,from.seal],
   [to.commit,to.seal,to.approvals,productSeal,productSeal],'functional lighthouse build identity');
 same(JSON.parse(git('cat-file','blob',to.commit+':'+active)).active,owner,'functional lighthouse owner mismatch');
 need(owner?.operator&&owner.session,'functional lighthouse owner missing');
 same(git('rev-parse',from.commit+'^').toString().trim(),git('rev-parse',to.commit+'^').toString().trim(),
   'functional lighthouse candidate not a detached sibling');
 const a=snapshot(to), b=snapshot(from);
 const extra=(x,y,label)=>{need(y.length===x.length+1&&hash(y.slice(0,-1))===hash(x),'prior '+label+' changed');return y.at(-1)};
 const row=extra(a.ledger.admissions,b.ledger.admissions,'catalog admissions');
 same({...b.ledger,admissions:a.ledger.admissions,indexSha256:a.ledger.indexSha256},a.ledger,'functional lighthouse ledger metadata');
 same([row.canonicalId,row.sourceVersion,row.settlements,hash(row.placement)],
   [id,version,['village'],prefab.subject.placementContractSha256],'functional lighthouse exact candidate row');
 need(!a.ledger.admissions.some(r=>r.canonicalId===id||r.sourceVersion===version),'lighthouse candidate duplicated');
 const source=extra(a.catalog.sources,b.catalog.sources,'sources'),record=extra(a.catalog.geometry.records,b.catalog.geometry.records,'geometry');
 same([source.canonicalId,source.version,record.canonicalId,record.version,source.sourcePath,source.sourceBlob],
   [id,version,id,version,record.sourcePath,record.sourceBlob],'functional lighthouse candidate source');
 need(typeof source.evidencePath==='string'&&/^[a-f0-9]{40}$/.test(source.evidenceBlob),'functional lighthouse original lineage');
 same({...b.catalog,sources:a.catalog.sources,geometry:{...b.catalog.geometry,records:a.catalog.geometry.records}},a.catalog,
   'functional lighthouse catalog metadata');
 same(b.pins.geometry,{...a.pins.geometry,[version]:'ordinary-desert-production/services'},'functional lighthouse geometry ownership');
 const service=area+'services/'+version+'.json.gz';
 const payload=checked(ops.gunzip(b.get(service)),version,'functional lighthouse candidate payload');
 const blueprint=JSON.parse(payload);
 same([blueprint.id,payload.length,blueprint.architecturalIdentity.alphaFunctionalProposal.predecessorSha256],
   [id,record.bytes,predecessor],'functional lighthouse source payload lineage');
 const assetChanges=[...new Set([...Object.keys(a.assets),...Object.keys(b.assets)])].filter(k=>a.assets[k]!==b.assets[k]).sort();
 const changedAssets=[area+'catalog-pins.mjs',area+'catalog.json.gz',area+'production-approvals.json.gz',service,'sw-m5.js'];
 same(assetChanges,changedAssets.map(p=>'./'+p).sort(),'functional lighthouse candidate changed other runtime assets');
 for(const p of changedAssets){
  checked(b.get(p),b.assets['./'+p],p);
  if(p!==service)checked(a.get(p),a.assets['./'+p],p);
 }
 const worker=b.get('sw-m5.js').toString();
 const cacheEntry='  "./'+service+'",';
 const cacheLine=cacheEntry+(worker.includes(cacheEntry+'\r\n')?'\r\n':'\n');
 need(worker.split(cacheLine).length===2,'functional lighthouse missing or duplicate cache entry');
 same(worker.replace(cacheLine,''),a.get('sw-m5.js').toString(),'functional lighthouse shared worker code changed');
 same(a.version,b.version,'functional lighthouse candidate runtime version changed');
 const allowed=new Set([...changedAssets,area+'decision.json',manifest]);
 need(changed(to.commit,from.commit).every(p=>allowed.has(p)),'functional lighthouse candidate changed shared files');
 const dbytes=b.get(area+'decision.json'),d=JSON.parse(dbytes);
 same([d.newlyAdmitted,d.priorProductionVersions,d.entries.length,d.entries[0].canonicalId,d.entries[0].sourceVersion,d.entries[0].role,
   row.receipts.approval],[1,a.ledger.admissions.length,1,id,version,'lighthouse-signal','sha256:'+sha(dbytes)+'#'+id],
   'functional lighthouse detached rehearsal decision');
 const artifact=(p,label)=>checked(input.readArtifact(p),p,label);
 same([capture.compatibility,capture.nativeProposal],[proofPin,nativeProposal],'functional lighthouse exact capture pins');
 const compatibility=JSON.parse(artifact(proofPin,'functional lighthouse transport compatibility'));
 need(compatibility.grantsAuthority===false&&compatibility.stockStageReadbacksMatchOriginalProofSeal===true&&
   compatibility.facts.length===2&&new Set(compatibility.facts.map(f=>f.seed)).size===2,'two real lighthouse journals required');
 same([compatibility.seal,compatibility.role],[productSeal,row.lighthouseSignalRole],'functional lighthouse typed role transport');
 const proposal=JSON.parse(artifact(nativeProposal,'functional lighthouse source proposal'));
 same([proposal.originalSha,proposal.candidateSha,proposal.siteAuthority],[predecessor,version,false],'lighthouse source proposal mismatch');
 need(proposal.witnesses.length===2&&proposal.witnesses.every(w=>w.samples>0&&w.reverseSamples>0&&w.negativeBlockedStation&&
   w.negativeMissingLens&&w.negativeRestoredLensNeedsActivation),'functional lighthouse native positives and negatives');
 const match=compatibility.facts.find(f=>f.site===site.scope.site);
 need(match&&match.seed===site.scope.seed,'functional lighthouse capture does not name this site');
 same([match.report,match.custody,match.view],[capture.report,capture.launch,capture.view],'functional lighthouse captured pins');
 same([capture.report,capture.report,capture.report],['gameplay','settingsSave','offlineRecovery'].map(k=>site.evidence[k].artifactSha256),
   'functional lighthouse installed receipts');
 same([capture.pair,capture.pair],['bearing','road'].map(k=>site.evidence[k].artifactSha256),'functional lighthouse pair receipts');
 const launcher='tests/civ-prestige-initial-road-browser.mjs';
 same([sha(a.get(launcher)),sha(b.get(launcher))],[capture.runner,capture.runner],'functional lighthouse unchanged captured launcher');
 // Check both authenticated product journals, not only the one currently being reviewed.
 for(const f of compatibility.facts){
   const r=JSON.parse(artifact(f.report,'functional lighthouse installed report'));
   const l=JSON.parse(artifact(f.custody,'functional lighthouse Chromium custody'));
   checked(input.readArtifact(f.view),f.view,'functional lighthouse HUD screenshot');
   same([l.reportSha256,l.launcherSha256,r.scope.site,r.scope.seed,r.manifestPin,r.plot.sourceVersion],
     [f.report,capture.runner,f.site,f.seed,productSeal,version],'functional lighthouse browser binding');
   checkColdCustody(r.browserCustody,l);
   need(r.ok&&!r.catalogApproval&&!r.settlementApproval&&r.errors.length===0&&
     r.settingsSave==='World edits verified and saved'&&r.originClosed==='ECONNREFUSED','lighthouse browser, Save, stopped origin');
   same([r.before,r.saved,r.cold],[r.cold,r.cold,r.cold],'lighthouse before/Save/cold banks differ');
   same([r.functionalSignal.hud,r.functionalSignal.visibleReadback,r.functionalSignal.sessionOnly],
     [f.hud,f.view,true],'functional lighthouse HUD receipt');
   need(r.functionalSignal.hud===r.identity.name+' lighthouse · 000° · 60 blocks'&&
     r.inward.completed.length===r.route.length&&r.outward.completed.length===r.route.length,'lighthouse real signal or walk missing');
   const p=JSON.parse(artifact(r.pairPin,'functional lighthouse paired journals'));
   need(consecutiveVillageRoadStages(p.placement,p.paving,p.scope),'lighthouse consecutive stock stages');
   const paved=openVillagePlacementStage(p.paving,p.scope).stage;
   same([p.scope,paved.plots,[sha(p.placement),sha(p.paving)]],[r.scope,[r.plot],r.expected],
     'functional lighthouse mounted pair differs');
   same(r.cold.banks,Object.fromEntries(Object.entries(paved.staged).map(([k,v])=>[k,hash(v)])),
     'functional lighthouse exact six banks after cold differ');
   if(f===match)same([r.expected,r.planSha256,r.beforeSha256,r.pairPin],
     [[site.scope.placementSha256,site.scope.pavingSha256],site.scope.prestigePlanSha256,site.scope.prestigeBeforeSha256,capture.pair],
     'functional lighthouse current site receipt differs');
 }
 return {body};
}
