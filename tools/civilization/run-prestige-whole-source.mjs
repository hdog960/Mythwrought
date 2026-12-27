// Explicit visual-only entry for staged, single-plot qualification drivers.
// The driver retains its sealed shell, custody, mount, inventory and artifact checks.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {assertPrestigeQualificationLaunch,verifyPrestigeQualification} from '../../tests/helpers/civ-reviewed-offline-stage.mjs';
import {installPrestigeShell} from '../../tests/helpers/civ-prestige-install.mjs';
import {readOrdinaryPlacementReceipts} from '../../tests/helpers/civ-ordinary-service-ledger.mjs';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {assertShopTypedForegroundFrame} from './shop-warm-exterior-plan.mjs';
import {checkWholeSourceFrames} from './prestige-whole-source-residency.mjs';
import {preflightWholeSourceRunner,preloadWholeSource,readWholeSourceTerrain} from './prestige-whole-source-preflight.mjs';

const eq=assert.deepEqual,sha=b=>createHash('sha256').update(b).digest('hex');

function prepareSeat({seat:[x,y,z],index}){
  const t=window.__mythwroughtTest;
  if(document.hidden||document.getElementById('help').hidden||t.wholeSourcePreviewStatus().active)throw Error('Expected paused stock seat');
  t.teleportCave(x,y,z);
  t.aimAt(x+(index===0?1:-1),y+5,z-1);
}

// Reset the witness only after both exact residency gates. Settling frames never count.
async function settle({target,owners}){
  const t=window.__mythwroughtTest,scene=document.getElementById('scene');
  t.aimAt(...target.map(n=>n-.5));
  t.startCivVisualWitness();
  const prior=Number(scene.dataset.renderedFrames),start=performance.now();
  while(performance.now()-start<15000){
    await new Promise(requestAnimationFrame);
    const frame=t.civVisualWitnessFrame();
    if(frame&&frame.frame>prior+8&&owners.every(k=>frame.drawn.includes(k)))
      return {prior,frame,status:t.wholeSourcePreviewStatus()};
  }
  throw Error('Whole-source settle cutoff');
}

async function collectFresh({owners,limits}){
  const t=window.__mythwroughtTest,scene=document.getElementById('scene');
  const priorFrame=Number(scene.dataset.renderedFrames),start=performance.now(),frames=[],statuses=[];
  let prev=priorFrame;
  while(performance.now()-start<18000){
    await new Promise(requestAnimationFrame);
    const frame=t.civVisualWitnessFrame(),status=t.wholeSourcePreviewStatus();
    if(!status.active||status.failure||document.hidden||!document.getElementById('help').hidden)throw Error('Live preview interrupted');
    if(!frame||frame.frame<=prev)continue;
    const draw=owners.every(k=>frame.resident.includes(k)&&frame.drawn.includes(k)&&!frame.pending.includes(k));
    const ok=frame.frame>priorFrame+8&&draw&&status.measured&&status.budgetVerified&&status.residentBytes<=limits.residentBytes;
    if(!ok||prev+1!==frame.frame){frames.length=0;statuses.length=0;}
    prev=frame.frame;
    if(ok){frames.push(frame);statuses.push(status);}
    if(frames.length===4)return {ok:true,priorFrame,frames,statuses,status,css:[scene.clientWidth,scene.clientHeight],raster:[scene.width,scene.height]};
  }
  throw Error('Four fresh frames required');
}

async function restore(){
  const t=window.__mythwroughtTest;
  try{
    let end;
    try{end=t.wholeSourcePreviewStatus();}finally{t.endWholeSourcePreview();}
    const immediate=t.wholeSourcePreviewStatus();
    if(end.active&&!document.hidden){await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);}
    return {...t.wholeSourcePreviewStatus(),end,immediate,frame:t.civVisualWitnessFrame(),faults:t.gpuUploadFaults()};
  }finally{t.stopCivVisualWitness();}
}

