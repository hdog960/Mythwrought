import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {chromium,webkit} from 'playwright';
const engine=process.env.PHYSICS_BROWSER??'chromium';
assert.ok(['chromium','webkit'].includes(engine));
const dir='artifacts/physics-mobile-'+engine;
await mkdir(dir,{recursive:true});
const report={engine,head:process.env.PHYSICS_SOURCE_HEAD??null,viewport:[956,440],frames:[],errors:[]};
const browser=await (engine==='chromium'?chromium:webkit).launch(engine==='chromium'?{headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']}:{headless:true});
try{
 const context=await browser.newContext({viewport:{width:956,height:440},deviceScaleFactor:1,hasTouch:true,isMobile:true,serviceWorkers:'block'});
 const page=await context.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.addInitScript(()=>{const old=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=a=>{if(a instanceof Int32Array&&a.length===1){a[0]=-652801853;return a;}return old(a);};});
 await page.goto('http://127.0.0.1:4173/?production-ui=1',{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene')?.dataset.loadedChunks)>=18,null,{timeout:120000});
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').click();
 const snapshot=()=>page.evaluate(()=>{const c=document.querySelector('#scene'),t=window.__mythwroughtTest;const pose=t.m5ObservedPose(),flight=t.flightInfo();return {x:pose.x,feet:pose.feet,z:pose.z,ground:String(pose.onGround),colliding:String(!flight.bodyClear),chunks:flight.residentChunks,flight,rendered:{feet:Number(c.dataset.playerFeet),ground:c.dataset.playerGrounded,colliding:c.dataset.playerColliding,frame:Number(c.dataset.renderedFrames)}};});
 const measure=async label=>{
  const data=await page.evaluate(()=>new Promise(resolve=>{
   const canvas=document.querySelector('#scene'),times=[];let last=null,start=Number(canvas.dataset.renderedFrames);
   const sample=t=>{if(last!==null)times.push(t-last);last=t;if(times.length<90)requestAnimationFrame(sample);
    else resolve({times,rendered:Number(canvas.dataset.renderedFrames)-start});};requestAnimationFrame(sample);
  }));
  const sorted=[...data.times].sort((a,b)=>a-b),q=p=>sorted[Math.ceil(sorted.length*p)-1];
  const row={label,samples:sorted.length,p50:q(.5),p95:q(.95),max:sorted.at(-1),rendered:data.rendered};
  report.frames.push(row);assert.ok(row.rendered>0,'Actual renderer did not progress');return row;
 };
 report.before=await snapshot();assert.equal(report.before.colliding,'false');assert.ok(report.before.chunks<=25);
 await measure('idle');
 await page.locator('#scene').focus();
 await page.keyboard.press('Space');
 await page.waitForFunction(y=>window.__mythwroughtTest.m5ObservedPose().feet>y+.20,report.before.feet,{timeout:15000});
 await page.waitForFunction(()=>window.__mythwroughtTest.m5ObservedPose().onGround,null,{timeout:30000});
 report.walkStart=await snapshot();
 await page.keyboard.down('w');
 try{await measure('walking');}finally{await page.keyboard.up('w');}
 report.walkEnd=await snapshot();assert.equal(report.walkEnd.colliding,'false');assert.ok(report.walkEnd.chunks<=25);
 await page.waitForFunction(()=>Math.hypot(Number(document.querySelector('#scene').dataset.playerVelocityX),Number(document.querySelector('#scene').dataset.playerVelocityZ))<.1,null,{timeout:10000});
 await page.locator('#g2bFlightEnable').check();
 await page.locator('#jump').tap();await page.locator('#jump').tap();
 await page.waitForFunction(()=>window.__mythwroughtTest.flightInfo().active,null,{timeout:30000});
 report.hover=await snapshot();
 await page.locator('#scene').focus();await page.keyboard.down('e');
 try{await page.waitForFunction(y=>window.__mythwroughtTest.flightInfo().position.y>=y+.30,report.hover.feet,{timeout:30000});}finally{await page.keyboard.up('e');}
 await measure('flight');
 await page.locator('#g2bFlightEnable').uncheck();
 await page.waitForFunction(()=>!window.__mythwroughtTest.flightInfo().active,null,{timeout:30000});
 await page.waitForFunction(()=>{const t=window.__mythwroughtTest;return t.m5ObservedPose().onGround&&t.flightInfo().bodyClear;},null,{timeout:30000});
 report.landed=await snapshot();assert.equal(report.landed.colliding,'false');assert.equal(report.landed.ground,'true');
 await page.locator('#scene').focus();await page.keyboard.press('Space');
 await page.waitForFunction(y=>window.__mythwroughtTest.m5ObservedPose().feet>y+.2,report.landed.feet,{timeout:15000});
 report.postLandingJump=await snapshot();assert.equal(report.postLandingJump.colliding,'false');
 await page.waitForFunction(()=>window.__mythwroughtTest.m5ObservedPose().onGround,null,{timeout:30000});
 report.postLandingGround=await snapshot();assert.equal(report.postLandingGround.colliding,'false');
 await page.screenshot({path:dir+'/landed.png'});
 assert.deepEqual(report.errors,[]);
 report.pass=true;
}finally{await writeFile(dir+'/report.json',JSON.stringify(report,null,2));await browser.close();}
