import {gunzipSync} from 'node:zlib';
const BASE='7e1703ef3e62be28eb7d6b627319b779db1e6dbf',TARGET='40f0ff5f26fc1ed17695198d2df4aada18e878a1',SEAL='335643ef58e89c96773f51e65f4b8f5e04940a539764d3d6c70d4039ac3c5c6d',ID='r1:stable:enchanted-forest:medium:005',VERSION='a4856d0aa4c958f408acb35e7649c102dfcf94566c63a69699aa98caad3a2044',CIVIC='52c5ef95e27f25670350194c3c51a7fc2131b71a669fb1c559140caad0f44061';
const bundles={'civ:surface-v1:1518278573:-2:-3':['9a22258e369d0343381e9187f6894b41b3ed6e5c8076eec97ec57aa97f9fe75a','9e64117b284e14aa47ccea037f54e280c613b116858330d27582f590ea063577'],'civ:surface-v1:167826651:-3:-3':['de2e50653ede05a5345f799250b612aa48e14dd3a7b4351a50ae56cb2f8ab86e','5c57b02744c5878bef1f08339081b1ef2cc6fe889f09f8b4455b6d8bea8bb553']};
// Exact private candidate seal; no claim that historical private served bytes were an official Git commit.
export function inspectBrambleclaspCandidateHandback({body,input,site,prefab,approvals,current,ops}){
 const {head,git,checked,same,need,hash,sha,area,active,manifest,snapshot}=ops;
 const {owner,from,to,capture}=body;
 same([body.schema,body.site,body.prefab,from.base,from.seal,to.commit,to.seal,to.approvals,head()],[ 'prestige-owner-brambleclasp-candidate-site-review-v1',site.sha256,prefab.sha256,BASE,SEAL,TARGET,current,approvals,TARGET],'exact Brambleclasp candidate handback');
 same(owner,JSON.parse(git('cat-file','blob',TARGET+':'+active)).active,'owner identity');
 same([prefab.subject.canonicalId,prefab.subject.sourceVersion,prefab.subject.role,site.scope.classification,site.scope.biome,site.scope.turns,site.scope.runtimeDependenciesSha256],[ID,VERSION,'owned animal shelter','village','enchanted-forest',0,SEAL],'source and site scope');
 const pins=bundles[site.scope.site];need(pins,'unknown site');
 same([site.evidence.bearing.artifactSha256,site.evidence.road.artifactSha256,site.evidence.gameplay.artifactSha256,site.evidence.settingsSave.artifactSha256,site.evidence.offlineRecovery.artifactSha256],[pins[0],pins[0],pins[1],pins[1],pins[1]],'original site raw pins');
 const raw=p=>checked(input.readArtifact(p),p,'captured artifact');
 const basePins=JSON.parse(/^export const pins = (\{[^]*\});\n?$/.exec(git('cat-file','blob',BASE+':'+area+'catalog-pins.mjs').toString())[1]);
 const a=snapshot({commit:BASE,seal:sha(git('cat-file','blob',BASE+':'+manifest)),approvals:basePins.expectedApprovalSha256}),c=snapshot({commit:TARGET,seal:current,approvals});
 const b=JSON.parse(raw(SEAL));same(Object.keys(b).sort(),['assets','version'],'candidate manifest');
 const newService=area+'services/'+VERSION+'.json.gz',civicService=area+'services/'+CIVIC+'.json.gz',shell=['./','./index.html','./src/app-update.mjs','./sw-m5.js','./sw-nonblock-stage.js'],data=[area+'catalog-pins.mjs',area+'catalog.json.gz',area+'production-approvals.json.gz'];
 const delta=(x,y)=>[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=>x[k]!==y[k]).sort();
 same(delta(a.assets,b.assets),[...shell,...[...data,newService].map(x=>'./'+x)].sort(),'private candidate changes');
 same(delta(a.assets,c.assets),[...shell,...[...data,civicService,'src/civilization/original-civic-hall.mjs'].map(x=>'./'+x)].sort(),'current unrelated civic changes');
 for(const k of delta(a.assets,b.assets))raw(b.assets[k]); // archived genuine exact served bytes
 for(const k of delta(a.assets,c.assets))checked(c.get(k==='./'?'index.html':k.slice(2)),c.assets[k],k);
 const pp=JSON.parse(/^export const pins = (\{[^]*\});\n?$/.exec(raw(b.assets['./'+data[0]]).toString())[1]);
 const parse=(file,pin,len)=>{const bytes=gunzipSync(raw(b.assets['./'+file]));same(bytes.length,len,'candidate length');return JSON.parse(checked(bytes,pin,'candidate data'))};
 const cat=parse(data[1],pp.expectedIndexSha256,pp.expectedIndexBytes),ledger=parse(data[2],pp.expectedApprovalSha256,pp.expectedApprovalBytes);
 const prefix=(orig,next,id,ver)=>{need(next.length===orig.length+1,'one row append');same(next.slice(0,-1),orig,'prior exact prefix');same([next.at(-1).canonicalId,next.at(-1).sourceVersion??next.at(-1).version],[id,ver],'exact single append');return next.at(-1)};
 const row=prefix(a.ledger.admissions,ledger.admissions,ID,VERSION);
 same([row.settlements,hash(row.placement)],[['village'],prefab.subject.placementContractSha256],'candidate placement');
 prefix(a.catalog.sources,cat.sources,ID,VERSION);prefix(a.catalog.geometry.records,cat.geometry.records,ID,VERSION);
 const civic=c.ledger.admissions.at(-1);need(civic.canonicalId.startsWith('r4:civic-hall:desert:'),'not unrelated civic');prefix(a.ledger.admissions,c.ledger.admissions,civic.canonicalId,CIVIC);prefix(a.catalog.sources,c.catalog.sources,civic.canonicalId,CIVIC);prefix(a.catalog.geometry.records,c.catalog.geometry.records,civic.canonicalId,CIVIC);
 same({...ledger,admissions:a.ledger.admissions,indexSha256:a.ledger.indexSha256},a.ledger,'candidate ledger metadata');
 same({...c.ledger,admissions:a.ledger.admissions,indexSha256:a.ledger.indexSha256},a.ledger,'current ledger metadata');
 same({...cat,sources:a.catalog.sources,geometry:{...cat.geometry,records:a.catalog.geometry.records}},a.catalog,'candidate catalog metadata');
 same({...c.catalog,sources:a.catalog.sources,geometry:{...c.catalog.geometry,records:a.catalog.geometry.records}},a.catalog,'current catalog metadata');
 same(pp.geometry,{...a.pins.geometry,[VERSION]:'ordinary-desert-production/services'},'candidate geometry ownership');
 same(c.pins.geometry,{...a.pins.geometry,[CIVIC]:'ordinary-desert-production/services'},'current geometry ownership');
 const bytes=gunzipSync(raw(b.assets['./'+newService]));checked(bytes,VERSION,'candidate source bytes');
 const decision=JSON.parse(raw(capture.decision));same([decision.status,decision.candidateVersions,decision.priorProductionVersions,decision.entries[0].canonicalId,decision.entries[0].sourceVersion,decision.entries[0].role],['pending-canonical-review',1,330,ID,VERSION,'owned animal shelter'],'candidate decision');
 same(row.receipts.approval,'sha256:'+capture.decision+'#'+ID,'candidate decision receipt');
 const pair=JSON.parse(raw(pins[0])),bundle=JSON.parse(raw(pins[1])),route=JSON.parse(raw(bundle.nativePlayer)),visual=JSON.parse(raw(bundle.visual)),animal=JSON.parse(raw(bundle.animal));
 same([pair.scope.site,route.pairPin,visual.pairSha256,animal.pairSha256,route.manifestPin,visual.manifestSha256,animal.manifestSha256],[site.scope.site,pins[0],pins[0],pins[0],SEAL,SEAL,SEAL],'original actual capture identity');
 same([visual.nativeRouteSha256,visual.animalReceiptSha256,visual.originClosed,animal.originClosed,animal.settingsSave],[bundle.nativePlayer,bundle.animal,'ECONNREFUSED','ECONNREFUSED','World edits verified and saved'],'actual offline capture');
 // Detailed route/owner/animal validations remain mandatory via verifyReviewedBrambleclasp in the ordinary stock writer.
 return {body};
}