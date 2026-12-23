export function verifyForest003DunefluteTransfer({archive,to,ops}){
 const {need,same,snapshot,hash,sha,git,checked,changed,area,gunzip}=ops;
 const old='4f630608e51b5d706e457b3fa028dd7b6c6dfb29', latest='52a5bc01aca315554fee3fbae89a887fa631d727';
 const leaf='src/civilization/ordinary-duneflute-resident.mjs';
 const version='bc09cf4463eb94efe17346a5394f074f1a596462af9dcf7a8cdbe5944ca40b04';
 const service=area+'services/'+version+'.json.gz';
 const get=(c,path)=>git('cat-file','blob',c+':'+path);
 const base=(c,seal)=>{const bytes=get(c,area+'catalog-pins.mjs').toString();const p=JSON.parse(/^export const pins = (\{[^]*\});\n?$/.exec(bytes)?.[1]??'null');return snapshot({commit:c,seal,approvals:p.expectedApprovalSha256});};
 const a=base(old,'278744ee034e0fbd0bda717b5aba287747a28ae9d36729d23b7cf1b4bdd52331');
 const b=base(latest,'20d52b018a9adc0dbfa6cdbeeb79af2d68bdfe483b17e9242ff7df12b95b79a6');
 const archived=snapshot(archive), next=snapshot(to);
 const parent=x=>git('rev-parse',x+'^').toString().trim();
 same([parent(archive.commit),parent(to.commit)],[old,latest],'Forest003 transfer anchor mismatch');
 same([a.ledger,archived.ledger,b.ledger,next.ledger],[archived.ledger,archived.ledger,next.ledger,next.ledger],'Forest003 transfer changed approval scope');
 same([a.catalog,archived.catalog,b.catalog,next.catalog],[archived.catalog,archived.catalog,next.catalog,next.catalog],'Forest003 transfer changed catalog scope');
 const extra=(x,y,label)=>{need(x.length===242&&y.length===243&&hash(x)===hash(y.slice(0,-1)),'altered 242 '+label);return y.at(-1)};
 const approval=extra(a.ledger.admissions,b.ledger.admissions,'approvals'), source=extra(a.catalog.sources,b.catalog.sources,'sources'), geo=extra(a.catalog.geometry.records,b.catalog.geometry.records,'geometry');
 const id='r1:tavern:desert:large:002';
 same([approval.canonicalId,approval.sourceVersion,approval.settlements,source.canonicalId,source.version,geo.canonicalId,geo.version],[id,version,['city'],id,version,id,version],'not exact Duneflute Desert City release');
 same(JSON.parse(checked(gunzip(b.get(service)),version,'Duneflute new payload')).biome,'desert','Duneflute wrong biome');
 same({...b.ledger,admissions:a.ledger.admissions,indexSha256:a.ledger.indexSha256},a.ledger,'shared ledger change');
 same({...b.catalog,sources:a.catalog.sources,geometry:{...b.catalog.geometry,records:a.catalog.geometry.records}},a.catalog,'shared catalog change');
 same(b.pins.geometry,{...a.pins.geometry,[version]:'ordinary-desert-production/services'},'shared geometry ownership change');
 const shell=['index.html','src/app-update.mjs','sw-m5.js','sw-nonblock-stage.js'];
 const catalog=[area+'catalog-pins.mjs',area+'catalog.json.gz',area+'production-approvals.json.gz',service];
 const expected=['./',...[...shell,...catalog,leaf].map(p=>'./'+p)].sort();
 const keys=(x,y)=>[...new Set([...Object.keys(x.assets),...Object.keys(y.assets)])].filter(k=>x.assets[k]!==y.assets[k]).sort();
 same(keys(a,b),expected,'official transfer changed an unrelated runtime asset');
 same(keys(archived,next),expected,'Forest003 transfer changed an unrelated runtime asset');
 for(const k of expected){
  const path=k==='./'?'index.html':k.slice(2);
  for(const s of [a,b,archived,next])if(s.assets[k])checked(s.get(path),s.assets[k],path);
  same(archived.assets[k],a.assets[k],'archived transfer leaf already differed '+path);
  same(next.assets[k],b.assets[k],'new transfer leaf differs from official '+path);
 }
 const release1='20261222-alpha-sandhem-staffed-city-dev-a',release2='20261222-alpha-duneflute-staffed-ledger-dev-a';
 for(const f of [...shell,'recover.html']){
  let text=b.get(f).toString();
  if(f==='sw-m5.js'){
   const item=String.fromCharCode(32,32,34)+'./'+service+String.fromCharCode(34,44);
   const line=item+(text.includes(item+'\r\n')?'\r\n':'\n');
   need(text.split(line).length===2,'Duneflute cache asset missing or duplicated');
   text=text.replace(line,'');
  }
  same(text,a.get(f).toString().replaceAll(release1,release2).replaceAll('20261222-v1512001','20261222-v1513001'),'unexpected runtime shell edit '+f);
 }
 const before=a.get(leaf).toString(),after=b.get(leaf).toString();
 same(after,before.replace("import { settlementClassForSite }","import { settlementClassForSite, settlementLandmarkId }").replace("id:scope.site+':duneflute-tavern'","id:settlementLandmarkId(scope.site,'duneflute-tavern')"),'not the exact Duneflute map-ID leaf edit');
 const allowed=new Set([...shell,...catalog,leaf,'recover.html','nonblock-stage-assets.json',area+'decision.json','tools/civilization/reviewed-forest003-optical-handback.mjs','tools/civilization/reviewed-forest003-duneflute-transfer.mjs']);
 need(changed(archive.commit,to.commit).every(p=>allowed.has(p)),'unreviewed receiving target diff');
 same(sha(next.get('src/main.mjs')),sha(archived.get('src/main.mjs')),'proof main changed');
}
