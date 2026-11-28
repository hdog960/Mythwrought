import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createSkylands,VEILREACH_SOURCE_V1,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {VEILREACH_GENERATOR} from '../src/environment-ground.mjs';

const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/veilreach-approach';
const revision=process.env.VEILREACH_SOURCE;
assert.match(revision??'',/^[a-f0-9]{40}$/);
const recordVideo=process.env.VEILREACH_EVIDENCE_NO_VIDEO!=='1';
const boundaryRoute=process.env.VEILREACH_BOUNDARY_ROUTE==='1';
const regionRoute=process.env.VEILREACH_REGION_ROUTE==='1';
const slowRoute=process.env.VEILREACH_SLOW_ROUTE==='1';
assert.ok([boundaryRoute,regionRoute,slowRoute].filter(Boolean).length<=1);
const viewport={width:844,height:390};
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle',
  '--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1,
  ...(recordVideo?{recordVideo:{dir:out,size:viewport}}:{})});
const page=await context.newPage(),errors=[];
page.on('pageerror',e=>errors.push(e.message));
const wait=(fn,arg,timeout=180000)=>page.waitForFunction(fn,arg,{polling:100,timeout});
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.flightInfo());
const aim=(x,y,z)=>page.evaluate(args=>window.__mythwroughtTest.aimAt(...args),[x,y,z]);
const hold=async(key,fn,arg)=>{
  await page.keyboard.down(key);
  try{await wait(fn,arg);}finally{await page.keyboard.up(key);}
};
const report={revision,viewport,seed:180,engine:'Chromium SwiftShader',recordVideo,boundaryRoute,regionRoute,slowRoute,errors};
try{
  await page.addInitScript(()=>{
    const random=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=a=>{
      if(a instanceof Int32Array&&a.length===1){a[0]=180;return a;}
      return random(a);
    };
    window.approachFrames=[];
    window.approachSegment='cold';
    let last='',prior=0;
    function track(now){
      const d=document.querySelector('#scene')?.dataset;
      if(d?.renderedFrames&&d.renderedFrames!==last&&window.approachFrames.length<20000){
        window.approachFrames.push({
          t:now,dt:prior?now-prior:null,segment:window.approachSegment,
          x:+d.playerX,y:+d.playerFeet,z:+d.playerZ,far:+d.veilreachDistanceVertices,
          owners:+d.loadedChunks,upper:+d.upperGpuOwners,upperBytes:+d.upperGpuBytes,queued:+d.pendingChunks,
          controls:d.g2bInput??null,
          physical:d.veilreachPhysicalStream?JSON.parse(d.veilreachPhysicalStream):null,
          atlas:d.veilreachAtlas?JSON.parse(d.veilreachAtlas):null
        });
        last=d.renderedFrames;
        prior=now;
      }
      requestAnimationFrame(track);
    }
    requestAnimationFrame(track);
  });
  await page.goto(new URL('?production-ui=1',origin).href,{waitUntil:'domcontentloaded'});
  await wait(()=>Number(document.querySelector('#scene')?.dataset.loadedChunks)>=18&&
    Number(document.querySelector('#scene')?.dataset.veilreachDistanceVertices)>0);
  report.profile=await page.evaluate(()=>window.__mythwroughtTest.fourBiomeProfile());
  if(process.env.VEILREACH_EXPECT_GENERATOR)
    assert.equal(report.profile?.generator,process.env.VEILREACH_EXPECT_GENERATOR);
  await page.locator('#menu').click();
  await page.locator('#skySetDay').click();
  await page.locator('#closeHelp').click();
  await page.locator('#g2bFlightEnable').check();
  const cdp=await context.newCDPSession(page);
  const doubleTap=async()=>{
    const b=await page.locator('#jump').boundingBox(),t=Date.now()/1000;
    for(let i=0;i<2;i++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:i+1}],timestamp:t+i*.3});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:t+i*.3+.075});
    }
  };
  const tag=segment=>page.evaluate(segment=>{window.approachSegment=segment;},segment);
  await tag('ascent');
  await aim(57,99,39);
  await doubleTap();
  await wait(()=>window.__mythwroughtTest.flightInfo().active);
  await page.locator('#scene').focus();
  await hold('e',y=>window.__mythwroughtTest.flightInfo().position.y>=y,regionRoute?244:127);
  if(regionRoute){
    const source=report.profile?.generator===VEILREACH_GENERATOR?VEILREACH_SOURCE_V2:VEILREACH_SOURCE_V1;
    const terrain=createSkylands(180,source);
    const targets=[terrain.region(0,0)[0],terrain.region(0,-1)[0],terrain.region(0,-1)[1]];
    report.waypoints=[];
    for(const {id,x,y,z} of targets){
      const start=(await pose()).position,target={x:x+.5,z:z+.5};
      await tag('island '+id);
      await aim(x,y,z);
      await hold('w',({start,target})=>{
        const p=window.__mythwroughtTest.flightInfo().position;
        const dx=p.x-target.x,dz=p.z-target.z;
        return Math.hypot(dx,dz)<.72||dx*(target.x-start.x)+dz*(target.z-start.z)>=0;
      },{start,target});
      const reached=await pose();
      assert.ok(reached.resident&&reached.active&&reached.bodyClear);
      assert.ok(Math.hypot(reached.position.x-target.x,reached.position.z-target.z)<3);
      report.waypoints.push({id,target,reached});
    }
  }else{
    if(boundaryRoute){
      await tag('outbound');
      await aim(-34,127,7);
      await hold('w',()=>window.__mythwroughtTest.flightInfo().position.x<-33);
      report.outbound=await pose();
      await tag('inbound');
      await aim(0,127,0);
      await hold('w',()=>window.__mythwroughtTest.flightInfo().position.x>=-.7);
      report.inbound=await pose();
    }
    await tag('approach');
    await aim(57,116,39);
    const nearCrown=()=>{
      const p=window.__mythwroughtTest.flightInfo().position;
      return Math.hypot(p.x-57.5,p.z-39.5)<.72;
    };
    if(slowRoute){
      const pad=await page.locator('#movePad').boundingBox();
      const y=pad.y+pad.height/2-Math.min(pad.width,pad.height)*.36*.31;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:7,x:pad.x+pad.width/2,y}]});
      try{
        await wait(nearCrown,null,360000);
      }finally{
        await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }
    }else await hold('w',nearCrown);
    report.approach=await pose();
    await tag('landing');
    await doubleTap();
    await wait(()=>!window.__mythwroughtTest.flightInfo().active&&window.__mythwroughtTest.m5ObservedPose().onGround);
    report.landed=await pose();
    assert.ok(report.landed.position.y>100);
    await page.locator('#scene').focus();
    await tag('walk');
    await aim(62,118,40);
    await hold('w',p=>{
      const n=window.__mythwroughtTest.flightInfo().position;
      return Math.hypot(p.x-n.x,p.z-n.z)>.65;
    },report.landed.position);
    report.walked=await pose();
  }
  assert.deepEqual(errors,[]);
  if(slowRoute){
    const trace=await page.evaluate(()=>window.approachFrames);
    assert.ok(trace.some(f=>{
      const input=Number(f.controls?.split(',')[1]);
      return f.segment==='approach'&&input>=.15&&input<=.35;
    }),'slow approach must use the original touch stick at a measured partial deflection');
  }
  if(boundaryRoute||regionRoute){
    const trace=await page.evaluate(()=>window.approachFrames);
    assert.ok(trace.every(f=>f.owners<=25&&f.upper<=8&&f.upperBytes<=7077888));
    if(boundaryRoute){
      assert.ok(report.outbound.resident&&report.inbound.resident);
      assert.ok(report.outbound.position.x<-33&&report.inbound.position.x>=-.7);
      assert.ok(trace.some(f=>f.physical?.served>0),'the prediction reached the production mesh queue');
    }else{
      assert.ok(report.waypoints.every(w=>trace.some(f=>f.segment==='island '+w.id&&f.far>0)));
    }
  }
  report.pass=true;
}finally{
  report.trace=await page.evaluate(()=>window.approachFrames).catch(()=>[]);
  function timing(segment){
    const times=report.trace.filter(f=>f.segment===segment&&f.dt!==null).map(f=>f.dt).sort((a,b)=>a-b);
    const percentile=p=>times[Math.max(0,Math.ceil(p*times.length)-1)]??null;
    return {median:percentile(.5),p95:percentile(.95),p99:percentile(.99)};
  }
  report.approachFrameMs=timing('approach');
  if(regionRoute)report.regionFrameMs=Object.fromEntries((report.waypoints??[])
    .map(({id})=>[id,timing('island '+id)]));
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  const clip=page.video();
  await context.close();
  if(clip)await clip.saveAs(join(out,'approach.webm'));
  await browser.close();
}