function actual(c,frame,status){
  const {pose:p}=frame,[x,y,z]=c.seat;
  assert(p.onGround&&!p.creative&&Math.hypot(p.x-x-.5,p.z-z-.5)<.025&&Math.abs(p.feet-y)<.025);
  eq([status.scope,status.plot,status.sourceOwners,status.manifestSha256,status.pairSha256,status.sourceVersion,status.limits],
    [c.scope,c.plot,c.owners,c.manifestSha256,c.pairSha256,c.plot.sourceVersion,c.limits]);
  eq(status.allowed,c.allowed);eq([...frame.wanted].sort(),c.allowed);eq([...frame.resident].sort(),c.allowed);eq(frame.pending,[]);
  assert(status.active&&!status.failure&&status.measured&&status.budgetVerified&&status.stagedBytes===0&&
    status.residentOwners===c.allowed.length&&status.residentByteLimit===c.limits.residentBytes&&
    Number.isSafeInteger(status.residentBytes)&&status.residentBytes>0&&Number.isSafeInteger(status.peakBytes)&&
    status.residentBytes<=status.peakBytes&&status.peakBytes<=c.limits.residentBytes,'Incomplete measured residency');
}

export async function runWholeSourceQualification({optIn,visualOnly,input,dispatch,driver}){
  assert(optIn===true&&visualOnly===true,'Explicit visual-only qualification required');
  assertPrestigeQualificationLaunch();
  for(const key of ['shell','mount','inventory','guard','menu','checkpoint','close'])
    assert.equal(typeof driver[key],'function','Missing runner dependency '+key);
  const {receipt,seats,dispatch:checked}=preflightWholeSourceRunner(input,dispatch);
  for(const name of ['run-prestige-whole-source.mjs','prestige-whole-source-preflight.mjs'])
    eq(checked.pins['tools/civilization/'+name],sha(readFileSync(new URL(name,import.meta.url))),'Unbound receiver or runner');
  const {raw,pins}=input,{plan}=JSON.parse(raw.candidate).check,{scope,plot,owners,foregroundProof:f,viewport}=plan;
  const pairBytes=Buffer.from(raw.pair).toString(),{placement,paving}=JSON.parse(pairBytes);
  const expected=[receipt.placementSha256,receipt.pavedStageSha256];
  eq([sha(raw.snapshot),sha(raw.archive),sha(raw.manifest)],[pins.snapshotSha256,pins.archiveSha256,pins.manifestSha256]);
  eq(plot.turns,0);
  const rows=JSON.parse(raw.source).placements.map(p=>({at:p.at.map((n,i)=>n+plot.origin[i])}));
  eq([sourceOwnerKeys(rows),sha(JSON.stringify(rows))],[owners,f.rowsSha256]);
  eq([f.ready,f.uncovered,f.plot,f.manifestSha256,f.pairSha256,f.nativeSha256,f.viewport],
    [true,[],plot,plan.manifestSha256,plan.pairSha256,plan.nativeReportSha256,viewport]);
  for(const view of plan.views)eq(view,f.views.find(v=>v.label===view.label));
  const frames=[];
  try{
    const shell=await driver.shell(checked);
    eq(shell.assets,JSON.parse(raw.manifest).assets);
    assert.equal(typeof shell.launch,'function');
    await installPrestigeShell(shell);
    const {page,player}=await driver.mount({scope,placement,paving,expected});
    const verify=async()=>{
      eq(await readOrdinaryPlacementReceipts(page,scope),receipt);
      const q=await verifyPrestigeQualification(page,scope,expected);assert(q);
      eq(shell.report.errors,[]);return q;
    };
    const qualification=await verify();
    async function guard(tag,seat){
      const h=await driver.guard(tag,seat);
      eq([h.health,h.witness.health,h.enabled,h.lease,h.creative,h.seed,h.faults,h.qualification],[100,100,true,true,false,scope.seed,[],qualification]);
      assert(h.mob.health===100&&h.mob.enabled&&!h.witness.incident&&!h.witness.fault&&h.monitor.samples>0&&!h.monitor.fault&&h.mob.gpuSafe&&
        !h.mob.readonly&&!h.mob.damaged&&Number.isFinite(h.elapsed)&&h.elapsed>=0&&h.witness.elapsed===h.elapsed);
      eq(shell.report.errors,[]);return h;
    }
    await guard('initial');
    const before=structuredClone(await driver.inventory('before'));
    eq(before.owners.receipt,receipt);assert(before.ledger&&before.detail&&Object.hasOwn(before,'workday'));
    for(const [index,c] of seats.entries()){
      const view=plan.views[index],{seat,limits,manifestSha256}=c,{target}=view;
      const req={scope,plot,placement,paving,seat,limits,pairBytes,manifestSha256,visualOnly,optIn};
      const tag='view-'+(index+1),healthBefore=await guard('before-'+tag);
      await driver.menu(true);
      await page.evaluate(prepareSeat,{seat,index});
      let samples,settled,o,check,health,png,after,restored;
      try{
        samples=await preloadWholeSource(c,{
          read:async()=>{
            const sample=await player.evaluate(readWholeSourceTerrain);
            assert(typeof sample.bodyResident==='boolean'&&Number.isFinite(sample.elapsed)&&sample.elapsed>=0);
            return sample;
          },
          begin:async()=>eq((await page.evaluate(r=>window.__mythwroughtTest.beginWholeSourcePreview(r),req)).sourceOwners,owners)
        });
        settled=await page.evaluate(settle,{target,owners});
        actual(c,settled.frame,settled.status);
        const handoff=visualFrameHandoff(rows,settled.frame,{target,priorFrame:settled.prior});
        assert(handoff.ready);eq(handoff.expected,owners);
        await driver.menu(false);
        o=await page.evaluate(collectFresh,{owners,limits});
        assert(o.ok&&Number.isSafeInteger(o.priorFrame)&&o.priorFrame>=settled.frame.frame);
        eq(o.css,[viewport.width,viewport.height]);eq(o.raster[0]/o.raster[1],plan.aspect);
        eq([o.frames.length,o.statuses.length,o.status],[4,4,o.statuses[3]]);
        o.frames.forEach((frame,i)=>actual(c,frame,o.statuses[i]));
        check=checkWholeSourceFrames({rows,plan,view,frames:o.frames,priorFrame:o.priorFrame,qualification,evidence:o.status});
        assert(check.ok,check.reason);eq(check.owners,owners);
        health=await guard('render-'+tag,seat);
        png=await page.locator('#scene').screenshot({scale:'css',timeout:25000});
        assert(png.length>1000&&png.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
        eq([png.readUInt32BE(16),png.readUInt32BE(20)],o.css);
        after=await page.evaluate(()=>{const t=window.__mythwroughtTest;return {frame:t.civVisualWitnessFrame(),status:t.wholeSourcePreviewStatus(),menuClosed:document.getElementById('help').hidden};});
        assert(after.menuClosed&&after.frame.frame>=o.frames.at(-1).frame);
        actual(c,after.frame,after.status);
        const post=visualFrameHandoff(rows,after.frame,{target,priorFrame:o.priorFrame});
        assert(post.ready);eq(post.expected,owners);assertShopTypedForegroundFrame(plan,rows,view,after.frame,viewport);
      }finally{
        try{await driver.menu(true);}finally{restored=await page.evaluate(restore);}
      }
      eq([restored.end.active,restored.active,restored.immediate.active,restored.faults],[true,false,false,[]]);
      assert(!restored.failure&&!restored.immediate.failure&&restored.frame.wanted.length<=25);
      const healthRestored=await guard('restored-'+tag);
      eq(await verify(),qualification);
      const imageSha256=sha(png);assert(!frames.some(v=>v.imageSha256===imageSha256));
      await driver.checkpoint({index,view,qualification,samples,settled,o,check,healthBefore,health,healthRestored,png,imageSha256,after,restored});
      frames.push({check,imageSha256});
    }
    eq(await driver.inventory('after'),before);await guard('final');eq(await verify(),qualification);
    return {frames,visualAccepted:false,imageReviewPending:true};
  }finally{await driver.close();}
}
