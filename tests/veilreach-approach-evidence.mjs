import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {PNG} from 'pngjs';
import {veilreachMaterialShader,installVeilreachMaterialProbe} from '../src/veilreach/material-presentation.mjs';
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
const monumentRoute=process.env.VEILREACH_MONUMENT_ROUTE==='1';
const orbitRoute=process.env.VEILREACH_ORBIT_ROUTE==='1';
const closeRoute=process.env.VEILREACH_CLOSE_ROUTE==='1';
const focusGate=process.env.VEILREACH_FOCUS_GATE==='1';
const materialGate=process.env.VEILREACH_MATERIAL_GATE==='1';
assert.ok(!materialGate||closeRoute,'material A/B uses original continuous close approach');
assert.ok([boundaryRoute,regionRoute,slowRoute,monumentRoute,orbitRoute,closeRoute].filter(Boolean).length<=1);
const seed=Number(process.env.VEILREACH_SEED??180);
assert.ok(seed===(seed|0)&&(seed===180||regionRoute),'alternate seeds use the source-resolved regional route');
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
const report={revision,viewport,seed,engine:'Chromium SwiftShader',recordVideo,boundaryRoute,regionRoute,slowRoute,monumentRoute,orbitRoute,closeRoute,errors};
try{
  await page.addInitScript(seed=>{
    const random=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=a=>{
      if(a instanceof Int32Array&&a.length===1){a[0]=seed;return a;}
      return random(a);
    };
    window.approachFrames=[];
    window.approachSegment='cold';
    let last='',prior=0;
    function track(now){
      const d=document.querySelector('#scene')?.dataset;
      if(d?.renderedFrames&&d.renderedFrames!==last&&window.approachFrames.length<20000){
        const orbit=window.orbitCapture;
        if(orbit){
          const dx=+d.playerX-orbit.x-.5,dz=+d.playerZ-orbit.z-.5;
          const angle=Math.atan2(dz,dx),radius=Math.hypot(dx,dz);
          if(orbit.angle!==null)orbit.arc+=Math.atan2(Math.sin(angle-orbit.angle),Math.cos(angle-orbit.angle));
          orbit.angle=angle;
          orbit.minRadius=Math.min(orbit.minRadius,radius);
          orbit.maxRadius=Math.max(orbit.maxRadius,radius);
          window.__mythwroughtTest.aimAt(orbit.x,orbit.y,orbit.z);
        }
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
  },seed);
  if(materialGate)await page.addInitScript({content:'('+installVeilreachMaterialProbe.toString()+')('+veilreachMaterialShader.toString()+');'});
  await page.goto(new URL('?production-ui=1',origin).href,{waitUntil:'domcontentloaded'});
  await wait(()=>Number(document.querySelector('#scene')?.dataset.loadedChunks)>=18&&
    Number(document.querySelector('#scene')?.dataset.veilreachDistanceVertices)>0);
  report.profile=await page.evaluate(()=>window.__mythwroughtTest.fourBiomeProfile());
  assert.equal(report.profile?.seed,seed);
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
  // Same stopped camera, same published atlas and same program. Only the
  // experimental uniform changes. The magenta mask identifies actual
  // depth-tested proxy rock pixels, not estimated owner visibility.
  async function materialStation(radius){
    const snapshot=()=>page.evaluate(()=>{
      const d=document.querySelector('#scene').dataset,a=JSON.parse(d.veilreachAtlas);
      return {pose:window.__mythwroughtTest.flightInfo().position,frame:d.renderedFrames,
        atlas:a.rebuilds,far:+d.veilreachDistanceVertices,physical:+d.loadedChunks,
        upper:+d.upperGpuOwners,quality:d.storybookQuality,pending:a.pending};
    });
    const before=await snapshot();
    assert.equal(before.quality,'painted-materials');
    assert.ok(!before.pending&&before.far>0);
    const samples={};
    for(const [name,mode] of [['control',0],['filter',1],['relief',2],['mask',3],['repeat',0]]){
      const prior=await page.evaluate(mode=>{
        const p=window.__veilreachMaterialProbe;
        if(!p||p.vertex!==1||p.fragment!==1)throw Error('exact terrain shader probe not installed');
        p.mode=mode;return p.applied;
      },mode);
      await wait(({prior,mode})=>{
        const p=window.__veilreachMaterialProbe;
        return p.applied>=prior+2&&p.lastMode===mode;
      },{prior,mode});
      const file=join(out,'material-'+radius+'-'+name+'.png');
      const png=await page.screenshot({path:file});
      samples[name]=PNG.sync.read(png);
      const now=await snapshot();
      assert.deepEqual(now.pose,before.pose,'same material comparison camera');
      assert.equal(now.atlas,before.atlas,'same published visual bank');
      assert.equal(now.far,before.far,'same submitted visual vertices');
      assert.equal(now.physical,before.physical,'same physical owners');
      assert.equal(now.upper,before.upper,'same upper owners');
      assert.ok(!now.pending);
    }
    const {control,filter,relief,mask,repeat}=samples;
    const totals={pixels:0,control:0,filter:0,relief:0,filterChanged:0,reliefChanged:0};
    for(let i=0;i<mask.data.length;i+=4){
      if(mask.data[i]<250||mask.data[i+1]>5||mask.data[i+2]<250)continue;
      // Ignore any pre-existing magenta UI or pixel in the unmodified image.
      if(control.data[i]>=250&&control.data[i+1]<=5&&control.data[i+2]>=250)continue;
      totals.pixels++;
      for(const [name,image] of [['control',repeat],['filter',filter],['relief',relief]]){
        const delta=(Math.abs(control.data[i]-image.data[i])+Math.abs(control.data[i+1]-image.data[i+1])+Math.abs(control.data[i+2]-image.data[i+2]))/3;
        totals[name]+=delta;
        if(name!=='control'&&delta>=3)totals[name+'Changed']++;
      }
    }
    const n=totals.pixels;
    const metric={radius,pose:before.pose,atlas:before.atlas,pixels:n,
      repeatMAE:n?totals.control/n:null,filterMAE:n?totals.filter/n:null,reliefMAE:n?totals.relief/n:null,
      filterChanged:totals.filterChanged,reliefChanged:totals.reliefChanged};
    report.materialStations.push(metric);
    console.log(JSON.stringify({materialStation:metric}));
  }
  const source=report.profile?.generator===VEILREACH_GENERATOR?VEILREACH_SOURCE_V2:VEILREACH_SOURCE_V1;
  const terrain=regionRoute||monumentRoute||orbitRoute||closeRoute?createSkylands(seed,source):null;
  const monument=monumentRoute?terrain.region(-5,2)[0]:null;
  if(monument){
    assert.equal(source,VEILREACH_SOURCE_V2);
    assert.ok(monument.monumental);
    const start=[monument.x-Math.ceil(monument.reach)-20,monument.z+4];
    const clear=[-1,0,1].every(dx=>[-1,0,1].every(dz=>{
      for(let y=35;y<=232;y++)if(terrain.get(start[0]+dx,y,start[1]+dz))return false;
      return true;
    }));
    assert.ok(clear,'the selected approach has a clear vertical flight corridor');
    report.monument={id:monument.id,start,localPositionFixture:true,landform:monument.landform};
    await tag('monument ground');
    const priorAtlas=await page.evaluate(()=>JSON.parse(document.querySelector('#scene').dataset.veilreachAtlas).rebuilds);
    await page.evaluate(start=>window.__mythwroughtTest.teleport(...start),start);
    await aim(monument.x,monument.y-35,monument.z);
    await wait(prior=>{
      const d=document.querySelector('#scene').dataset,atlas=JSON.parse(d.veilreachAtlas);
      return window.__mythwroughtTest.flightInfo().resident&&atlas.rebuilds>prior&&Number(d.veilreachDistanceVertices)>0;
    },priorAtlas);
  }
  const travel=async({x,y,z})=>{
    const start=(await pose()).position,target={x:x+.5,z:z+.5};
    await aim(x,y,z);
    await hold('w',({start,target})=>{
      const p=window.__mythwroughtTest.flightInfo().position;
      const dx=p.x-target.x,dz=p.z-target.z;
      return Math.hypot(dx,dz)<.72||dx*(target.x-start.x)+dz*(target.z-start.z)>=0;
    },{start,target});
    const reached=await pose();
    assert.ok(reached.resident&&reached.active&&reached.bodyClear);
    assert.ok(Math.hypot(reached.position.x-target.x,reached.position.z-target.z)<3);
    return {target,reached};
  };
  await tag('ascent');
  if(regionRoute){
    const first=terrain.region(0,0)[0];
    await aim(first.x,first.y-19,first.z);
  }else if(!monument)await aim(57,99,39);
  await doubleTap();
  await wait(()=>window.__mythwroughtTest.flightInfo().active);
  await page.locator('#scene').focus();
  await hold('e',y=>window.__mythwroughtTest.flightInfo().position.y>=y,regionRoute||monumentRoute?244:orbitRoute?180:127);
  if(monument){
    const top=terrain.topAt(monument.x,monument.z);
    assert.ok(Number.isInteger(top));
    await tag('monument approach');
    report.monument.approach=await travel({...monument,y:top});
    await tag('monument descent');
    await hold('q',target=>window.__mythwroughtTest.flightInfo().position.y<=target,top+12);
    await doubleTap();
    await wait(()=>!window.__mythwroughtTest.flightInfo().active&&window.__mythwroughtTest.m5ObservedPose().onGround);
    report.landed=await pose();
    assert.ok(report.landed.position.y>top-6&&report.landed.resident);
  }else if(orbitRoute){
    const crown=terrain.region(0,0)[0];
    const center={x:crown.x,y:terrain.topAt(crown.x,crown.z),z:crown.z};
    await tag('orbit entry');
    await travel({x:center.x-82,y:center.y,z:center.z});
    const arc=async segment=>{
      await tag(segment);
      await aim(center.x,center.y,center.z);
      await page.evaluate(center=>{
        window.orbitCapture={...center,angle:null,arc:0,minRadius:Infinity,maxRadius:0};
      },center);
      await hold('d',()=>window.orbitCapture.arc>=Math.PI);
      return page.evaluate(()=>window.orbitCapture);
    };
    report.farOrbit=await arc('far orbit');
    await tag('orbit closing distance');
    await hold('w',center=>{
      const p=window.__mythwroughtTest.flightInfo().position;
      return Math.hypot(p.x-center.x-.5,p.z-center.z-.5)<55;
    },center);
    report.nearOrbit=await arc('near orbit');
    await page.evaluate(()=>{window.orbitCapture=null;});
    assert.ok(report.farOrbit.arc>=Math.PI&&report.nearOrbit.arc>=Math.PI);
    assert.ok(report.farOrbit.minRadius-report.nearOrbit.maxRadius>=18);
    assert.ok((await pose()).resident);
  }else if(closeRoute){
    // New fixture: original continuous flight at the normal approach altitude,
    // not another 54-block high-altitude half-orbit. No teleport or edits.
    const crown=terrain.region(0,0)[0],center={x:crown.x,y:terrain.topAt(crown.x,crown.z),z:crown.z};
    assert.ok(Number.isInteger(center.y));
    // Actual distance from feet to the closest occupied native rock voxel
    // AABB within a bounded 32-block query. Not distance to a proxy face.
    function sourceDistance(p){
      let best=32,witness=null;
      for(let x=Math.floor(p.x)-32;x<=Math.floor(p.x)+32;x++)
        for(let z=Math.floor(p.z)-32;z<=Math.floor(p.z)+32;z++){
          const dx=Math.max(x-p.x,0,p.x-x-1),dz=Math.max(z-p.z,0,p.z-z-1);
          if(Math.hypot(dx,dz)>best)continue;
          const span=terrain.rockSpan(x,z);if(!span)continue;
          const lo=Math.max(span.minY,Math.floor(p.y-best)),hi=Math.min(span.maxY,Math.floor(p.y+best));
          for(let y=lo;y<=hi;y++){
            const dy=Math.max(y-p.y,0,p.y-y-1),d=Math.hypot(dx,dy,dz);
            if(d<=best&&terrain.rock(x,y,z)){best=d;witness=[x,y,z];}
          }
        }
      return {distance:witness?best:null,witness,searchRadius:32};
    }
    report.closeApproach={center,stations:[]};
    if(materialGate)report.materialStations=[];
    for(const radius of [64,48,32,16]){
      await tag('close '+radius);
      await aim(center.x,center.y,center.z);
      const before=(await pose()).position;
      assert.ok(Math.hypot(before.x-center.x-.5,before.z-center.z-.5)>=radius,'station must be reached continuously from outside');
      await hold('w',({center,radius})=>{
        const p=window.__mythwroughtTest.flightInfo().position;
        return Math.hypot(p.x-center.x-.5,p.z-center.z-.5)<=radius;
      },{center,radius});
      const reached=await pose();
      const actualRadius=Math.hypot(reached.position.x-center.x-.5,reached.position.z-center.z-.5);
      assert.ok(reached.active&&reached.resident&&reached.bodyClear);
      assert.ok(actualRadius<=radius&&actualRadius>=radius-3,'station radius');
      await wait(()=>{
        const d=document.querySelector('#scene').dataset,a=JSON.parse(d.veilreachAtlas);
        if(a.pending||!(+d.veilreachDistanceVertices>0))return false;
        if(!a.detailFocus)return !a.visibleNative;
        const p=window.__mythwroughtTest.flightInfo().position;
        return Math.max(Math.abs(p.x-a.detailFocus.x),Math.abs(p.y-a.detailFocus.feet),Math.abs(p.z-a.detailFocus.z))<=16;
      });
      const atlas=await page.evaluate(()=>JSON.parse(document.querySelector('#scene').dataset.veilreachAtlas));
      const distance=sourceDistance(reached.position);
      report.closeApproach.stations.push({radius,actualRadius,position:reached.position,sourceDistance:distance,atlas});
      await page.screenshot({path:join(out,'close-'+radius+'.png')});
      if(materialGate)await materialStation(radius);
    }
    assert.ok(report.closeApproach.stations.some(s=>s.sourceDistance.distance!==null&&s.sourceDistance.distance<=32),'actual near native terrain witness required');
    await tag('approach');
    report.approach=await travel(center);
    await tag('landing');
    await doubleTap();
    await wait(()=>!window.__mythwroughtTest.flightInfo().active&&window.__mythwroughtTest.m5ObservedPose().onGround);
    report.landed=await pose();
    assert.ok(report.landed.resident&&report.landed.position.y>100);
  }else if(regionRoute){
    const targets=[terrain.region(0,0)[0],terrain.region(0,-1)[0],terrain.region(0,-1)[1]];
    report.waypoints=[];
    for(const island of targets){
      const {id}=island;
      await tag('island '+id);
      report.waypoints.push({id,...await travel(island)});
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
        // Keep the real partial stick input fixed even when the recording
        // host advances capped flight steps slowly under software rendering.
        await wait(nearCrown,null,480000);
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
  if(monumentRoute){
    const trace=await page.evaluate(()=>window.approachFrames);
    assert.ok(trace.every(f=>f.owners<=25&&f.upper<=8&&f.upperBytes<=7077888));
    assert.ok(trace.some(f=>f.segment==='monument approach'&&f.far>6000));
  }
  if(boundaryRoute||regionRoute||orbitRoute||closeRoute){
    const trace=await page.evaluate(()=>window.approachFrames);
    assert.ok(trace.every(f=>f.owners<=25&&f.upper<=8&&f.upperBytes<=7077888));
    if(boundaryRoute){
      assert.ok(report.outbound.resident&&report.inbound.resident);
      assert.ok(report.outbound.position.x<-33&&report.inbound.position.x>=-.7);
      assert.ok(trace.some(f=>f.physical?.served>0),'the prediction reached the production mesh queue');
    }else if(regionRoute){
      assert.ok(report.waypoints.every(w=>trace.some(f=>f.segment==='island '+w.id&&f.far>0)));
    }else if(closeRoute){
      assert.ok(report.closeApproach.stations.length===4);
      assert.ok(trace.every(f=>!f.physical?.uncovered&&!f.physical?.bodyWaiting&&!f.physical?.flightWaits));
      assert.ok(trace.every(f=>(f.atlas?.bytes??0)<=884736));
      assert.ok([64,48,32,16].every(r=>trace.some(f=>f.segment==='close '+r&&f.far>0)));
      if(focusGate){
        const stations=report.closeApproach.stations;
        for(const {position:p,atlas:a} of stations){
          assert.ok(a.detailFocus&&a.visibleNative);
          assert.ok(Math.max(Math.abs(p.x-a.detailFocus.x),Math.abs(p.y-a.detailFocus.feet),Math.abs(p.z-a.detailFocus.z))<=16.5);
          assert.ok(a.contourCacheBytes>0&&a.contourCacheBytes<=294912);
          assert.ok(a.visibleNative.nearSections<=a.visibleNative.sections&&a.visibleNative.nearTiles<=a.visibleNative.tiles);
        }
        assert.ok(stations.filter(s=>s.atlas.visibleNative.nearSections>0).length>=2,'actual native owners must survive physical exclusion');
        assert.ok(trace.some(f=>(f.atlas?.contourCacheReuses??0)>0),'actual focus refresh must exercise retained contour');
        assert.ok(trace.every(f=>(f.atlas?.contourCacheBytes??0)<=294912));
        if(process.env.VEILREACH_CLIFF_GATE==='1'){
          assert.ok(trace.some(f=>(f.atlas?.sectionShellPhysicalSkipped??0)>0),'actual physical exclusions must inform visual admission');
          assert.ok(stations.filter(s=>s.atlas.visibleNative.nearCliffGain>0).length>=2,'actual native cliff corrections must survive draw exclusion');
          const close32=stations.find(s=>s.radius===32);
          assert.ok(close32.atlas.visibleNative.nearCliffSections>=2,'32-block delivery must exceed one R5 native section');
        }
      }
    }else{
      assert.ok(['far orbit','near orbit'].every(segment=>trace.some(f=>f.segment===segment&&f.far>0)));
    }
  }
  if(materialGate){
    assert.equal(report.materialStations.length,4);
    assert.ok(report.materialStations.some(s=>s.pixels>=100),'actual eligible proxy-rock pixels required');
    const state=await page.evaluate(()=>window.__veilreachMaterialProbe);
    assert.equal(state.vertex,1);assert.equal(state.fragment,1);assert.equal(state.lastMode,0);
    report.materialProbe=state;
    // No arbitrary assertion that filter or relief is an improvement. The
    // measurements and actual screenshots are the outcome of the A/B.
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
  if(orbitRoute)report.orbitFrameMs={far:timing('far orbit'),near:timing('near orbit')};
  if(closeRoute)report.closeFrameMs=Object.fromEntries([64,48,32,16].map(r=>[r,timing('close '+r)]));
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  const clip=page.video();
  await context.close();
  if(clip)await clip.saveAs(join(out,'approach.webm'));
  await browser.close();
}
