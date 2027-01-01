import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cases} from './grandoak-b1-pins.mjs';
import {bankFixtureVariant,bankSource} from '../../src/civilization/bank-source.mjs';
import {ordered} from '../../src/civilization/fitted-yard-source.mjs';
import {BLOCK,chunkWindow} from '../../src/voxel.mjs';
import {sectionChunkRadius,sectionWindow} from '../../src/depth.mjs';
import {resolveManualFivePackAsset} from '../../src/builder-assets/manual-five-pack.mjs';
import {stockCamera,sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {fullSourceEnvelope,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
import {verifyHealthNativePair} from './prestige-player-health-preflight.mjs';
import {ledgerSource} from '../../src/civilization/ordinary-ledger-clerk.mjs';
export const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),eq=assert.deepEqual;
export const canvas={width:1252,height:595,aspect:1252/595},viewport={width:1600,height:656};
export const pin=s=>{assert.match(s,/^[0-9a-f]{64}$/);assert(!/^0+$/.test(s));return s;};
export function exact(scope,plot){
 const c=Object.values(cases).find(s=>s.scope.site===scope.site);
 assert(c,'Outside the four nominations');eq(c.scope,scope);eq(c.plot,plot);
 const l=ledgerSource(plot);assert(l?.category==='bank'&&l.settlement==='town'&&l.placementSha256===c.contractSha256);
 return c;
}
export async function physical(c,b){
 const v=c.plot.sourceVersion;eq(hash(b),v);eq(b.id,c.plot.canonicalId);
 const cells=await ordered(b,v);eq(hash(cells),c.orderedSha256);
 const rows=cells.map((r,i)=>{
  const at=r.at.map((x,i)=>x+c.plot.origin[i]);
  if(r.asset==='builtin:wood')return {...r,at,id:BLOCK.WOOD,manual:false,pack:0};
  const x=resolveManualFivePackAsset(r.asset,{orientation:r.orientation==='none'?0:r.orientation,variant:r.variant==='unresolved'?bankFixtureVariant(bankSource(c.plot),b.voxels[i]):r.variant});
  return {...r,at,id:x.numericId,manual:[1,4].includes(x.sourcePack),pack:x.sourcePack,yaw:x.orientation,choice:x.variant};
 });
 eq(rows.length,b.voxels.length+1);eq(new Set(rows.map(x=>x.at.join())).size,rows.length);
 eq(sourceOwnerKeys(rows),c.owners);eq(rows.filter(x=>x.role==='roof').length,c.roof.rootedRoofCells);
 eq([c.roof.state,c.roof.payloadSha256,c.roof.unsupportedRoofCells],['verified',v,0]);
 return rows;
}
export function projection(c,rows,b){
 const [x,,z]=c.plot.origin,cx=x+b.extents.x/2,cz=z+b.extents.z/2;
 const angles=[],ground=new Set();
 const views=c.views.map(({seat,target},i)=>{
  const [u,y,w]=seat;assert(u<x||u>=x+b.extents.x||w<z||w>=z+b.extents.z);
  const {camera}=stockCamera(seat,target,canvas.aspect),envelope=projectSourceEnvelopeBounds(rows,camera);
  assert(fullSourceEnvelope(envelope),c.slot+' cropped '+i);
  const angle=Math.atan2(w+.5-cz,u+.5-cx);angles.push(angle);
  const [section]=sectionWindow(y+.01,false);
  const window=new Set(chunkWindow(u+.5,w+.5,sectionChunkRadius(0,section)).map(q=>q.cx+','+q.cz));
  const horizontal=c.owners.filter(k=>window.has(k.replace(/^sky:/,'').split(',').slice(0,2).join(',')));
  for(const k of horizontal)ground.add(k);
  return {seat,target,label:'broad-'+(i+1),envelope,horizontal};
 });
 const separation=Math.acos(Math.cos(angles[0]-angles[1]))*180/Math.PI;
 assert(separation>=60);eq([...ground].sort(),c.owners);
 return {views,separation,rows:rows.length,roof:c.roof.rootedRoofCells,rowsSha256:hash(rows),owners:c.owners,
  horizontalOnly:true,actualSelectionPending:true,actualGroundAndSightPending:true};
}
export const identity=(c,manifestSha256,pairSha256,nativeReportSha256)=>({scope:c.scope,plot:c.plot,sourceVersion:c.plot.sourceVersion,manifestSha256:pin(manifestSha256),pairSha256:pin(pairSha256),nativeReportSha256:pin(nativeReportSha256)});
export function checkNative(c,native,pair,pairSha256){
 assert(!native.dryRun&&!pair.dryRun&&!native.candidateOnly&&!pair.candidateOnly&&native.officialNative!==false&&pair.officialNative!==false);
 assert(native.ownerObservation&&native.bankProbe&&native.townBankProbe&&native.saveUnchanged===true&&native.productionQualified===false);
 eq(pairSha256,c.pairSha256,'Changed actual Grand Oak pair');
 const a=native.results[0].accepted;eq(a.ownerReview.state,'pending-root-reservation');
 eq([native.builderHead,native.builderTree],['adcdef7351e4c18a0129c50624cad4f7889e828b','37724a4ae58188243c8482dc97f36ba1cdc39b37']);
 const {scope,plot,contractSha256:placementContractSha256}=c;
 const result=verifyHealthNativePair({native,pair,scope,plot,pairSha256:pin(pairSha256),placementContractSha256});
 eq([result.placementSha256,result.pavedStageSha256],[c.placementSha256,c.pavingSha256],'Changed nominated placement or paving, return to Root');
 eq(a.institutionRoad.course,c.street);eq(a.publicApproachCourse.winner.course,c.publicCourse);
 const k=a.interiors.clerk;assert(k.outbound.ok&&k.returning.ok);
 return result;
}
export function validate(c,p,id,rows){
 eq(p.schema,'business1.bank-practical.v1');for(const [k,v] of Object.entries(id))eq(p[k],v);
 eq([p.coverageMode,p.canvasMode,p.canvas,p.viewport,p.aspect,p.rowsSha256,p.owners,p.uncovered],['complete-union','balanced-wide-v1',canvas,viewport,canvas.aspect,hash(rows),sourceOwnerKeys(rows),[]]);
 const adaptive=p.adaptivePolicy==='b1-source-bound-adaptive-union-v1';if(adaptive){eq([c.slot,c.plot.canonicalId,c.plot.sourceVersion,c.contractSha256],['02B','r2:bank:temperate:large:03','65c233aa302f7640372aa9a67f409136f9044320dac8418cbbbd06ae85af786b','164c84d0b2c54fb5047853c8f454de07ea88400e50dcd9e4e0965dc218f6cafb']);assert(c.adaptiveViews?.length===3&&p.ownerColumns?.length===c.maskCount&&hash(p.ownerColumns)===c.maskSha256&&new Set(p.ownerColumns).size===c.maskCount&&p.views.every(v=>p.ownerColumns.includes(v.seat[0]+','+v.seat[2])));}else assert(p.adaptivePolicy===undefined);const selected=adaptive?c.adaptiveViews:c.views;eq(p.views.length,adaptive?3:2);
 for(const [i,q]of p.views.entries()){
  eq([q.label,q.seat,q.target,q.kind],['broad-'+(i+1),selected[i].seat,selected[i].target,undefined]);
  assert(q.countable.length>0);eq(q.countable,q.visible.filter(k=>!q.ineligible.includes(k)));eq(q.visible,p.owners);
 }
 eq([...new Set(p.views.flatMap(v=>v.countable))].sort(),p.owners);
 return true;
}

