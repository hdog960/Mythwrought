import {createHash} from 'node:crypto';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {settlementClassForSite} from '../../src/civilization/settlement-identity.mjs';
import {housePositions} from '../../src/civilization/hearth-materializer.mjs';
import {VILLAGE_ROAD_PAVING_ID} from '../../src/civilization/village-road.mjs';

const schema='mythwrought.pending-retained-road-qa.v1';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const digest=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keys=(value,names)=>value&&Object.keys(value).length===names.length&&names.every(k=>Object.hasOwn(value,k));
const pos=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isSafeInteger);
const bankNames=['base','profile','pack2','manual14','pack5','pack3'];
const sortedBankNames=bankNames.toSorted();
const sealedShellPaths=['./','./src/main.mjs','./src/voxel.mjs','./src/physics.mjs','./sw-m5.js',
 './src/manual-biomes/m5-offline-registration.mjs','./src/manual-biomes/m2-runtime-bridge.mjs'];
const resultBase={placementAuthority:false,catalogAuthority:false};
const tuple=(row,scope)=>row?.site===scope.site&&row.seed===scope.seed&&row.generator===scope.generator;
const mapRows=(raw,field)=>new Map(JSON.parse(raw)[field].map(row=>[row.slice(0,3).join(','),row]));
const exactBanks=r=>keys(r,bankNames)&&bankNames.every(k=>r[k]===true);
const inputKeys=['prior','paving','next','plan','warm','cold','seal','before'];
const checked=(ok,reason)=>{if(!ok)throw Error(reason);};

function installedProof(w,c,scope,pins,seal,pavers,portal,anchor,inward) {
 const meta=(r,mode)=>r?.mode===mode&&tuple(r.scope,scope)&&r.seal===pins.seal&&r.version===seal.version&&
  r.devGameplayOnly===true&&r.ordinaryProof===false&&r.newPaving===false&&!r.failure&&same(r.errors,[])&&
  r.pins?.prior===pins.prior&&r.pins.paving===pins.paving&&r.pins.next===pins.next&&r.pins.plan===pins.plan&&
  r.checks?.sealedStockPage===true&&r.checks.world?.seed===scope.seed&&r.checks.world?.generator===scope.generator;
 checked(meta(w,'warm')&&meta(c,'cold'),'wrong-installed-qa-layout');
 const {inbound,outbound,afterSave}=w.checks;
 checked(w.checks.settingsSave==='World edits verified and saved'&&c.checks.originClosed==='ECONNREFUSED'&&
  c.checks.stoppedOriginCold===true&&same(afterSave,c.checks.boot),'missing-verified-save-cold');
 checked(afterSave.roadOwners===pavers&&afterSave.roadLive===pavers&&exactBanks(afterSave.exactBanks)&&
  exactBanks(afterSave.exactPrimary)&&same(afterSave.receiptOrIndexKeys,[]),'different-installed-owners');
 checked(afterSave.outsideDoor?.length===2&&afterSave.outsideDoor.every((row,i)=>
  same(row.slice(0,3),[portal[0],portal[1]+i,portal[2]])&&row[4]?.open===true),'different-installed-entry');
 const leg=leg=>{
  const rows=leg?.completed;
  checked(Array.isArray(rows)&&rows.length>=2&&rows.length<=64&&rows.every(({point,reached:r})=>
   Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)&&r?.onGround===true&&r.creative===false&&
   r.seed===scope.seed&&Math.abs(r.feet-point[1])<.05&&Math.hypot(r.x-point[0],r.z-point[2])<.17),'invalid-grounded-qa-walk');
  return rows.map(row=>row.reached);
 };
 const inLeg=leg(inbound),outLeg=leg(outbound);
 const nearRoad=p=>Math.floor(p.x)===anchor[0]&&Math.floor(p.z)===anchor[2];
 const inside=p=>((p.x-portal[0]-.5)*inward[0]+(p.z-portal[2]-.5)*inward[1])>.91;
 checked(nearRoad(inLeg[0])&&inside(inLeg.at(-1))&&inside(outLeg[0])&&nearRoad(outLeg.at(-1)),'walk-does-not-cross-exact-entry');
}

