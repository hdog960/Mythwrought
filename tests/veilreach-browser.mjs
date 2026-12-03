import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createSkylands,VEILREACH_SOURCE_V2} from '../src/veilreach/generation.mjs';
import {WORLD_ASCENSION_GENERATOR} from '../src/environment-ground.mjs';
import {GAME_RELEASE} from '../src/app-update.mjs';

const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/';
const out=process.env.VEILREACH_EVIDENCE??'artifacts/veilreach';
const editReturn=process.env.VEILREACH_EDIT_RETURN==='1';
const editStance=process.env.VEILREACH_EDIT_STANCE==='1';
assert.ok(!editStance||editReturn);
const seed=180;
const oldKey='mythwrought-v002-world-179';
const oldSave=JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]});
const terrain=createSkylands(seed,VEILREACH_SOURCE_V2),crown=terrain.region(0,0)[0];
const top=terrain.topAt(crown.x,crown.z);
const viewport={width:956,height:440};
const browser=await chromium.launch({args:['--enable-webgl','--use-gl=angle',
  '--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
await mkdir(out,{recursive:true});
const context=await browser.newContext({viewport,hasTouch:true,isMobile:true,deviceScaleFactor:1,
  ...(editReturn?{recordVideo:{dir:out,size:viewport}}:{})});
const page=await context.newPage();
page.setDefaultTimeout(20000);
const report={revision:process.env.VEILREACH_SOURCE??execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
  seed,crown,viewport,editReturn,editStance,checks:{},errors:[]};
const accept=(name,value)=>{report.checks[name]=value;console.log(name,JSON.stringify(value));};
const wait=(fn,arg,timeout=120000)=>page.waitForFunction(fn,arg,{timeout,polling:80});
const flight=()=>page.evaluate(()=>window.__mythwroughtTest.flightInfo());
const snapshot=()=>page.evaluate(()=>window.__mythwroughtTest.snapshot());
const stats=()=>page.locator('#scene').evaluate(({dataset:d})=>({
  chunks:Number(d.loadedChunks),distanceVertices:Number(d.veilreachDistanceVertices),
  upperVertices:Number(d.upperMeshVertices),upperBytes:Number(d.upperGpuBytes),
  upperOwners:Number(d.upperGpuOwners),daylight:Number(d.skyDaylight),
  ambient:d.skyAmbient,moons:Number(d.skyMoonCount)
}));
const aim=(x,y,z)=>page.evaluate(args=>window.__mythwroughtTest.aimAt(...args),[x,y,z]);
const shot=name=>page.screenshot({path:join(out,name)});
const start=()=>wait(()=>Boolean(window.__mythwroughtTest)&&
  Number(document.querySelector('#scene').dataset.loadedChunks)>15);
const openMenu=()=>page.locator('#menu').click();
const closeMenu=()=>page.locator('#closeHelp').click();
const hold=async(key,condition,arg)=>{
  await page.keyboard.down(key);
  try{await wait(condition,arg);}finally{await page.keyboard.up(key);}
};
page.on('pageerror',e=>{console.error(e);report.errors.push(e.message);});
page.on('dialog',d=>d.accept());
try{
  await page.addInitScript(({key,save,seed})=>{
    if(localStorage.getItem(key)===null)localStorage.setItem(key,save);
    // Supply a repeatable random seed to the actual NEW WORLD pathway.
    const get=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=array=>{
      if(array instanceof Int32Array&&array.length===1){array[0]=seed;return array;}
      return get(array);
    };
  },{key:oldKey,save:oldSave,seed});
  await page.goto(new URL('?production-ui=1',origin).href,{waitUntil:'domcontentloaded'});
  await start();
  await openMenu();
  await page.locator('#skySetDay').click();
  await closeMenu();
  await wait(()=>Number(document.querySelector('#scene').dataset.skyDaylight)===1);
  const legacy=await stats();
  assert.equal(legacy.distanceVertices,0);
  await openMenu();
  await page.locator('#newWorld').click();
  await wait(g=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===g,WORLD_ASCENSION_GENERATOR);
  await start();
  const oldAfterAdmission=await page.evaluate(key=>localStorage.getItem(key),oldKey);
  assert.equal(oldAfterAdmission,oldSave);
  accept('normalNewWorld',{profile:await page.evaluate(()=>window.__mythwroughtTest.fourBiomeProfile()),
    historicalSaveUnchanged:true});
  await openMenu();
  await page.locator('#skySetDay').click();
  await closeMenu();
  await page.locator('#g2bFlightEnable').check();
  await aim(crown.x,crown.y-15,crown.z);
  await wait(()=>Number(document.querySelector('#scene').dataset.veilreachDistanceVertices)>0&&
    Number(document.querySelector('#scene').dataset.skyDaylight)===1&&
    window.__mythwroughtTest.flightInfo().resident);
  const ground=await stats();
  assert.equal(ground.daylight,legacy.daylight);
  assert.equal(ground.ambient,legacy.ambient);
  assert.equal(ground.moons,3);
  assert.equal(ground.upperBytes,0);
  accept('ground',ground);
  await shot('01-distant.png');

  const cdp=await context.newCDPSession(page);
  const doubleTap=async()=>{
    const b=await page.locator('#jump').boundingBox(),t=Date.now()/1000;
    for(let i=0;i<2;i++){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',
        touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:i+1}],timestamp:t+i*.3});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[],timestamp:t+i*.3+.075});
    }
  };
  const flyTo=async(x,z,y)=>{
    const start=(await flight()).position;
    const target={x:x+.5,z:z+.5};
    await aim(x,y,z);
    await hold('w',({start,target})=>{
      const p=window.__mythwroughtTest.flightInfo().position;
      const dx=p.x-target.x,dz=p.z-target.z;
      return Math.hypot(dx,dz)<.72||dx*(target.x-start.x)+dz*(target.z-start.z)>=0;
    },{start,target});
    const p=(await flight()).position;
    assert.ok(Math.hypot(p.x-target.x,p.z-target.z)<3,'flight passed the target at an unexpected offset');
  };
  if(editStance){
    // Exercise a real shared face between the Crown's X=63 and X=64
    // cliff sections through the same raycast, touch controls and GPU edits.
    const seamOwners=['sky:3,1,6','sky:4,1,6'];
    await page.evaluate(()=>window.__mythwroughtTest.teleportCave(63,123,26));
    await wait(keys=>window.__mythwroughtTest.m5ObservedPose().onGround&&
      keys.every(key=>window.__mythwroughtTest.snapshot().chunks.includes(key)),seamOwners);
    const edge=(await flight()).position;
    assert.ok(terrain.topAt(63,26)-terrain.topAt(62,26)>=4,'stance remains beside the natural ledge');
    await aim(64,121,24);
    const target=()=>page.evaluate(()=>window.__mythwroughtTest.heightTarget());
    const across=await target();
    assert.ok(across.canPlace);
    assert.deepEqual(across.hit,[64,123,25]);
    assert.deepEqual(across.adjacent,[63,123,25]);
    await page.locator('#place').tap();
    await wait(cell=>window.__mythwroughtTest.block(...cell)===3,across.adjacent);
    const placedSeam=(await snapshot()).lastEditMeshKeys;
    assert.ok(seamOwners.every(key=>placedSeam.includes(key)));
    await shot('04-cliff-seam.png');
    assert.deepEqual((await target()).hit,across.adjacent);
    await page.locator('#dig').tap();
    await wait(cell=>window.__mythwroughtTest.block(...cell)===0,across.adjacent);
    const minedSeam=(await snapshot()).lastEditMeshKeys;
    assert.ok(seamOwners.every(key=>minedSeam.includes(key)));
    accept('cliffSeam',{edge,placed:across.adjacent,removed:across.adjacent,owners:minedSeam});
    // The continuous approach and landing have their own recording. Start
    // this focused replay at the generated Crown to exercise the edit path.
    const frameAfterMove=await page.evaluate(({x,y,z})=>{
      window.__mythwroughtTest.teleportCave(x,y,z);
      return Number(document.querySelector('#scene').dataset.renderedFrames)+8;
    },{x:crown.x,y:top+1,z:crown.z});
    await wait(minimumFrame=>{
      const d=document.querySelector('#scene').dataset;
      return Number(d.renderedFrames)>=minimumFrame&&d.playerGrounded==='true'&&
        window.__mythwroughtTest.m5ObservedPose().onGround&&
        window.__mythwroughtTest.flightInfo().resident&&Number(d.upperMeshVertices)>0;
    },frameAfterMove);
    accept('editStance',{position:(await flight()).position,localPositionFixture:true});
  }else{
    await doubleTap();
    await wait(()=>window.__mythwroughtTest.flightInfo().active);
    await page.locator('#scene').focus();
    // V2's deeper physical keel intersects the former Y77 approach. This
    // corridor was checked against the actual V2 body collision envelope.
    const undersideHeight=49;
    await hold('e',height=>window.__mythwroughtTest.flightInfo().position.y>=height,undersideHeight);
    await flyTo(42,28,undersideHeight);
    await aim(crown.x,103,crown.z);
    await wait(()=>Number(document.querySelector('#scene').dataset.upperMeshVertices)>0);
    accept('underside',{position:(await flight()).position,...await stats()});
    await shot('02-underside.png');
    await flyTo(0,0,undersideHeight);
    await hold('e',height=>window.__mythwroughtTest.flightInfo().position.y>=height,top+11);
    accept('ascent',await flight());
    await flyTo(crown.x,crown.z,top);
    await wait(()=>window.__mythwroughtTest.flightInfo().resident&&
      Number(document.querySelector('#scene').dataset.upperMeshVertices)>0);
    const approach=await stats();
    assert.ok(approach.chunks<=25&&approach.upperOwners<=8&&approach.upperBytes<=7077888);
    accept('approach',{position:(await flight()).position,...approach});
    await aim(crown.x+4,top-4,crown.z+3);
    await shot('03-close-range.png');

    await doubleTap();
    await wait(()=>!window.__mythwroughtTest.flightInfo().active&&window.__mythwroughtTest.m5ObservedPose().onGround);
    const landing=(await flight()).position;
    assert.ok(landing.y>100);
    await page.locator('#scene').focus();
    await aim(crown.x+4,landing.y,crown.z);
    await hold('w',p=>{
      const n=window.__mythwroughtTest.flightInfo().position;
      return Math.hypot(p.x-n.x,p.z-n.z)>.65;
    },landing);
    const standing=(await flight()).position;
    accept('landAndWalk',{landing,standing});
    if(editReturn){
      await page.keyboard.press('Space');
      await wait(feet=>window.__mythwroughtTest.flightInfo().position.y>feet+.3,standing.y);
      const jump=(await flight()).position;
      await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
      accept('jumped',{from:standing.y,airborneAt:jump.y,landedAt:(await flight()).position.y});
    }
    await aim(crown.x-12,top+1,crown.z-14);
    await shot('04-surface.png');
  }

  const target=()=>page.evaluate(()=>window.__mythwroughtTest.heightTarget());
  const chooseTarget=async(placing,excluded=null)=>{
    const {x,y,z}=(await flight()).position;
    const tried=[];
    const eligible=result=>placing
      ?result.canPlace&&result.adjacent[1]>100&&result.adjacent.join(',')!==excluded.join(',')
      :result.canMine&&result.hit[1]>100&&Math.hypot(result.hit[0]+.5-x,result.hit[2]+.5-z)>1.1;
    // Preserve the historical rays first and record why each is rejected.
    for(const [dx,dz] of [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]){
      const tx=Math.floor(x)+dx,tz=Math.floor(z)+dz;
      const floor=terrain.topAt(tx,tz)??Math.floor(y)-1;
      for(const ty of [floor,floor-1,floor+1]){
        await aim(tx,ty,tz);
        const result=await target();
        tried.push({aim:[tx,ty,tz],hit:result.hit,adjacent:result.adjacent,reason:result.reason,distance:result.distance});
        if(eligible(result)){
          accept(placing?'placementTarget':'miningTarget',{mode:'historical-rays',position:{x,y,z},attempts:tried,selected:result});
          return result;
        }
      }
    }
    // A continuous landing can stop beside a ravine, tree, or cliff.
    // Search actual exposed physical cells without moving the player or
    // widening interaction reach. Actions still use normal touch controls.
    const search=await page.evaluate(({placing,excluded})=>{
      const game=window.__mythwroughtTest,p=game.flightInfo().position;
      const eye=[p.x,p.y+1.55,p.z],candidates=[],seen=[];
      const faces=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
      for(let x=Math.floor(eye[0])-6;x<=Math.floor(eye[0])+6;x++)
        for(let z=Math.floor(eye[2])-6;z<=Math.floor(eye[2])+6;z++)
          for(let y=Math.max(101,Math.floor(eye[1])-6);y<=Math.floor(eye[1])+6;y++){
            const d=Math.hypot(x+.5-eye[0],y+.5-eye[1],z+.5-eye[2]);
            if(d>6||!game.block(x,y,z))continue;
            if(!faces.some(([dx,dy,dz])=>game.block(x+dx,y+dy,z+dz)===0))continue;
            candidates.push({cell:[x,y,z],d});
          }
      candidates.sort((a,b)=>a.d-b.d||a.cell[1]-b.cell[1]||a.cell[0]-b.cell[0]||a.cell[2]-b.cell[2]);
      const limit=192;
      let selected=null;
      for(const {cell} of candidates.slice(0,limit)){
        game.aimAt(...cell);
        const r=game.heightTarget();
        seen.push({aim:cell,hit:r.hit,adjacent:r.adjacent,reason:r.reason,distance:r.distance});
        if(placing?r.canPlace&&r.adjacent[1]>100&&r.adjacent.join(',')!==excluded.join(',')
          :r.canMine&&r.hit[1]>100&&Math.hypot(r.hit[0]+.5-p.x,r.hit[2]+.5-p.z)>1.1){
          selected=r;break;
        }
      }
      return {position:p,exposedCandidates:candidates.length,limit,attempts:seen,selected};
    },{placing,excluded});
    accept(placing?'placementTarget':'miningTarget',{mode:'physical-exposed-search',position:{x,y,z},historicalAttempts:tried,...search});
    if(search.selected)return search.selected;
    await shot(placing?'target-failure-place.png':'target-failure-mine.png');
    throw Error('No reachable '+(placing?'placement':'mining')+' target at current stance after bounded actual ray search');
  };
  const before=await chooseTarget(false);
  await page.locator('#dig').tap();
  await wait(hit=>window.__mythwroughtTest.block(...hit)===0,before.hit);
  const minedOwners=(await snapshot()).lastEditMeshKeys;
  accept('mined',{cell:before.hit});
  const placement=await chooseTarget(true,before.hit);
  await page.locator('#place').tap();
  await wait(hit=>window.__mythwroughtTest.block(...hit)===3,placement.adjacent);
  const edited=await snapshot();
  assert.ok(edited.lastEditMeshKeys.some(k=>k.startsWith('sky:')));
  accept('minedAndPlaced',{removed:before.hit,placed:placement.adjacent,owners:edited.lastEditMeshKeys});
  await shot('05-edited-crown.png');
  const verifyEdits=()=>page.evaluate(([removed,placed])=>
    [window.__mythwroughtTest.block(...removed),window.__mythwroughtTest.block(...placed)],
    [before.hit,placement.adjacent]);

  if(editReturn){
    const editedOwners=[...new Set([...minedOwners,...edited.lastEditMeshKeys])].filter(key=>key.startsWith('sky:'));
    await doubleTap();
    await wait(()=>window.__mythwroughtTest.flightInfo().active);
    await page.locator('#scene').focus();
    // A legal placement can put a roof over the player. Use the game's
    // collision reader to choose a nearby departure column before flying up.
    const depart=await page.evaluate(async ceiling=>{
      const game=window.__mythwroughtTest;
      const release=document.querySelector('meta[data-mw-release]').dataset.mwRelease;
      const {collides}=await import('/src/voxel.mjs?mw-release='+release);
      const world={get:(...cell)=>game.block(...cell)};
      const start=game.flightInfo().position;
      const clearUp=(x,z)=>{
        for(let y=start.y;y<=ceiling+.55;y+=.2)if(collides(world,x,y,z))return false;
        return true;
      };
      if(clearUp(start.x,start.z))return null;
      for(const [dx,dz] of [[0,-2],[-2,0],[0,2],[2,0],[-2,-2],[2,-2],[-2,2],[2,2]]){
        const x=Math.floor(start.x)+dx,z=Math.floor(start.z)+dz;
        const moveX=x+.5-start.x,moveZ=z+.5-start.z;
        const span=Math.hypot(moveX,moveZ),steps=Math.ceil(span/.1);
        let open=true;
        for(let i=1;i<=steps&&open;i++)
          open=!collides(world,start.x+moveX*i/steps,start.y,start.z+moveZ*i/steps);
        if(open&&[.1,.5,.9].every(px=>[.1,.5,.9].every(pz=>clearUp(x+px,z+pz))))
          return {x,z,y:start.y};
      }
      throw Error('No clear departure column near the placed block');
    },130);
    if(depart){
      await flyTo(depart.x,depart.z,depart.y);
      accept('clearTakeoff',await flight());
    }
    await hold('e',height=>window.__mythwroughtTest.flightInfo().position.y>=height,130);
    await flyTo(-38,2,130);
    await aim(placement.adjacent[0],placement.adjacent[1],placement.adjacent[2]);
    await wait(keys=>{
      const {chunks}=window.__mythwroughtTest.snapshot();
      const d=document.querySelector('#scene').dataset;
      return keys.every(key=>!chunks.includes(key))&&Number(d.veilreachDistanceVertices)>0&&
        d.veilreachAtlas&&JSON.parse(d.veilreachAtlas).pending===false;
    },editedOwners);
    assert.deepEqual(await verifyEdits(),[0,3]);
    accept('editedOwnersRetired',{position:(await flight()).position,editedOwners,...await stats()});
    await shot('06-edits-from-distance.png');

    await flyTo(crown.x,crown.z,top);
    await doubleTap();
    await wait(()=>!window.__mythwroughtTest.flightInfo().active&&window.__mythwroughtTest.m5ObservedPose().onGround);
    await wait(keys=>keys.every(key=>window.__mythwroughtTest.snapshot().chunks.includes(key)),editedOwners);
    assert.deepEqual(await verifyEdits(),[0,3]);
    await aim(placement.adjacent[0],placement.adjacent[1],placement.adjacent[2]);
    accept('returnedToEdits',{position:(await flight()).position,edits:await verifyEdits()});
    await shot('07-edits-after-return.png');
  }

  const hasLossExtension=await page.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl2');
    const extension=gl.getExtension('WEBGL_lose_context');
    if(!extension)return false;
    window.__veilreachContextLoss=extension;
    extension.loseContext();
    return true;
  });
  assert.ok(hasLossExtension);
  await wait(()=>window.__mythwroughtTest.snapshot().graphics.lost);
  await page.evaluate(()=>window.__veilreachContextLoss.restoreContext());
  await wait(()=>window.__mythwroughtTest.snapshot().graphics.restoredCount>0&&
    Number(document.querySelector('#scene').dataset.upperMeshVertices)>0);
  assert.equal(await page.evaluate(cell=>window.__mythwroughtTest.block(...cell),before.hit),0);
  accept('contextRestored',await stats());

  await page.reload({waitUntil:'domcontentloaded'});
  await start();
  assert.deepEqual(await verifyEdits(),[0,3]);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),oldKey),oldSave);
  accept('reload',{edits:await verifyEdits(),historicalSaveUnchanged:true});
  await wait(()=>navigator.serviceWorker.controller!==null);
  const cached=await page.evaluate(async release=>{
    const cache=await caches.open('mythwrought-m5-shell-'+release);
    return (await cache.keys()).map(r=>new URL(r.url).pathname);
  },GAME_RELEASE);
  for(const name of ['distance','source','generation','flora','flight-stream'])assert.ok(cached.includes('/src/veilreach/'+name+'.mjs'));
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await start();
  assert.deepEqual(await verifyEdits(),[0,3]);
  await wait(()=>Number(document.querySelector('#scene').dataset.veilreachDistanceVertices)>0);
  accept('offlineColdBoot',{assets:cached.length,edits:await verifyEdits()});
  assert.deepEqual(report.errors,[]);
  report.pass=true;
}finally{
  report.final=await flight().catch(()=>null);
  await writeFile(join(out,'report.json'),JSON.stringify(report,null,2)+'\n');
  if(editReturn){
    const clip=page.video();
    await context.close();
    await clip.saveAs(join(out,'edit-return.webm'));
  }
  await browser.close();
}
