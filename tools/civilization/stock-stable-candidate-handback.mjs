import {gunzipSync} from 'node:zlib';
// These are the ordinary stock writer's currently separately typed, mandatory animal guards.
// A new typed source only needs registering here after its writer guard exists: never add a site or build exception.
const typedStableIds=new Set(['r1:stable:enchanted-forest:medium:002','r1:stable:snow:small:002','r1:stable:enchanted-forest:medium:005','r1:stable:desert:small:004','r1:stable:enchanted-forest:small:001','r1:stable:snow:medium:002']);
const digest=/^[0-9a-f]{64}$/;
const civic='src/civilization/original-civic-hall.mjs';
const norm=b=>b.toString().replace(/\r\n/g,'\n');
export function inspectStockStableCandidateSnapshot({body,input,site,prefab,approvals,current,ops}){
 const {head,git,checked,same,need,hash,sha,area,active,manifest,snapshot}=ops;
 const {owner,from,to,capture}=body,{canonicalId:id,sourceVersion:version,role}=prefab.subject;
 const raw=pin=>checked(input.readArtifact(pin),pin,'captured raw artifact'),get=(commit,p)=>git('cat-file','blob',commit+':'+p),seal=commit=>sha(get(commit,manifest));
 const data=['catalog-pins.mjs','catalog.json.gz','production-approvals.json.gz'].map(x=>area+x);
 const parsePins=b=>JSON.parse(/^export const pins = (\{[^]*\});\n?$/.exec(b.toString())[1]);
 const official=commit=>snapshot({commit,seal:seal(commit),approvals:parsePins(get(commit,data[0])).expectedApprovalSha256});
 same([body.schema,body.site,body.prefab,to.commit,to.seal,to.approvals,head()],['prestige-owner-stock-stable-candidate-v1',site.sha256,prefab.sha256,to.commit,current,approvals,to.commit],'owner handback identity');
 need(typedStableIds.has(id)&&role==='owned animal shelter','no separately typed stock stable owner guard');
 same([site.scope.classification,site.scope.biome,site.scope.servicePath,site.scope.runtimeDependenciesSha256],['village',id.split(':')[2],'ordinary',from.seal],'stable source/site scope');
 same(owner,JSON.parse(get(to.commit,active)).active,'current owner mismatch');
 need(owner?.operator&&owner.session,'owner identity required');
 need(/^[a-f0-9]{40}$/.test(from.base)&&/^[a-f0-9]{40}$/.test(to.commit)&&digest.test(from.seal),'source/build pins');
 git('merge-base','--is-ancestor',from.base,to.commit);
 const base=official(from.base),baseManifest=JSON.parse(get(from.base,manifest)),candidate=JSON.parse(raw(from.seal));
 same(Object.keys(candidate).sort(),['assets','version'],'candidate manifest shape');
 const readCandidate=p=>raw(candidate.assets['./'+p]);
 const delta=(a,b)=>[...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>a[k]!==b[k]).sort();
 function append(a,b,entry,candidateOnly){
  const {canonicalId:nextId,sourceVersion:nextVersion}=entry;
  need(digest.test(nextVersion)&&!a.ledger.admissions.some(r=>r.canonicalId===nextId||r.sourceVersion===nextVersion),'duplicate append');
  const extra=(x,y,label)=>{need(y.length===x.length+1,'not single '+label+' append');same(y.slice(0,-1),x,'changed earlier '+label);const r=y.at(-1);same([r.canonicalId,r.version??r.sourceVersion],[nextId,nextVersion],label+' identity');return r};
  const row=extra(a.ledger.admissions,b.ledger.admissions,'approval'),source=extra(a.catalog.sources,b.catalog.sources,'source'),record=extra(a.catalog.geometry.records,b.catalog.geometry.records,'geometry');
  same({...b.ledger,admissions:a.ledger.admissions,indexSha256:a.ledger.indexSha256},a.ledger,'ledger metadata changed');
  same({...b.catalog,sources:a.catalog.sources,geometry:{...b.catalog.geometry,records:a.catalog.geometry.records}},a.catalog,'catalog metadata changed');
  same(b.pins.geometry,{...a.pins.geometry,[nextVersion]:'ordinary-desert-production/services'},'geometry ownership');
  same([source.sourcePath,source.sourceBlob,record.sourcePath,record.sourceBlob],[entry.source.path,entry.source.blob,entry.source.path,entry.source.blob],'source lineage');
  const service=area+'services/'+nextVersion+'.json.gz',payload=checked(gunzipSync(b.get(service)),nextVersion,'exact payload');
  same([JSON.parse(payload).id,payload.length],[nextId,record.bytes],'source identity');
  same([row.settlements,hash(row.placement)],[entry.classes,entry.placementContractSha256],'placement binding');
  return {row,service};
 }
 function shell(a,b,am,bm,service,priorCandidateVersion){
  const old=/GAME_RELEASE='([^']+)'/.exec(norm(a.get('src/app-update.mjs')))?.[1],next=/GAME_RELEASE='([^']+)'/.exec(norm(b.get('src/app-update.mjs')))?.[1];
  need([old,next].every(v=>/^[0-9]{8}-[a-z0-9-]+$/.test(v))&&[am.version,bm.version].every(v=>/^[0-9]{8}-v[0-9]+$/.test(v)),'shell versions');
  for(const file of ['index.html','src/app-update.mjs','sw-m5.js','sw-nonblock-stage.js']){
   let actual=norm(b.get(file)),expected=norm(a.get(file)).replaceAll(old,next).replaceAll(am.version,bm.version);
   if(file==='sw-m5.js'&&service){const line='  "./'+service+'",\n';need(actual.split(line).length===2,'unique service cache row');actual=actual.replace(line,'');}
   if(file==='sw-nonblock-stage.js'&&actual!==expected)expected=expected.replace(/const STAGE_PREVIOUS_VERSION='[^']+';/,"const STAGE_PREVIOUS_VERSION='"+(priorCandidateVersion??am.version)+"';");
   same(actual,expected,'changed shell code '+file);
  }
 }
 function validateAssets(a,b,am,bm,service,extra=[],priorCandidateVersion){
  const expected=['./','./index.html','./src/app-update.mjs','./sw-m5.js','./sw-nonblock-stage.js',...[...data,service,...extra].map(p=>'./'+p)].sort();
  same(delta(a.assets,b.assets),expected,'shared runtime delta');
  for(const k of expected){const p=k==='./'?'index.html':k.slice(2);checked(b.get(p),b.assets[k],p+' new bytes');if(p!==service)checked(a.get(p),a.assets[k],p+' old bytes');}
  shell(a,b,am,bm,service,priorCandidateVersion);
 }
 const cp=parsePins(readCandidate(data[0])),unpack=(p,n)=>{const bytes=gunzipSync(readCandidate(p));same(bytes.length,cp['expected'+n+'Bytes'],'candidate '+n+' bytes');return JSON.parse(checked(bytes,cp['expected'+n+'Sha256'],'candidate '+n+' pin'))};
 const b={get:readCandidate,assets:candidate.assets,pins:cp,catalog:unpack(data[1],'Index'),ledger:unpack(data[2],'Approval')};
 same([b.ledger.indexSha256,b.ledger.builderHead],[cp.expectedIndexSha256,cp.expectedBuilderHead],'candidate catalog identity');
 const cd=JSON.parse(raw(capture.decision));need(cd.status==='pending-canonical-review'&&cd.candidateVersions===1&&cd.priorProductionVersions===base.ledger.admissions.length&&cd.entries.length===1&&!Object.hasOwn(cd,'newlyAdmitted'),'not candidate-only decision');
 const ce=cd.entries[0];same([ce.canonicalId,ce.sourceVersion,ce.role,ce.classes],[id,version,role,['village']],'candidate decision subject');
 const candidateEntry={...ce,placementContractSha256:prefab.subject.placementContractSha256};
 const bound=append(base,b,candidateEntry,true);same(bound.row.receipts.approval,'sha256:'+capture.decision+'#'+id,'candidate-only receipt');

 const policyPath='src/civilization/original-stable-shelters.mjs',readerPath='src/civilization/ordinary-desert-village.mjs',candidateExtra=[];
 if(base.assets['./'+policyPath]!==b.assets['./'+policyPath]){
   const policyRaw=raw(capture.stablePolicy),policy=JSON.parse(policyRaw);same([policy.canonicalId,policy.sourceVersion],[id,version],'source-bound candidate policy');
   const old=base.get(policyPath).toString(),end=old.lastIndexOf('];');need(end>0&&!old.includes(id),'prior policy or source exists');const line='  '+JSON.stringify(policy)+','+String.fromCharCode(10),anchor='export const originalRegionalStableShelters = ['+String.fromCharCode(10);
   need(old.split(anchor).length===2,'ambiguous stable policy registry');
   const actual=b.get(policyPath).toString(),append=old.slice(0,end)+line+old.slice(end),prepend=old.replace(anchor,anchor+line);
   need(actual===append||actual===prepend,'candidate exact one policy row');candidateExtra.push(policyPath);
 }
 if(base.assets['./'+readerPath]!==b.assets['./'+readerPath]){
   need(site.scope.biome==='desert','candidate unrelated reader change');const old=base.get(readerPath).toString();const anchor='export async function openDesertSettlementWorkplaces';const oldCall='readAnimalShelter: desertTown ? openReviewedOchreshadeShelter(world, receipts, plots, isCurrent) : null,\r\n';
   const helper="/** Ordinary Desert Village stock shelter policies use the same exact live pen reader as other Village biomes. The independently reviewed Town shelter remains separate. */\nexport function openOrdinaryDesertAnimalShelter({world,receipts,plots,isCurrent,classification}){\n  if(classification==='village')return openRegionalAnimalShelter(world,plots,isCurrent);\n  if(classification==='town')return openReviewedOchreshadeShelter(world,receipts,plots,isCurrent);\n  return null;\n}\n";
   need(old.split(anchor).length===2&&old.split(oldCall).length===2,'exact original Desert callback');same(b.get(readerPath).toString(),old.replace(anchor,helper+anchor).replace(oldCall,'readAnimalShelter: openOrdinaryDesertAnimalShelter({world,receipts,plots,isCurrent,classification}),\n'),'changed candidate reader code');candidateExtra.push(readerPath);
 }

 const fixturePath=area+'service-receiving.mjs';
 if(base.assets['./'+fixturePath]!==b.assets['./'+fixturePath]){
   const pinned=raw(capture.stableFixture),fixture=JSON.parse(pinned);
   same(fixture.sourceVersion,version,'candidate fixture source version');
   const parseFixtures=bytes=>JSON.parse(/^export const fixtureOverlays = (\{[^]*\});\r?\n?$/.exec(bytes.toString())[1]);
   const old=parseFixtures(base.get(fixturePath)),next=parseFixtures(b.get(fixturePath));
   need(!Object.hasOwn(old,id),'candidate overwrote existing stock fixture');
   same(next,{...old,[id]:fixture},'candidate exact one fixture overlay');
   // The mandatory actual animal writer independently reopens the authenticated source
   // and compares the approved exact fixture before it grants production authority.
   candidateExtra.push(fixturePath);
 }
 let priorCandidateVersion;
 if(capture.causalCompatibility){
   const proof=JSON.parse(raw(capture.causalCompatibility)),old=Buffer.from(proof.oldManifestBase64,'base64');same(sha(old),proof.oldSeal,'retained old candidate seal');same([proof.sourceVersion,proof.newSeal,proof.authority],[version,from.seal,false],'causal candidate compatibility');const oldManifest=JSON.parse(old);
   same(Object.keys(oldManifest.assets).sort(),Object.keys(candidate.assets).sort(),'candidate asset universe changed');
   const updates=delta(oldManifest.assets,candidate.assets);same(updates,['./','./index.html','./src/app-update.mjs','./src/civilization/ordinary-desert-village.mjs','./sw-m5.js','./sw-nonblock-stage.js'].sort(),'unrelated causal candidate changes');
   same(oldManifest.assets['./'+readerPath],base.assets['./'+readerPath],'old candidate reader was not baseline');priorCandidateVersion=oldManifest.version;
 }
 validateAssets(base,b,baseManifest,candidate,bound.service,candidateExtra,priorCandidateVersion);


 // Both actual original site receipts must be supplied, exact hashes, independent seeds, exact source, and original candidate seal.
 need(Array.isArray(capture.siteReceiptPins)&&capture.siteReceiptPins.length===2&&new Set(capture.siteReceiptPins).size===2&&capture.siteReceiptPins.includes(site.sha256),'two exact source receipts required');
 const originals=capture.siteReceiptPins.map(pin=>JSON.parse(raw(pin)));
 for(const r of originals){same(r.subject,prefab.subject,'foreign original receipt');same([r.scope.biome,r.scope.classification,r.scope.runtimeDependenciesSha256,r.scope.servicePath], [site.scope.biome,'village',from.seal,'ordinary'],'foreign original scope');for(const k of ['bearing','road','gameplay','settingsSave','offlineRecovery'])raw(r.evidence[k].artifactSha256);}
 need(new Set(originals.map(r=>r.scope.seed)).size===2&&new Set(originals.map(r=>r.scope.site)).size===2,'replayed original site');
 same(originals[capture.siteReceiptPins.indexOf(site.sha256)].scope,site.scope,'current original scope');
 const commits=git('rev-list','--first-parent','--reverse',from.base+'..'+to.commit).toString().trim().split(/\s+/).filter(Boolean);
 const releases=commits.filter((commit,i)=>seal(commit)!==seal(i?commits[i-1]:from.base));
 same(releases,capture.appends.flatMap(x=>[...(x.preparedRoleCommits??[]),x.commit]),'all actual releases must be inspected');
 need(releases.length>0||from.base===to.commit,'no official append or exact current baseline');
 let prior=base,priorManifest=baseManifest;
 for(const item of capture.appends){
  const target=official(item.commit),tm=JSON.parse(get(item.commit,manifest)),decisionBytes=get(item.commit,area+'decision.json'),decision=JSON.parse(decisionBytes);
  need(decision.newlyAdmitted===1&&decision.priorProductionVersions===prior.ledger.admissions.length&&decision.entries.length===1,'not exactly one official append');
  const e=decision.entries[0];need(e.canonicalId!==id&&e.sourceVersion!==version&&(e.biome!==site.scope.biome||!e.classes.includes('village')),'candidate pool may change');
  const {row,service}=append(prior,target,e,false);same(row.receipts.approval,'sha256:'+sha(decisionBytes)+'#'+e.canonicalId,'official append receipt');
  need(Array.isArray(item.sitePaths)&&item.sitePaths.length===e.siteQualificationReceiptsSha256.length&&item.sitePaths.length>0,'actual append receipt paths required');
  for(const [i,path] of item.sitePaths.entries()){
   need(/^docs\/developer-checkpoints\/evidence\/[a-zA-Z0-9_./-]+\/site[0-9]+\.json$/.test(path)&&!path.includes('..'),'invalid committed evidence path');
   const r=JSON.parse(checked(get(item.commit,path),e.siteQualificationReceiptsSha256[i],'actual official site receipt'));
   same([r.subject.canonicalId,r.subject.sourceVersion],[e.canonicalId,e.sourceVersion],'other site receipt source');need(r.scope.biome===e.biome&&e.classes.includes(r.scope.classification),'other site receipt scope');
   need(originals.every(o=>o.scope.seed!==r.scope.seed),'same-world appended site requires independent placement/road projection');
  }
  const extra=[];
  function civicLiteralAppend(old,next){
   need(e.role==='municipal-clerk'&&e.canonicalId.startsWith('r4:civic-hall:')&&!e.biome.includes("'"),'wrong unrelated civic source');
   const rowText=" Object.freeze({canonicalId:'"+e.canonicalId+"',sourceVersion:'"+e.sourceVersion+"',biome:'"+e.biome+"',placementSha256:'"+e.placementContractSha256+"'})";
   const before=norm(old.get(civic)),after=norm(next.get(civic)),anchor='\n]);\nconst villageSource=';
   need(before.split(anchor).length===2&&after.split(anchor).length===2&&!before.includes(rowText),'civic literal append');
   same(after,before.replace(anchor,',\n'+rowText+anchor),'unrelated civic code changed');
  }
  const prep=item.preparedRoleCommits??[];need(prep.length<=1,'multiple unreviewed preparation releases');
  if(prep.length){
   const prepared=official(prep[0]),pm=JSON.parse(get(prep[0],manifest));
   same([prepared.ledger,prepared.catalog,prepared.pins],[prior.ledger,prior.catalog,prior.pins],'preparation changed registry');
   const expected=['./','./index.html','./src/app-update.mjs','./sw-m5.js','./sw-nonblock-stage.js','./'+civic].sort();
   same(delta(prior.assets,prepared.assets),expected,'unrelated role preparation changed runtime');
   for(const k of expected){const p=k==='./'?'index.html':k.slice(2);checked(prepared.get(p),prepared.assets[k],p+' prep bytes');checked(prior.get(p),prior.assets[k],p+' prior bytes');}
   civicLiteralAppend(prior,prepared);shell(prior,prepared,priorManifest,pm,null);
   same(prepared.assets['./'+civic],target.assets['./'+civic],'official append changed prepared role again');
   prior=prepared;priorManifest=pm;
  }
  if(prior.assets['./'+civic]!==target.assets['./'+civic]){civicLiteralAppend(prior,target);extra.push(civic);}
  validateAssets(prior,target,priorManifest,tm,service,extra);prior=target;priorManifest=tm;
 }
 same(seal(to.commit),current,'current actual build');
 // The stock writer MUST still run its separately typed stable guard; this helper only proves frozen-candidate compatibility.
 return {body};
}