/** Validate pending-original evidence only. expectedQaSha256 must come from
 * the reviewing owner, not from the candidate packet. This is deliberately
 * incompatible with production/fixture receipt readers; no catalog lookup
 * or write, and no authority-bearing result. */
export async function checkPendingRetainedQa({packetBytes,expectedQaSha256,readArtifact}={}){
 const outcomes=[];
 const later=()=>({state:'needs-evidence',verifiedSiteCount:outcomes.length,...resultBase,sites:outcomes});
 try {
  checked(Buffer.isBuffer(packetBytes)&&packetBytes.length<256*1024&&digest(expectedQaSha256)&&
   sha(packetBytes)===expectedQaSha256&&typeof readArtifact==='function','wrong-owner-qa-pin');
  const packet=JSON.parse(packetBytes),candidate=packet?.candidate;
  checked(keys(packet,['schema','candidate','sites'])&&packet.schema===schema&&
   keys(candidate,['id','biome','classification','sourceVersion','contractSha256','contractArtifactSha256'])&&
   typeof candidate.id==='string'&&['village','town','city'].includes(candidate.classification)&&
   [candidate.sourceVersion,candidate.contractSha256,candidate.contractArtifactSha256].every(digest)&&
   Array.isArray(packet.sites)&&packet.sites.length<=4,'unknown-pending-qa-layout');
  const load=async pin=>{
   const data=await readArtifact(pin);
   if(data==null)return null;
   const bytes=Buffer.from(data);
   checked(bytes.length<=8*1024*1024&&sha(bytes)===pin,'changed-or-foreign-qa-artifact');
   return bytes;
  };
  const [authored,contractBytes]=await Promise.all([load(candidate.sourceVersion),load(candidate.contractArtifactSha256)]);
  if(!authored||!contractBytes)return later();
  const source=JSON.parse(authored), rows=JSON.parse(contractBytes).results;
  const found=rows?.filter(r=>r.canonicalId===candidate.id&&r.sourceVersion===candidate.sourceVersion&&r.biome===candidate.biome);
  checked(source.id===candidate.id&&source.biome===candidate.biome&&found?.length===1&&found[0].placement&&
    sha(JSON.stringify(found[0].placement))===candidate.contractSha256,'different-exact-source-contract');
  const contract=found[0].placement, seen=new Set(), stageSeen=new Set();
  for(const entry of packet.sites){
   const {scope,pose,pins}=entry??{};
   checked(keys(entry,['scope','pose','pins'])&&keys(scope,['site','seed','generator'])&&Number.isSafeInteger(scope.seed)&&
    scope.site.split(':')[2]===String(scope.seed)&&settlementClassForSite(scope.site)===candidate.classification&&
    /^mythwrought-world-ascension-v[1-9]\d*$/.test(scope.generator??'')&&
    keys(pose,['origin','turns'])&&pos(pose.origin)&&contract.orientations?.includes(pose.turns)&&
    keys(pins,inputKeys)&&inputKeys.every(k=>digest(pins[k])),'different-pending-site-scope');
   if(seen.has(scope.site))continue;
   checked(!stageSeen.has(pins.next),'stage-reused-in-other-site');
   const datas=await Promise.all(['prior','paving','next','plan','warm','cold','seal'].map(k=>load(pins[k])));
   if(datas.some(x=>x===null))continue;
      const [prior,paving,next,planBytes,warm,cold,sealBytes]=datas.map(String);
   const seal=JSON.parse(sealBytes);
   checked(keys(seal,['version','assets'])&&typeof seal.version==='string'&&/^\d{8}-v\d+$/.test(seal.version)&&
    seal.assets&&Object.values(seal.assets).every(digest)&&sealedShellPaths.every(path=>digest(seal.assets[path])),
    'invalid-sealed-stock-manifest');
   const installedWarm=JSON.parse(warm),installedCold=JSON.parse(cold);
   checked(installedWarm?.mode==='warm'&&installedCold?.mode==='cold','wrong-installed-qa-layout');
   checked(installedWarm.seal===pins.seal&&installedCold?.seal===pins.seal&&
    installedWarm.version===seal.version&&installedCold.version===seal.version,'different-sealed-stock-build');
   const shell=await Promise.all(sealedShellPaths.map(path=>load(seal.assets[path])));
   if(shell.some(x=>x===null))continue;
   checked(consecutiveVillageRoadStages(prior,paving,scope),'not-real-predecessor-pair');
   const road=openVillagePlacementStage(paving,scope).stage, stage=openVillagePlacementStage(next,scope).stage;
   const plan=JSON.parse(planBytes),plot=stage?.plots[0];
   checked(keys(stage?.before,bankNames)&&keys(stage.staged,bankNames)&&same(Object.keys(stage.before).toSorted(),sortedBankNames)&&
    stage.plots.length===1&&!stage.road&&!stage.service&&!stage.extension&&plot.canonicalId===candidate.id&&plot.sourceVersion===candidate.sourceVersion&&
    same(plot.origin,pose.origin)&&plot.turns===pose.turns&&same(stage.before,road.staged)&&
    plan.kind==='mythwrought.settlement-prestige.v1'&&tuple(plan.scope,scope)&&same(plan.pose,pose)&&
    plan.original?.canonicalId===candidate.id&&plan.original.sourceVersion===candidate.sourceVersion&&plan.road===null&&
    plan.beforeSha256===pins.before&&sha(JSON.stringify(stage.before))===pins.before,'different-stage-plan-original');
   const rb=mapRows(stage.before.pack2[0],'cells'),ra=mapRows(stage.staged.pack2[0],'cells');
   const bb=mapRows(stage.before.base[0],'edits'),ba=mapRows(stage.staged.base[0],'edits');
   const pavingId=VILLAGE_ROAD_PAVING_ID;
   checked(road.road.length>0&&road.road.every(({at,state})=>{
    const k=at.join(','),p=rb.get(k);return p?.[3]===pavingId&&same(p[4],state)&&same(p,ra.get(k))&&bb.get(k)?.[3]===0&&ba.get(k)?.[3]===0;
   })&&![...ra].some(([k,r])=>r[3]===pavingId&&!same(r,rb.get(k))),'changed-retained-road');
   const n=['north','east','south','west'][pose.turns], doors=contract.entrances?.filter(e=>e.road===true);
   checked(doors?.length===1&&doors[0].facing==='north'&&pos(doors[0].at),'unsupported-authored-qa-entry');
   const portal=housePositions({original:source},{...pose,entrances:[{facing:n}]}).at(doors[0].at);
   const anchor=plan.approaches?.[0]?.at(-1);
   checked(pos(anchor)&&road.road.some(({at})=>at[0]===anchor[0]&&at[2]===anchor[2]&&[0,1].includes(anchor[1]-at[1])),
    'approach-not-anchored-to-existing-road');
   installedProof(installedWarm,installedCold,scope,pins,seal,road.road.length,portal,anchor,
     [[0,1],[-1,0],[0,-1],[1,0]][pose.turns]);
   seen.add(scope.site);stageSeen.add(pins.next);
   outcomes.push({site:scope.site,scope,placement: pins.next,plan:pins.plan,pavers:road.road.length,
    state:'same-scope-stock-gameplay-save-cold-qa',qaOnly:true});
  }
  return outcomes.length<2?later():{state:'qa-evidence-complete',verifiedSiteCount:outcomes.length,...resultBase,sites:outcomes};
 }catch(e){return {state:'refused',reason:e.message,...resultBase,verifiedSiteCount:0,sites:[]};}
}
