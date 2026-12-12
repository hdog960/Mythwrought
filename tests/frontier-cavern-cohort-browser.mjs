import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
const [reportPath,output,...ids]=process.argv.slice(2);
assert.ok(reportPath&&output,'Pass the native report and the installed report output paths');
const origin=process.env.VEILREACH_ORIGIN||'http://127.0.0.1:4331';
const {accepted}=JSON.parse(await readFile(reportPath,'utf8'));
const open=path=>import(new URL('../'+path,import.meta.url));
const [{V8_STORAGE_PREFIX},{SELECTED_SEED_KEY,worldSlotKey}]=await Promise.all([
  open('src/manual-biomes/mountain-v8-isolated-storage.mjs'),open('src/seeds.mjs')]);
const historical={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),value:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const browser=await createRequire(import.meta.url)('playwright').chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
const result=[];
async function qualify(id){
  const source=accepted.find(row=>row.id===id);
  assert.ok(source&&source.routes.every(row=>row.forward.ok&&row.reverse.ok));
  const {seed,generator,landmark}=source;
  const context=await browser.newContext({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
  const page=await context.newPage(),errors=[];
  const current={id,seed,generator,sourceVersion:source.sourceVersion,stage:'release cache',errors};
  page.on('pageerror',err=>errors.push(err.message));
  page.on('dialog',dialog=>dialog.accept());
  const wait=(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout,polling:75});
  const active=()=>wait(({seed,generator})=>{
    const profile=window.__mythwroughtTest?.fourBiomeProfile();
    return profile?.seed===seed&&profile.generator===generator&&document.querySelector('#notice').hidden&&
      document.querySelector('#scene').dataset.mobWriter==='active';
  },{seed,generator},150000);
  const key=V8_STORAGE_PREFIX+'mythwrought-navigation00-observations-v1-'+seed;
  const observation=()=>page.evaluate(({key,id})=>JSON.parse(localStorage.getItem(key))?.marks.find(row=>row.id===id)??null,{key,id});
  try{
    await page.addInitScript(({selection,key,value})=>{
      if(localStorage.getItem(selection)!==null)return;
      localStorage.setItem(selection,'179');
      localStorage.setItem(key,value);
    },historical);
    await page.goto(new URL('/?alpha-preview&frontier-cavern='+encodeURIComponent(id),origin).href);
    await wait(()=>Boolean(window.__mythwroughtTest));
    assert.equal(await page.evaluate(async()=>{
      const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }),true);
    await wait(()=>Boolean(navigator.serviceWorker.controller));
    current.release=await page.locator('meta[data-mw-release]').getAttribute('content');
    await context.setOffline(true);
    current.stage='create exact native cavern';
    await page.locator('#menu').tap();
    await page.locator('#seedInput').fill(String(seed));
    await page.locator('#switchWorld').tap();
    await active();
    assert.equal(await observation(),null);
    const course=source.routes[0].course;
    const approach=course.slice(-4);
    current.stage='grounded cavern approach';
    await page.evaluate(start=>window.__mythwroughtTest.teleportCave(...start),approach[0]);
    await wait(([x,y,z])=>{
      const game=window.__mythwroughtTest,p=game.m5ObservedPose();
      return p.onGround&&!p.creative&&game.flightInfo().resident&&Math.hypot(p.x-x-.5,p.feet-y,p.z-z-.5)<.10;
    },approach[0]);
    await page.evaluate(route=>new Promise((resolve,reject)=>{
      const game=window.__mythwroughtTest;
      document.activeElement?.blur();
      let index=1,pressed=false,deadline=performance.now()+16000;
      function forward(on){
        if(pressed===on)return;
        pressed=on;
        document.body.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:'KeyW',key:'w',bubbles:true}));
      }
      function drive(now){
        const pose=game.m5ObservedPose();
        const [x,y,z]=route[index],dx=x+.5-pose.x,dz=z+.5-pose.z,distance=Math.hypot(dx,dz);
        if(!pose.creative&&pose.onGround&&Math.abs(pose.feet-y)<.035&&distance<.19){
          forward(false);
          if(++index===route.length)return resolve();
          deadline=now+16000;
        }else{
          if(now>deadline||pose.feet<y-1.1){
            forward(false);
            return reject(Error('Native movement stalled at '+JSON.stringify({target:route[index],pose})));
          }
          if(distance>.085)game.setOrientation(Math.atan2(dx,dz),0);
          forward(distance>.085);
        }
        requestAnimationFrame(drive);
      }
      requestAnimationFrame(drive);
    }),approach);
    current.stage='persisted map observation';
    const marker=await wait(({key,id})=>JSON.parse(localStorage.getItem(key))?.marks.find(row=>row.id===id),{key,id},25000).then(handle=>handle.jsonValue());
    const [x,y,z]=landmark.point;
    assert.deepEqual(marker,{id,kind:'cave',x:x+.5,y,z:z+.5});
    await page.reload();
    await active();
    assert.deepEqual(await observation(),marker);
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.value);
    assert.deepEqual(errors,[]);
    Object.assign(current,{stage:'complete',marker,groundedApproach:approach,fullNativeRoute:course.length,
      nativeCutSha256:source.cutSha256,coldExact:true,historicalPreserved:true});
  }catch(error){
    current.error=String(error);
  }finally{
    result.push(current);
    await writeFile(output,JSON.stringify(result,null,2)+'\n');
    await context.close();
  }
  console.log(JSON.stringify(current));
}
try{
  for(const id of (ids.length ? ids : accepted.map(row=>row.id)))await qualify(id);
}finally{await browser.close();}
assert.ok(result.every(row=>row.stage==='complete'));
