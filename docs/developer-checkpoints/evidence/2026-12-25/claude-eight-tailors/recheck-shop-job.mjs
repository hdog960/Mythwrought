// Checks one packed shop job from its files alone, with the repository's own checker. No browser, no save, no approval.
//   node recheck-shop-job.mjs EVIDENCE_DIR      (run from a checkout that already has this shop's patch)
import {createHash} from 'node:crypto';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const dir=resolve(process.argv[2]),sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
const {verifyReviewedGeneralStoreJob}=await import(pathToFileURL(resolve('tools/civilization/reviewed-general-store.mjs')));
const names={source:'original-source.json',manifest:'private-manifest.json',pair:'site-1/native-pair.json',native:'site-1/native-report.json',report:'site-1/actual-job-report.json',ledger:'site-1/ledger.json',
  workdays:'site-1/workdays.json',coldAudit:'site-1/cold-audit.json',front:'site-1/front.png',counter:'site-1/counter.png',coldCounter:'site-1/cold-counter.png'};
const files=Object.fromEntries(await Promise.all(Object.entries(names).map(async([key,name])=>[key,await readFile(resolve(dir,name))]))),store=new Map(Object.values(files).map(b=>[sha(b),b]));
const pin=key=>sha(files[key]),receipt=JSON.parse(await readFile(resolve(dir,'site-1/job-ready-receipt.json'))),{placement,paving}=JSON.parse(files.pair),{plot}=JSON.parse(files.report),{biome}=JSON.parse(files.source);
for(const [key,value] of Object.entries({...receipt.pins,source:receipt.version}))if(pin(key)!==value)throw Error('Packed file does not match its receipt: '+names[key]);
const evidence=artifactSha256=>({artifactSha256}),site={scope:{...receipt.scope,classification:'village',biome,turns:0,placementAuthority:'ordinary',servicePath:'ordinary',origin:plot.origin,
  placementSha256:sha(placement),pavingSha256:sha(paving),runtimeDependenciesSha256:pin('manifest')},
  evidence:{bearing:evidence(pin('native')),road:evidence(pin('native')),gameplay:evidence(pin('report')),settingsSave:evidence(pin('report')),offlineRecovery:evidence(pin('report'))}};
await verifyReviewedGeneralStoreJob({canonicalId:receipt.source,sourceVersion:receipt.version,site,readArtifact:key=>store.get(key),artifact:{site:receipt.scope.site,pairSha256:pin('pair'),ledgerSha256:pin('ledger'),
  workdaysSha256:pin('workdays'),coldAuditSha256:pin('coldAudit'),frontSha256:pin('front'),counterSha256:pin('counter'),coldCounterSha256:pin('coldCounter')}});
console.log(JSON.stringify({verified:receipt.source,site:receipt.scope.site,files:store.size,admitted:false}));
