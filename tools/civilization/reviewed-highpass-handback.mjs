import {checkColdCustody} from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
export const highpassOwnerPins={handoff:'4dfb662c0f8bf910cf19d67345d19d594644a7a784e4e49057f0781a4e081cb1',closure:'9e7650fed40a9071b19f994884765d217604e3e1222132df9f5b538549d90241',base:'9916b06b19cec30cfd833954eec37597064790d2',approval:'c1a9126b9f386dcd8de93b1dec0cb2f2287e94502c643ee1ee0a902ef90a3045',id:'r1:lighthouse:mountain:small:001',version:'8f00650c46b278845b78dcc31ec3783ac91c23f877d2bb4b77170baf689347c5',contract:'9f34bae0fd48b2ef55745f337415ead0103ca55ebaa1b0aa3f646b532574e7aa'};
export function inspectHighpassHandback({body,input,site,prefab,approvals,current,ops}){
 const {head,git,checked,same,need,snapshot,hash,sha,active,manifest}=ops, z=highpassOwnerPins;
 const artifact=(p,l)=>checked(input.readArtifact(p),p,l), json=(p,l)=>JSON.parse(artifact(p,l));
 same([body.schema,body.site,body.prefab,body.handoff,body.closure,body.base,approvals],
 ['prestige-owner-highpass-site-review-v1',site.sha256,prefab.sha256,z.handoff,z.closure,z.base,z.approval],'Highpass exact review identity');
 same([prefab.subject.canonicalId,prefab.subject.sourceVersion,prefab.subject.role,prefab.subject.placementContractSha256,prefab.subject.prefabDependenciesSha256],[z.id,z.version,'lighthouse-signal',z.contract,z.closure],'Highpass subject');
 same([head(),current,approvals],[body.to.commit,body.to.seal,body.to.approvals],'Highpass current build');
 same(JSON.parse(git('cat-file','blob',head()+':'+active)).active,body.owner,'Highpass current owner');
 need(body.owner?.operator==='personal'&&body.owner.session,'Highpass receiving owner');
 same(git('rev-parse',head()+'^').toString().trim(),z.base,'Highpass one exact source-support parent');
 const handoff=json(z.handoff,'Highpass frozen handoff'), closure=json(z.closure,'Highpass public closure');
 const a=snapshot({commit:z.base,seal:handoff.canonical.seal,approvals}),b=snapshot(body.to);
 same(a.catalog,b.catalog,'Highpass source-support catalog unchanged');same(a.ledger,b.ledger,'Highpass source-support approvals unchanged');same(a.pins,b.pins,'Highpass source-support pins unchanged');
 need(b.ledger.admissions.length===253&&!b.ledger.admissions.some(x=>x.canonicalId===z.id),'Highpass exact empty slot');
 for(const [f,p] of Object.entries(closure.publicSourceClosure)){same(sha(git('cat-file','blob',head()+':'+f)),p.sha256,'Highpass public bytes '+f);}
 const baseChanged=git('diff','--name-only','-z',z.base,head()).toString().split('\0').filter(Boolean);
 const allowed=new Set([...Object.keys(closure.publicSourceClosure),manifest,'index.html','tools/civilization/prestige-site-handback.mjs','tools/civilization/reviewed-highpass-handback.mjs','tools/civilization/prepare-highpass-owner-intake.mjs']);
 need(baseChanged.every(f=>allowed.has(f)),'Highpass unrelated source-support changes');
 const source=json(z.version,'Highpass successor'),original=json(handoff.original.sha256,'Highpass original');
 same([source.id,source.architecturalIdentity.alphaFunctionalProposal.predecessorSha256,original.id],[z.id,handoff.original.sha256,z.id],'Highpass frozen predecessor');
 const currentAssets=b.assets,manifest2=json(handoff.sites[1].scope.runtimeDependenciesSha256,'Highpass actual second manifest');
 for(const f of ['src/world-height-stream.mjs','src/civilization/site-discovery.mjs','src/civilization/highpass-source-ladder.mjs','src/civilization/highpass-passage.mjs','src/civilization/lighthouse-signal-binding.mjs','src/nonblock/candidate-scene.mjs','src/civilization/settlement-hillside.mjs','src/civilization/alpha-building-scope.mjs'])same(currentAssets['./'+f],manifest2.assets['./'+f],'Highpass public role dependency '+f);
 need(handoff.sites.length===2&&new Set(handoff.sites.map(s=>s.scope.seed)).size===2,'Highpass distinct sites');
 const match=handoff.sites.find(s=>s.scope.site===site.scope.site);need(match,'Highpass scope missing');
 same(site.scope,match.scope,'Highpass exact receipt scope');same(body.from.seal,match.scope.runtimeDependenciesSha256,'Highpass captured seal');
 same(['bearing','road','gameplay','settingsSave','offlineRecovery'].map(k=>site.evidence[k].artifactSha256),[match.pair,match.pair,match.report,match.report,match.report],'Highpass evidence references');
 for(const s of handoff.sites){
   for(const x of s.assets) same(artifact(x.sha256,x.name).length,x.bytes,x.name+' length');
   const get=tag=>s.assets.find(x=>x.name.endsWith(tag)).sha256;
   const r=json(s.report,'Highpass installed report'),p=json(s.pair,'Highpass native pair'),v=json(get('exterior-report'),'Highpass actual exterior'),c=json(get('custody-review'),'Highpass closed browser custody'),w=v.visual??v.exterior;
   same([r.scope.site,r.scope.seed,r.plot.sourceVersion,r.manifest,r.pairSha256],[s.scope.site,s.scope.seed,z.version,s.scope.runtimeDependenciesSha256,s.pair],'Highpass installed identity');
   need(r.ok&&r.errors.length===0&&!r.catalogApproval&&r.settingsSave==='World edits verified and saved'&&r.originClosed==='ECONNREFUSED','Highpass gameplay Save offline');
   need(consecutiveVillageRoadStages(p.placement,p.paving,p.scope),'Highpass consecutive native receiver');
   const stage=openVillagePlacementStage(p.paving,p.scope).stage;
   same([p.scope,stage.plots,[sha(p.placement),sha(p.paving)],sha(p.planBytes),p.proposal.beforeSha256],[r.scope,[r.plot],r.expected,s.scope.prestigePlanSha256,s.scope.prestigeBeforeSha256],'Highpass exact authentic stage');
   same(r.cold.banks,Object.fromEntries(Object.entries(stage.staged).map(([k,v])=>[k,hash(v)])),'Highpass actual six banks');
   same(r.before,r.saved,'Highpass Save owner');same(r.saved,r.cold,'Highpass cold owner');
   same(r.ladders.visible,r.coldLadders.visible,'Highpass warm/cold ladder');same(r.ladders.visible,s.ladderOwners,'Highpass exact ladder owners');
   need(r.ladders.visible.length===8&&r.grounded.onGround&&!r.grounded.creative&&Math.round(r.grounded.feet)===r.plot.origin[1]+12,'Highpass grounded top climb');
   need(r.inward.completed.length===16&&r.outward.completed.length===16&&r.inward.completed.concat(r.outward.completed).every(x=>x.reached.onGround&&!x.reached.creative)&&stage.road.length===3,'Highpass grounded road route');
   same(r.signal.text,s.signal,'Highpass actual signal');same(r.signal.screenshot,get('-signal'),'Highpass actual HUD image');
   same(c.reportSha256,s.report,'Highpass closed custody binding');same(c.browserCustody,r.custody,'Highpass custody identity');
   checkColdCustody(r.custody,{sessions:c.sessions,documentHistory:c.documentHistory,launcherSha256:r.custody.launcherSha256});
   same([v.scope,v.plot],[r.scope,r.plot],'Highpass visual exact site');
   need(w.frame.ready&&w.occupancy.ok&&w.occupancy.count===1030&&w.occupancy.roof===138&&w.frame.expected.length===10&&!w.frame.missing.length&&!w.frame.pending.length&&!w.frame.notDrawn.length&&!w.frame.ineligible.length,'Highpass actual drawn complete owner');
   same(w.review.sha256,s.visual,'Highpass actual visual image');same(body.ownerReviewedImages,handoff.sites.map(s=>s.visual),'Highpass root independently reviewed both images');
   if(s.label==='second')same(r.retainedVisualAndEntry.priorReportSha256,get('exterior-report'),'Highpass retained exterior belongs to corrected installed test');
 }
 return {body};
}
