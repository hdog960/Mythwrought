// Verify each retained A independently. No B reservation, settlement creation or service replay.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {forestRows,readShopMember} from './shop-cohort-native.mjs';
import {sha,bankPins} from './shop-cohort-roles.mjs';
import {verifyRetainedForestForgeSite} from './reviewed-family-forge.mjs';
import {verifyReviewedGeneralStoreJob} from './reviewed-general-store.mjs';
import {checkKnownColdCustody} from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';

const day='docs/developer-checkpoints/evidence/2026-12-27/';
const jobs={
  blacksmith:[day+'pixel-forest-small3-forge-job-ready/','typed.json','b1e0813d47bd635b9b079c506ce07f5e1157646a81d110533fe26143dd342a13'],
  butcher:['docs/developer-checkpoints/evidence/2026-12-26/claude-five-butchers-batch3/mosscleaver-butcher-job-ready/',
    'site-1/job-ready-receipt.json','84b2e02db7419ad23a8494852be682374c503132c1e629eab81c2e2ca30e31ee']
};
const files={manifest:'private-manifest.json',pair:'native-pair.json',native:'native-report.json',ledger:'ledger.json',
  workdays:'workdays.json',coldAudit:'cold-audit.json',front:'front.png',counter:'counter.png',
  coldCounter:'cold-counter.png',report:'actual-job-report.json'};
const raw=file=>readFileSync(new URL('../../'+file,import.meta.url));
export async function retainedForestJob(role){
  assert(Object.hasOwn(jobs,role),'Expected blacksmith or butcher');
  const [dir,receipt,receiptPin]=jobs[role],forge=role==='blacksmith',index=forge?0:1,row=forestRows[index];
  const {canonicalId,sourceVersion,biome,key}=row, store=new Map();
  const add=(bytes,pin)=>{assert.equal(sha(bytes),pin,'Changed A archive bytes '+pin);store.set(pin,bytes);return bytes;};
  const readArtifact=pin=>{assert(store.has(pin),'Missing A file '+pin);return store.get(pin);};
  const typed=JSON.parse(add(raw(dir+receipt),receiptPin)),pins=forge?typed.artifacts:typed.pins;
  const receiptPath=dir+(forge?'job-ready-receipt.json':'dot-reviewed-job-receipt.json');
  const ownerPin=forge?'b9de990ea637fda219a950bff960bc95b27350570617145834768badbc6984e6':
    '99c6b0d2a7e6ecc96e8ec67bc023c1783e8358f968a4b9a13c4824a07a9b7c89';
  const owner=JSON.parse(add(raw(receiptPath),ownerPin));
  assert.deepEqual([owner.id,owner.version,owner.role,owner.verifiedFunctional,owner.admitted,owner.reportSha256,
    owner.nativePairSha256,owner.manifestSha256],[canonicalId,sourceVersion,role,true,false,pins.report,pins.pair,pins.manifest]);
  const sourceBytes=add(raw(dir+(forge?'source.json':'original-source.json')),sourceVersion),source=JSON.parse(sourceBytes);
  const siteDir=forge?'':'site-1/';
  for(const [k,pin]of Object.entries(pins)){
    const filename=forge?k+(['anvil','coldAnvil','front'].includes(k)?'.png':'.json'):files[k];
    add(raw(dir+(k==='manifest'?'':siteDir)+filename),pin);
  }
  const report=JSON.parse(readArtifact(pins.report)),audit=JSON.parse(readArtifact(pins.coldAudit));
  const {scope,plot,custody}=report;
  checkKnownColdCustody(custody,audit);
  const artifact=forge?{site:scope.site,...pins}:{site:scope.site,...Object.fromEntries(Object.entries(pins).map(([k,v])=>[k+'Sha256',v]))};
  if(forge){
    const d=day+'desert-small-forge5-602/';
    const historical=JSON.parse(raw(d+'review.json')).reviewedFamilyForgeArtifacts.find(a=>a.manifest===pins.manifest&&a.historicalReceiverFiles);
    artifact.historicalReceiverFiles=historical.historicalReceiverFiles;
    for(const [file,pin]of Object.entries(artifact.historicalReceiverFiles)){
      assert.match(file,/^src\/[\w/-]+\.mjs$/);assert.match(pin,/^[a-f0-9]{64}$/);
      let bytes=raw(file);
      if(sha(bytes)!==pin){
        try{bytes=raw(d+'artifacts/'+pin);}catch(e){if(e.code!=='ENOENT')throw e;bytes=raw(day+'mountain-medium-mining-596/artifacts/'+pin);}
      }
      add(bytes,pin);
    }
  }
  const placement=forge?JSON.parse(raw(dir+'contract.json')):{canonicalId,sourceVersion,dimensions:[37,13,34],
    foundations:source.voxels.filter(v=>v.kind==='foundation').map(v=>[v.x,v.z]),entrances:row.paired.entrances,
    orientations:[0],surfaceKinds:['enchanted'],setbacks:1,maxFoundationDepth:4,maxFoundationCells:3064,maxSurfaceRise:4};
  const input={sourceBytes,manifestBytes:readArtifact(pins.manifest),pairBytes:readArtifact(pins.pair),nativeBytes:readArtifact(pins.native)};
  const {geometry,placed,paved}=readShopMember({...input,contract:placement},index);
  assert.deepEqual(placed.plots,[plot]);
  const {placementSha256,pavingSha256}=geometry;
  const subject={canonicalId,sourceVersion,role,placementContractSha256:sha(placement)};
  const entry={...subject,biome,classes:['village'],placement};
  // Locations of original bytes for the stock readers. No new job or intake receipt is issued.
  const evidence=Object.fromEntries(['bearing','road','gameplay','settingsSave','offlineRecovery'].map((k,i)=>
    [k,{artifactSha256:i<2?pins.native:pins.report}]));
  const site={subject,scope:{...scope,origin:plot.origin,turns:0,biome,classification:'village',placementAuthority:'ordinary',
    servicePath:'ordinary',baselineSha256:sha(placed.before),placementSha256,pavingSha256,runtimeDependenciesSha256:pins.manifest},evidence};
  const prefab={subject,evidence:{authoredRole:{artifactSha256:sourceVersion}}};
  const historical=forge?await verifyRetainedForestForgeSite({entry,prefab,site,artifact,readArtifact}):
    await verifyReviewedGeneralStoreJob({canonicalId,sourceVersion,site,artifact,readArtifact});
  assert(historical.includes(pins.report));
  const workday=forge?readArtifact(pins.workday).toString():JSON.parse(readArtifact(pins.workdays))[0];
  const workerId=scope.site+':'+(forge?'blacksmith':key+':butcher');
  const record=JSON.parse(JSON.parse(workday).payload);
  assert.deepEqual([record.id,record.placement,record.movement.completedCycles],[workerId,placementSha256,2]);
  return {receiptPath,receiptPin,ownerPin,role,scope,plot,custody,report,audit,artifact,entry,site,readArtifact,pins,workerId,input,workday,
    workdayKey:'mythwrought-civ-'+scope.site+':'+key+'-workday-v1:'+scope.seed,
    expected:[placementSha256,pavingSha256],banks:bankPins(paved.staged),road:paved.road.map(r=>r.at)};
}
