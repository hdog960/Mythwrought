import {createHash} from 'node:crypto';
import {isDeepStrictEqual as same} from 'node:util';
import {openRetainedStageForReview} from './pending-retained-road-qa.mjs';
import {openVillagePlacementStage,villageExtensionPlacementOutcome,villagePlacementReceiptReference} from '../../src/civilization/placement-stage.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'), j=x=>sha(JSON.stringify(x));
const pin=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const exact=(o,keys)=>o&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const require=(condition,reason)=>{if(!condition)throw Error(reason);};
const required=['nativePacket','prior','paving','next','plan','source','intrinsic','extension','warm','cold','proposal','seal','runner'];
const noAuthority={ordinaryProof:false,placementAuthority:false,roleAuthority:false,catalogAuthority:false,verifiedSites:0};
const hashBanks=x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,j(v)]));

/** Only validates held role-neutral stock-run output. No writer, receipt mint, runtime switch or approval. */
export async function verifyInstalledRetainedReview({packetBytes,expectedPacketSha256,readArtifact}={}) {
 try {
  require(Buffer.isBuffer(packetBytes)&&packetBytes.length<32768&&pin(expectedPacketSha256)&&
    sha(packetBytes)===expectedPacketSha256&&typeof readArtifact==='function','wrong-installed-review-pin');
  const packet=JSON.parse(packetBytes),{pins}=packet;
  require(exact(packet,['schema','evidenceKind','pins'])&&packet.schema==='mythwrought.installed-retained-road-review.v1'&&
    packet.evidenceKind==='role-neutral-dev-installed'&&exact(pins,required)&&required.every(k=>pin(pins[k]))&&
    new Set(Object.values(pins)).size===required.length,'invalid-installed-review-layout');
  const all=Object.fromEntries(await Promise.all(required.map(async key=>{
    const raw=await readArtifact(pins[key]);
    if(raw==null)return [key,null];
    require(raw instanceof Uint8Array&&raw.byteLength<8*1024*1024,'invalid-installed-review-artifact');
    const b=Buffer.from(raw);
    require(sha(b)===pins[key],'changed-installed-review-artifact');
    return [key,b];
  })));
  const missing=required.filter(k=>all[k]===null);
  if(missing.length)return {state:'needs-installed-evidence',...noAuthority,missing};
  const n=JSON.parse(all.nativePacket);
  require(['prior','paving','next','plan','source','intrinsic'].every(k=>n.pins?.[k]===pins[k]),'different-native-review-pins');
  const native=await openRetainedStageForReview({packetBytes:all.nativePacket,expectedPacketSha256:pins.nativePacket,
    readArtifact:id=>all[required.find(k=>pins[k]===id)]});
  require(native.state==='native-stage-ready-for-review','unverified-native-stage-chain');
  const {scope,pose}=native, {id:canonicalId,sourceVersion,contractSha256}=native.subject;
  const original={canonicalId,sourceVersion}, expectedPlot={...original,...pose};
  const road=openVillagePlacementStage(String(all.paving),scope).stage, next=openVillagePlacementStage(String(all.next),scope).stage;
  const extension=openVillagePlacementStage(String(all.extension),scope).stage;
  require(extension?.extension&&!extension.road&&!extension.service&&
    same(extension.plots,[...road.plots,expectedPlot])&&same(extension.before,road.staged)&&
    same(extension.staged,next.staged),'different-native-extension-transfer');
  const reference=villagePlacementReceiptReference(scope,pins.extension,'extension',extension.extension);
  const outcome=villageExtensionPlacementOutcome(reference,String(all.extension));
  const pair=[pins.prior,pins.paving], before=hashBanks(extension.before), after=hashBanks(extension.staged);
  const proposal=JSON.parse(all.proposal), seal=JSON.parse(all.seal);
  require(proposal.approved===false&&same(proposal.scope,scope)&&same(proposal.original,original)&&same(proposal.pose,pose)&&
    proposal.extension===extension.extension&&proposal.footprintContractSha256===contractSha256&&
    proposal.record?.sha256===pins.extension&&proposal.nativePlanSha256===pins.plan&&same(proposal.beforeRoster,road.plots)&&
    same(proposal.beforeOwners,before)&&same(proposal.stagedOwners,after)&&same(proposal.retainedPavers,{count:road.road.length,sha256:j(road.road),introduced:0})&&
    same(proposal.expected?.revisions,[1,2,3])&&proposal.expected.extensionReference===reference&&
    proposal.expected.placementReference===villagePlacementReceiptReference(scope,pins.prior)&&
    proposal.expected.pavingReference===villagePlacementReceiptReference(scope,pins.paving,'road')&&
    typeof outcome==='string'&&proposal.expected.outcomeSha256===sha(outcome),'different-reviewed-extension-binding');
  require(/^\d{8}-v\d+$/.test(seal.version??'')&&['./','./src/main.mjs','./src/civilization/service-placement.mjs',
    './src/civilization/placement-save-repair.mjs','./sw-m5.js'].every(k=>pin(seal.assets?.[k])),'invalid-installed-seal');
  const warm=JSON.parse(all.warm),cold=JSON.parse(all.cold);
  const okay=(x,mode)=>x.mode===mode&&x.ok===true&&same(x.errors,[])&&x.roleGrants===false&&same(x.scope,scope)&&
    same(x.pair,pair)&&x.sourceSeal===pins.seal&&x.extensionSha===pins.extension&&x.proposalSha===pins.proposal&&x.planSha===pins.plan&&
    x.opened?.profile?.seed===scope.seed&&x.opened.profile.generator===scope.generator&&
    same(x.opened.site,{...scope,isolated:true});
  require(okay(warm,'warm')&&okay(cold,'cold'),'foreign-or-active-role-installed-report');
  require(warm.normalSettingsSave==='World edits verified and saved'&&cold.originClosed==='ECONNREFUSED'&&
    cold.fromServiceWorker===true&&!Object.hasOwn(cold,'applied'),'no-normal-save-or-origin-dead-reopen');
  require(warm.applied?.state==='finalized'&&warm.applied.revision===3&&warm.applied.road===road.road.length&&
    warm.applied.verifiedBeforeOwners===6&&warm.applied.verifiedAfterOwners===6,'unverified-install-owner-transfer');
  const state=x=>x?.revision===3&&x.replayed===true&&x.journalRevision===3&&same(x.rev,[1,2])&&
    same(x.index,pair)&&same(x.pair,pair)&&x.route===reference&&same(x.plots,extension.plots)&&
    x.roadIndexMatches===true&&x.retained===road.road.length&&same(x.owners,after);
  require([warm.preSave,warm.afterSave,cold.preSave].every(state)&&same(warm.afterSave,warm.preSave)&&
    same(cold.preSave,warm.afterSave),'different-installed-revision-or-owners');
  const {portal,anchor}=native.proposed;
  const cells=new Map(JSON.parse(extension.staged.pack2[0]).cells.map(row=>[row.slice(0,3).join(','),row]));
  const door=[portal,[portal[0],portal[1]+1,portal[2]]].map(at=>cells.get(at.join(',')));
  require(door.every(r=>Number.isInteger(r?.[3])&&r[4]?.open===true)&&same(warm.house?.entrance,door.map(r=>r[3]))&&
    same(cold.house,warm.house),'different-installed-entry');
  const leg=x=>{
    const rows=x?.completed;
    require(Array.isArray(rows)&&rows.length>=2&&rows.length<=64&&rows.every(({point:p,reached:r})=>
      Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)&&r?.onGround===true&&r.creative===false&&r.seed===scope.seed&&
      Math.abs(r.feet-p[1])<.05&&Math.hypot(r.x-p[0],r.z-p[2])<.17),'invalid-grounded-route');
    require(rows.every(({point:p},i)=>!i||Math.abs(p[1]-rows[i-1].point[1])<=1.01&&
      Math.hypot(p[0]-rows[i-1].point[0],p[2]-rows[i-1].point[2])<=1.46),'discontinuous-grounded-route');
    return rows;
  };
  const inbound=leg(warm.inbound),outbound=leg(warm.outbound);
  require(same(inbound.map(x=>x.point),outbound.map(x=>x.point).toReversed()),'different-reverse-course');
  const atRoad=({reached:r})=>Math.floor(r.x)===anchor[0]&&Math.floor(r.z)===anchor[2];
  const inward=[[0,1],[-1,0],[0,-1],[1,0]][pose.turns];
  const inside=({reached:r})=>(r.x-portal[0]-.5)*inward[0]+(r.z-portal[2]-.5)*inward[1]>.91;
  const doorway=({reached:r})=>Math.floor(r.x)===portal[0]&&Math.floor(r.z)===portal[2]&&Math.abs(r.feet-portal[1])<.05;
  require(inbound.some(doorway)&&outbound.some(doorway)&&atRoad(inbound[0])&&inside(inbound.at(-1))&&inside(outbound[0])&&atRoad(outbound.at(-1)),
    'walk-does-not-cross-exact-entry');
  return {state:'retained-installed-evidence-ready-for-review',...noAuthority,scope,original,pose,revisions:[1,2,3],
    pavers:road.road.length,walk:{inbound:inbound.length,outbound:outbound.length},beforeOwners:before,afterOwners:after,
    release:seal.version,reportedStoppedOrigin:true,normalSettingsSave:true,reviewInputSha256:expectedPacketSha256};
 }catch(e){return {state:'refused',...noAuthority,reason:e.message};}
}
