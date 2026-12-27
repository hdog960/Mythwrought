import fs from 'node:fs';import assert from 'node:assert/strict';import {execFileSync} from 'node:child_process';import {createHash} from 'node:crypto';import {gunzipSync} from 'node:zlib';
import {buildStageCacheManifest} from './work/scripts/ci/build-stage-cache-manifest.mjs';
import {nativeOwnerGeometry} from './work/tools/civilization/prestige-owner-claims.mjs';
import {verifyMaterialWorkshopNative} from './work/tools/civilization/material-workshop-native.mjs';
import {materialWorkshopForPlot} from './work/src/civilization/original-material-workshops.mjs';
import {deliveryStockForPolicy} from './work/src/age-of-discovery/commerce-settlement.mjs';
import {openVillagePlacementStage} from './work/src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),h=v=>sha(JSON.stringify(v)),read=f=>fs.readFileSync(f),doc=f=>JSON.parse(read(f));
const base=process.argv[2]??'../Yard619/Root619',canonical='6259df93b0fae120c61ab4628d92058ee482ad17';
const git=(...a)=>execFileSync('git',['-C','work',...a],{encoding:'utf8'}).trim();assert.equal(git('rev-parse','HEAD'),canonical);assert.equal(git('status','--porcelain'),'');
const manifest=read('work/nonblock-stage-assets.json'),regen=await buildStageCacheManifest('work');assert.deepEqual(JSON.parse(manifest),regen);
const production=read('work/assets/civilization/ordinary-desert-production/production-approvals.json.gz'),official=JSON.parse(gunzipSync(production)).admissions;assert.equal(official.length,622);
const record={canonical,official:622,queueReference:1205,authority:'User-supplied Root GO and reservations, no independent live queue reading',queueSha256:'ae9d0324880d5f3bfbc1d426fbb64bb5d874ff8615e16f81631927f89bcb0cdd',proposalSha256:'4ddcdffc853847181a3d4e0e803ec5eb2635f698ceebb7db72df12814d84f0f7',manifestSha256:sha(manifest),regeneratedOrderSha256:sha(JSON.stringify(regen,null,2)+'\n'),identicalBaseAssetMap:true,baseAssets:Object.keys(regen.assets).length,approvalsSha256:sha(production),grants:[]};
for (const [folder,id,site,origin,pin,count,geom] of [
 ['carp01','r3a:carpenter:snow:small:1','civ:surface-v1:27051:-16:14',[-11864,9,11118],'706be256b6da4766f1d54c3b3b348ee529a4692191a2f7736f7f7c3c8f822cbc',48,'3ca84e6e1bf0b0ab9746f1bef112efcca8c7a022c3cce6dcbe5bcccb5ae89454'],
 ['mine02','r3a:mining-workshop:snow:small:2','civ:surface-v1:27051:-17:19',[-12797,9,14945],'590c5a93df05a757ddc2b37e1188ab82581b0d1428dfa5e56ca42355de54a357',56,'dd697d5757470a05be5f7dd70b831497712e59c5d9a03887aa7e9a682435bc80']]){
 const b=f=>read(base+'/'+folder+'/'+f+'.json'),d=f=>JSON.parse(b(f)),res=d('reservation'),w=d('worker'),n=d('native'),pair=d('pair');
 const v=verifyMaterialWorkshopNative(b('native'),b('pair')),row=materialWorkshopForPlot(v.plot),{stage}=openVillagePlacementStage(pair.paving,v.scope);
 assert(!official.some(r=>r.canonicalId===id));assert.deepEqual([v.scope.site,v.scope.seed,v.plot.canonicalId,v.plot.origin,v.plot.turns,v.pairSha256],[site,27051,id,origin,0,pin]);
 assert.equal(sha(b('original-source')),row.sourceVersion);assert.equal(sha(b('contract')),row.placementContractSha256);assert.deepEqual(row,d('role'));assert.deepEqual(deliveryStockForPolicy(row.stockPolicyRevision),w.worker.supply);
 const g=nativeOwnerGeometry(pair,d('contract'),n.results[0].accepted.institutionRoad.course);assert.deepEqual(g,res.geometry);assert.deepEqual(g,w.owner);assert.deepEqual(stage.road.map(r=>r.at),res.pavers);assert.equal(stage.road.length,3);assert.equal(g.road.length,5);
 const wide=res.expandedAccess;assert.deepEqual({...wide,road:g.road},g);assert.deepEqual(wide.road.slice(0,5),g.road);assert.equal(wide.road.length,count);
 const access=new Set([...g.road,...w.street.orderedCourse,w.street.gate,...w.customer.fullStreetWalk.points,...w.customer.walk,...w.worker.route,w.worker.publicCell,...w.worker.fixtures.map(t=>t.point),...w.customer.stockVisits.walk,...w.customer.stockVisits.exterior.map(t=>t.point),...w.camera.views.map(t=>t.at)].map(([x,,z])=>Math.floor(x)+','+Math.floor(z)));
 assert.deepEqual(access,new Set(wide.road.map(([x,,z])=>x+','+z)));
 assert.equal(h([JSON.stringify([g.owner,g.version,g.seed,g.origin]),g.site,g.dimensions,g.turns,wide.road,g.placementSha256,g.pavingSha256]),geom);
 assert.deepEqual([v.nativeSha256,sha(b('worker')),geom],[res.nativeSha256,res.workerSha256,res.expandedGeometrySha256]);
 record.grants.push({folder,id,site,origin,version:g.version,contractSha256:row.placementContractSha256,nativeSha256:v.nativeSha256,pairSha256:pin,workerSha256:sha(b('worker')),reservationSha256:sha(b('reservation')),accessColumns:count,expandedGeometrySha256:geom,street:g.road,pavers:res.pavers,placementSha256:g.placementSha256,pavingSha256:g.pavingSha256,ware:res.ware})
}
console.log(JSON.stringify(record,null,2));
