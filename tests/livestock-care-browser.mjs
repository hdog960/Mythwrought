import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
import {mobSaveKey} from '../src/mobs/live-game.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:640,height:300},hasTouch:true,isMobile:true});
const page=await context.newPage();
const seed=179,key=worldSlotKey(seed),rosterKey=mobSaveKey(seed);
const save=JSON.stringify({schema:1,seed,edits:[]});
const report={seed,browser:browser.version(),errors:[]};
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:90000,polling:120});
page.on('pageerror',error=>report.errors.push(error.message));
try{
  await page.addInitScript(({selection,key,save,seed})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,String(seed));
    localStorage.setItem(key,save);
  },{selection:SELECTED_SEED_KEY,key,save,seed});
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4211/')+'?alpha-preview');
  await wait(()=>window.__mythwroughtTest&&Number(document.querySelector('#scene').dataset.loadedChunks)>=15);
  await page.locator('#menu').click();
  await page.locator('#advancedMenu summary').click();
  const pasture=await page.evaluate(()=>{
    const game=window.__mythwroughtTest;
    const player=game.m5ObservedPose();
    const cx=Math.floor(player.x),cz=Math.floor(player.z);
    for(let dx=-12;dx<=12;dx++)for(let dz=-12;dz<=12;dz++){
      const x=cx+dx,z=cz+dz;
      for(let y=1;y<22;y++){
        if(game.block(x,y,z)!==1)continue;
        const open=[0,1,2].every(step=>game.block(x,y,z+step)===1&&
          game.block(x,y+1,z+step)===0&&game.block(x,y+2,z+step)===0);
        if(open)return [x,y+1,z];
      }
    }
    return null;
  });
  assert.ok(pasture,'Natural pasture is required for this witness');
  await page.evaluate(point=>{
    window.__mythwroughtTest.teleportCave(...point);
    window.__mythwroughtTest.setOrientation(0,0);
  },pasture);
  await wait(()=>window.__mythwroughtTest.flightInfo().resident);
  const cow=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceFixture('cow',{freeze:false}));
  const graze=page.getByRole('button',{name:'GRAZE OWNED ANIMAL'});
  await page.locator('#mobInteract').click();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow tamed/);
  await graze.click();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow grazed on natural pasture/);
  const readRoster=()=>page.evaluate(key=>JSON.parse(JSON.parse(localStorage.getItem(key)).payload),rosterKey);
  const care=(await readRoster()).livestockCare.find(row=>row[0]===cow.entityId);
  assert.ok(care?.[1]>0);
  await page.reload({waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.deepEqual((await readRoster()).livestockCare,[care]);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),key),save);
  assert.deepEqual(report.errors,[]);
  report.pass=true;
  report.pasture=pasture;
  report.care=care;
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  console.log('Owned Cow grazed on stock terrain and the exact care record reopened');
}finally{
  await writeFile(process.env.LIVESTOCK_REPORT??'/tmp/mythwrought-v514-pasture-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
