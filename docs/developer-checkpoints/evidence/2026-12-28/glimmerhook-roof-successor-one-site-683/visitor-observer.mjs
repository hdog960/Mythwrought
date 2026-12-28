// Stock play only. Observations remain candidates for independent image review.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {aimStockVoxel} from './aetherwilds-stock-walk.mjs';
import {measureOwnedCanvas,verifyCanvasRasterGeometry,verifyCapturedCanvasRaster,verifyCaptureWitness} from './civ-owned-canvas-raster.mjs';
import {sourceVisualOccupancy,visualFrameHandoff} from './civ-prestige-visual-handoff.mjs';
import {projectSourceEnvelopeBounds,requireFullSourceEnvelope,requireFullSourceComposition} from '../../tools/civilization/source-composition-screen.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),same=assert.deepStrictEqual;
function png(raw){
  assert(raw.length>1000&&raw.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
  return sha(raw);
}
// A navigator online flag is diagnostic, not evidence of a network-backed load.
// Bind the actual same-document SW response and current scoped lease; cold also
// requires the stopped origin independently observed by the stock runner.
export function verifyLodgeDocumentNetwork(boot,observed,expected){
 assert(boot&&observed&&expected&&['warm','cold'].includes(expected.phase),'Missing typed document network evidence');
 assert.match(expected.origin,/^http:\/\/127\.0\.0\.1:\d+$/);assert.match(expected.documentSha256,/^[a-f0-9]{64}$/);
 same([boot.phase,boot.contextOfflineRequested,boot.url,boot.status,boot.serviceWorker,boot.documentSha256],[expected.phase,true,expected.origin+'/?alpha-preview',200,true,expected.documentSha256]);
 if(expected.phase==='cold')assert.equal(boot.originClosed,'ECONNREFUSED');else assert.equal(boot.originClosed,null);
 assert.equal(typeof observed.navigatorOnline,'boolean','Missing measured navigator state');assert.equal(observed.lease,true,'Actual save lease lost');
 same([observed.profileSeed,observed.profileGenerator],[expected.scope.seed,expected.scope.generator]);
 return true;
}
export function checkReadback(path,observed,network){
  const {rows,air,summary}=path;
  const cells=sourceVisualOccupancy(rows,observed.ids);
  assert(cells.ok,'Original occupancy changed');
  same(observed.openings,air.map(()=>0));
  same(observed.fixtures,summary.fixtures.map(f=>f.asset==='live:wood'?[4]:[172,'pack4:059',0]));
  same(observed.faults,[]);
  if(network){verifyLodgeDocumentNetwork(network.boot,observed,network.expected);return {cells,idsSha256:sha(JSON.stringify(observed.ids)),openings:observed.openings,fixtures:observed.fixtures,lease:true};}
  assert(observed.offline===true&&observed.lease===true,'Legacy offline/lease witness required');
  return {cells,idsSha256:sha(JSON.stringify(observed.ids)),openings:observed.openings,fixtures:observed.fixtures,offline:true,lease:true};
}
export async function readLodge(page,path,network,record){
  const result=await page.evaluate(({rows,air,fixtures})=>{
    const t=window.__mythwroughtTest;
    return {ids:rows.map(r=>r.manual?t.manual14Block(...r.at)?.numericId:t.block(...r.at)),
      openings:air.map(p=>t.block(...p)),fixtures:fixtures.map(f=>{
        if(f.asset==='live:wood')return [t.block(...f.point)];
        const x=t.manual14Block(...f.point);return [x?.numericId,x?.asset,x?.orientation];
      }),faults:t.gpuUploadFaults(),offline:!navigator.onLine,navigatorOnline:navigator.onLine,lease:t.ordinarySettlementStatus().saveLease===true,profileSeed:t.fourBiomeProfile()?.seed,profileGenerator:t.fourBiomeProfile()?.generator};
  },{rows:path.rows,air:path.air,fixtures:path.summary.fixtures});
  if(network){assert(typeof record==='function');record({boot:network.boot,observed:{navigatorOnline:result.navigatorOnline,lease:result.lease,profileSeed:result.profileSeed,profileGenerator:result.profileGenerator}});}
  return checkReadback(path,result,network);
}
function grounded(p,at){
  assert(p.onGround===true&&p.creative===false&&Math.abs(p.feet-at[1])<=.025&&Math.hypot(p.x-at[0],p.z-at[2])<=.18);
}
export async function roomPhoto(page,out,room,point,i){
  await aimStockVoxel(page,room.target);
  await page.waitForTimeout(500);
  const capture=async()=>page.evaluate(()=>{const t=window.__mythwroughtTest;
    return {pose:t.m5ObservedPose(),faults:t.gpuUploadFaults(),frame:Number(document.querySelector('#scene').dataset.renderedFrames)};});
  const before=await capture();grounded(before.pose,point);same(before.faults,[]);
  const file='room-'+i+'.png',imageSha256=png(await page.screenshot({path:join(out,file)}));
  const after=await capture();grounded(after.pose,point);same(after.faults,[]);
  return {room,file,imageSha256,before,after};
}
export function strictFrame(path,view,frame,priorFrame){
  const witness=visualFrameHandoff(path.rows,frame,{target:view.target,priorFrame});
  assert(witness.ready&&witness.offscreen.length===0&&witness.ineligible.length===0,'Incomplete full-source draw');
  same(witness.expected,path.summary.physicalOwners);
  const [x,y,z]=view.seat;grounded(frame.pose,[x+.5,y,z+.5]);
  assert.equal(frame.camera.aspect,596/369);
  const compositionEnvelope=projectSourceEnvelopeBounds(path.rows,frame.camera);
  requireFullSourceEnvelope({compositionEnvelope});
  requireFullSourceComposition({...view,sight:compositionEnvelope});
  return {witness,compositionEnvelope};
}
// Capture outside the measured walk. No movement shortcuts or renderer overrides.
export async function wholeLodge(page,out,path,camera,healthCheck){assert(typeof healthCheck==="function","Actual canonical health callback required");
  const captures=[];
  for(const [i,view] of camera.views.entries()){await healthCheck("view-before-"+i);
    await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
    try{
      const sample=()=>page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
      const priorFrame=(await sample())?.frame??0;
      await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAt(...target.map(n=>n-.5));},view);
      const held=[];let last=priorFrame,issue;
      const wait=async count=>{
        const deadline=Date.now()+30000;
        while(Date.now()<deadline){
          const frame=await sample();
          if(frame&&frame.frame>last&&frame.frame>priorFrame+8){
            last=frame.frame;
            try{strictFrame(path,view,frame,priorFrame);held.push(frame);}
            catch(e){issue=e;if(count===5)throw e;held.length=0;}
            if(held.length>=count)return;
          }
          await page.waitForTimeout(100);
        }
        throw issue??Error('Strict frame deadline exceeded');
      };
      await wait(4);await healthCheck("view-ready-"+i,view.seat);
      const locator=page.locator('#scene'),size=await locator.evaluate(c=>[c.width,c.height]);same(size,[596,369]);const plannedDrawing={width:size[0],height:size[1]};
      const beforeLocator=await locator.boundingBox(),before=await page.evaluate(measureOwnedCanvas);verifyCanvasRasterGeometry(before,beforeLocator,plannedDrawing);
      const file='whole-'+i+'.png',image=await locator.screenshot({path:join(out,file),scale:'css'}),imageSha256=png(image);
      const after=await page.evaluate(measureOwnedCanvas),afterLocator=await locator.boundingBox(),raster=verifyCapturedCanvasRaster(image,before,after,beforeLocator,afterLocator,plannedDrawing);
      const frameValid=f=>strictFrame(path,view,f,priorFrame).witness;
      verifyCaptureWitness({before:before.witness,after:after.witness,last:held.at(-1),priorFrame,plannedDrawing,countable:path.summary.physicalOwners,seat:view.seat,frameValid});
      await wait(5);await healthCheck("view-after-"+i,view.seat);
      same(await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults()),[]);
      captures.push({file,imageSha256,view,priorFrame,held,size,before,after,beforeLocator,afterLocator,raster});
    }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
  }
  return captures;
}
export function checkTrips(report,route){
  for(const [trip,points] of [[report.inward,route],[report.outward,route.toReversed()]]){
    assert(!trip.blocked);same(trip.completed.map(c=>c.point),points);
    for(const c of trip.completed){grounded(c.reached,c.point);assert.equal(c.reached.seed,report.scope.seed);}
  }
}
export function finishLodge(out,launch,bundle,plan,pin,goPin){
  const raw=readFileSync(join(out,'report.json')),r=JSON.parse(raw),l=r.visitorLodge;
  const put=(name,bytes)=>writeFileSync(join(out,name),bytes,{flag:'wx'});
  assert(r.ok&&r.settingsSave==='World edits verified and saved'&&r.originClosed==='ECONNREFUSED');
  same(r.errors,[]);same(r.before,r.saved);same(r.saved,r.cold);same(r.scope,bundle.proof.scope);
  same([r.pairPin,r.manifestPin,r.plot,r.expected],[bundle.pins.pairSha256,plan.dependencies.manifestSha256,
    bundle.proof.plot,[bundle.geometry.placementSha256,bundle.geometry.pavingSha256]]);
  same([l.authorization.planSha256,l.authorization.goSha256],[pin,goPin]);
  const metadata=JSON.parse(launch);
  same([metadata.reportSha256,metadata.launcherSha256],[sha(raw),plan.dependencies.runnerSha256]);
  const route=bundle.proof.rooms.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
  same(r.route,route);checkTrips(r,route);
  same(r.ownerCoverage.hits.map(h=>h.key).sort(),plan.access.physicalOwners);
  assert(r.ownerCoverage.hits.every(h=>h.count>=4));
  const images={};
  function check(file,pin){const b=readFileSync(join(out,file));same(png(b),pin);images[file]=pin;return b;}
  for(const [file,pin] of [['front.png',r.front],['inside.png',r.inside],['returned.png',r.returnView],['cold.png',l.coldImage]])check(file,pin);
  same(l.rooms.map(x=>x.room),plan.access.rooms);
  for(const [i,x] of l.rooms.entries()){
    check('room-'+i+'.png',x.imageSha256);
    for(const step of [x.before,x.after]){grounded(step.pose,route[x.room.index]);same(step.faults,[]);}
  }
  same(l.whole.map(x=>x.view),plan.camera.views);
  for(const [i,c] of l.whole.entries()){
    const image=check('whole-'+i+'.png',c.imageSha256);same(c.size,[596,369]);
    let last=c.priorFrame;assert.equal(c.held.length,5);
    for(const f of c.held){assert(f.frame>last);last=f.frame;strictFrame(bundle.path,c.view,f,c.priorFrame);}
    if(bundle.pins.receivingHead||c.raster){const plannedDrawing={width:596,height:369},frameValid=f=>strictFrame(bundle.path,c.view,f,c.priorFrame).witness;
      same(verifyCapturedCanvasRaster(image,c.before,c.after,c.beforeLocator,c.afterLocator,plannedDrawing),c.raster);
      verifyCaptureWitness({before:c.before.witness,after:c.after.witness,last:c.held[3],priorFrame:c.priorFrame,plannedDrawing,countable:plan.access.physicalOwners,seat:c.view.seat,frameValid});
    }else same([image.readUInt32BE(16),image.readUInt32BE(20)],[596,369]);
  }
  same(r.before.lodge.cells,l.occupancy);
  if(bundle.pins.receivingHead){const manifestBytes=readFileSync('nonblock-stage-assets.json');same(sha(manifestBytes),plan.dependencies.manifestSha256);const documentSha256=JSON.parse(manifestBytes).assets['./'],origin=r.browserCustody.origin;
    same(r.lodgeNetworkReadbacks.map(x=>x.label),['warm-before','warm-after-visual','warm-after-save','cold-recovery']);same(r.lodgeNetworkBoots.map(x=>x.phase),['warm','cold']);
    for(const x of r.lodgeNetworkReadbacks){const phase=x.label==='cold-recovery'?'cold':'warm';same(x.boot,r.lodgeNetworkBoots.find(b=>b.phase===phase));verifyLodgeDocumentNetwork(x.boot,x.observed,{phase,origin,documentSha256,scope:r.scope});}
    assert(r.cold.lodge.lease===true&&r.originClosed==='ECONNREFUSED');
  }else assert(r.cold.lodge.offline);
  put('launch.json',launch);
  const result={schema:'lane07.visitor-candidate.v1',source:plan.source,role:'passive-public-access',workerFree:true,
    authorization:l.authorization,reportSha256:sha(raw),launchSha256:sha(launch),images,settingsSave:r.settingsSave,
    originClosed:r.originClosed,installed:true,imageReviewPending:true,jobReady:false,admitted:false,poolCredit:0};
  put('visitor-candidate.json',JSON.stringify(result,null,2)+'\n');return result;
}

