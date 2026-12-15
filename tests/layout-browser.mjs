// MYTHWROUGHT v0.05 mobile layout acceptance: real Chromium pixels and DOM bounds.
import assert from 'node:assert/strict';
import {WORLD_ASCENSION_LOWEST_STAIR_GENERATOR} from '../src/environment-ground.mjs';
import {V8_STORAGE_PREFIX,V8_ACTIVE_KEY} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
const origin=process.env.LAYOUT_ORIGIN??'http://127.0.0.1:4173/';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:932,height:430},deviceScaleFactor:1,hasTouch:true,isMobile:true});
const page=await context.newPage();
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
const sizes=[[568,320],[667,375],[844,390],[932,430],[1180,520]];
const inspect=async()=>page.evaluate(()=>{
  const bounds=sel=>document.querySelector(sel).getBoundingClientRect();
  const left=bounds('.grip.left'),right=bounds('.grip.right'),world=bounds('#scene');
  const app=bounds('.console');
  const parts=['#menu','#movePad','#jump','#dig','#place','#lookPad','#precision','[data-block="3"]','[data-block="4"]','[data-block="5"]'];
  return {left:{x:left.x,y:left.y,right:left.right,bottom:left.bottom},right:{x:right.x,y:right.y,right:right.right,bottom:right.bottom},
    world:{x:world.x,y:world.y,right:world.right,bottom:world.bottom,width:world.width,height:world.height},
    app:{x:app.x,y:app.y,right:app.right,bottom:app.bottom,width:app.width,height:app.height},
    windowHeight:window.innerHeight,visualHeight:window.visualViewport?.height,bodyScrollHeight:document.body.scrollHeight,
    loaded:document.querySelector('#scene').dataset.loadedChunks,
    gripWidth:Number(document.querySelector('#scene').dataset.gripWidth),
    rotate:getComputedStyle(document.querySelector('#rotate')).display,
    parts:parts.map(sel=>{const b=bounds(sel);return {sel,x:b.x,y:b.y,right:b.right,bottom:b.bottom,width:b.width,height:b.height};})
  };
});
try{
  await page.goto(origin,{waitUntil:'networkidle'});
  await page.waitForFunction(()=>Number(document.querySelector('#scene')?.dataset.loadedChunks)>=20,{timeout:20000});
  // The old archaic rune codepoints became empty tofu squares with several
  // mobile/system fonts. CSS-drawn diamonds must remain visible without fonts.
  const identity=await page.evaluate(()=>({
    titles:[...document.querySelectorAll('.grip .emblem')].map(e=>e.textContent.trim()),
    marks:[...document.querySelectorAll('.grip .emblem-mark')].map(e=>({
      width:e.getBoundingClientRect().width,
      border:getComputedStyle(e).borderTopStyle,
      hidden:e.getAttribute('aria-hidden')
    })),
    ornaments:[...document.querySelectorAll('.grip .ornament')].map(e=>e.textContent)
  }));
  assert.deepEqual(identity.titles,['MOVE','ACTION']);
  assert.equal(identity.marks.length,2);
  assert.ok(identity.marks.every(m=>m.width>=3&&m.border==='solid'&&m.hidden==='true'));
  assert.ok(identity.ornaments.every(s=>!/[ᚠ-ᛪ]/u.test(s)),'Unsupported runes leaked into controller header');
  await mkdir('artifacts',{recursive:true});
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(160);
    const d=await inspect();
    assert.equal(d.rotate,'none',`Unexpected landscape rotate overlay at ${width}x${height}`);
    assert.ok(d.app.bottom<=height+1,`Console extends below physical screen at ${width}x${height}: ${JSON.stringify(d)}`);
    assert.ok(d.app.height<=height+1,`Console height exceeds mobile viewport at ${width}x${height}`);
    assert.ok(d.world.width>=245,`World collapsed at ${width}x${height}`);
    assert.ok(d.world.width>=width*.45,`World too narrow at ${width}x${height}`);
    assert.ok(d.left.right<=d.world.x+3&&d.right.x>=d.world.right-3,`Controls overlap gameplay at ${width}x${height}`);
    assert.ok(Math.abs(d.left.right-d.world.x)<6&&Math.abs(d.right.x-d.world.right)<6,'Broken grip/world boundaries');
    assert.ok(d.left.x>=-1&&d.right.right<=d.app.right+1,'Grip extends beyond device');
    assert.ok(d.left.bottom<=height+1&&d.right.bottom<=height+1,`Grips clipped below screen at ${width}x${height}: ${JSON.stringify(d)}`);
    const footer=await page.locator('.bezel.foot').boundingBox();
    assert.ok(footer.y+footer.height<=height+1,`Footer clipped off-screen at ${width}x${height}`);
    // The live status must receive the full compact footer rather than
    // competing with the decorative prototype label. Test actual DOM pixels.
    const status=await page.evaluate(()=>{
      const foot=document.querySelector('.bezel.foot');
      const live=document.querySelector('#status');
      const badge=foot.querySelector('strong');
      const a=live.getBoundingClientRect(),b=foot.getBoundingClientRect();
      return {width:a.width,footWidth:b.width,within:a.left>=b.left-1&&a.right<=b.right+1,
        badgeDisplay:getComputedStyle(badge).display,overflow:getComputedStyle(live).textOverflow};
    });
    assert.ok(status.within&&status.width>0,'Live status escapes compact footer');
    assert.equal(status.overflow,'ellipsis','Status must truncate safely instead of covering viewport');
    if(width<=700&&height<=380){
      assert.equal(status.badgeDisplay,'none','Decorative prototype label steals compact status width');
      assert.ok(status.width>=status.footWidth-16,'Compact status does not use reclaimed footer width');
    }

    assert.ok(d.parts.find(p=>p.sel==='#precision').x<d.world.x,'Precision aim must be on left grip');
    assert.ok(d.parts.find(p=>p.sel==='#jump').x>=d.world.right,'Jump must be on right grip');
    for(const b of d.parts){
      const parent=['#menu','#movePad','#precision'].includes(b.sel)?d.left:d.right;
      assert.ok(b.x>=parent.x-3&&b.right<=parent.right+3,`${b.sel} escapes horizontal grip at ${width}x${height}`);
      assert.ok(b.y>=parent.y-3&&b.bottom<=parent.bottom+3,`${b.sel} escapes vertical grip at ${width}x${height}`);
      assert.ok(b.width>=28&&b.height>=28,`${b.sel} touch target too small at ${width}x${height}`);
    }
    if(width===568){
      // Reproduce the actual merged-main race: under slow GPU work the JS
      // resize handler may still hold the old 430px console/grip dimensions.
      // CSS must hard-cap both axes *before* another JS resize event arrives.
      await page.evaluate(()=>{
        const el=document.querySelector('.console');
        el.style.setProperty('--console-height','430px');
        el.style.setProperty('--grip-width','168px');
      });
      const stale=await inspect();
      assert.ok(stale.app.bottom<=height+1,'Stale JS height clipped compact landscape controls');
      assert.ok(stale.world.width>=245&&stale.world.width>=width*.45,
        'Stale JS grip width covered too much of compact world');
      assert.ok(stale.left.bottom<=height+1&&stale.right.bottom<=height+1,
        'Compact grips clipped when stale JS resize values persisted');
      await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
      await page.screenshot({path:'artifacts/mythwrought-v005-small-landscape.png'});
    }
    if(width===932)await page.screenshot({path:'artifacts/mythwrought-v005-regular-landscape.png'});
  }
  // Compact menu acceptance at actual iPhone 17 Pro Max CSS dimensions,
  // regular landscape and a small legacy viewport. Expand only by choice.
  for(const [width,height] of [[956,440],[932,430],[667,375],[568,320]]){
    await page.setViewportSize({width,height});
    await page.locator('#menu').click();
    const compact=await page.evaluate(()=>{
      const host=document.querySelector('.compact-menu'), advanced=document.querySelector('#advancedMenu');
      const selectors=['#closeHelp','#skySetDay','#skySetNight','#newWorld','#seedInput','#switchWorld','#advancedMenu > summary'];
      const outer=host.getBoundingClientRect();
       // Native closed details can retain layout rects. Check actual focus
       // and hit testing rather than treating DOM rects as visible pixels.
       const exposed=id=>{
         const el=document.querySelector(id),previous=document.activeElement;
         const b=el.getBoundingClientRect();
         const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
         el.focus({preventScroll:true});
         const focused=document.activeElement===el;
         if(focused)previous?.focus({preventScroll:true});
         return focused||Boolean(hit&&el.contains(hit));
       };
      return {width:innerWidth,height:innerHeight,scroll:host.scrollHeight,client:host.clientHeight,open:advanced.open,
        inside:selectors.every(id=>{
          const box=document.querySelector(id).getBoundingClientRect();
          return box.width>0&&box.height>0&&box.top>=outer.top-1&&box.bottom<=outer.bottom+1;
        }),advancedVisible:exposed('#runAudit'),
        oldVisible:exposed('#createFourBiomeWorld'),
        speed:document.querySelector('#g2bFlightProfile')!==null,
        toggleBesideRec:document.querySelector('#g2bFlightEnable').closest('header')===document.querySelector('#captureToggle').closest('header')};
    });
    assert.equal(compact.open,false,'Advanced unexpectedly expanded');
    assert.ok(compact.scroll<=compact.client+1&&compact.inside,'Compact menu requires scroll: '+JSON.stringify(compact));
    assert.equal(compact.advancedVisible,false,'Collapsed diagnostic is interactive');assert.equal(compact.oldVisible,false,'Collapsed legacy generator is interactive');
    assert.equal(compact.speed,false);assert.equal(compact.toggleBesideRec,true);
    await page.screenshot({path:'artifacts/compact-menu-'+width+'x'+height+'.png'});
    await page.locator('#advancedMenu > summary').click();
    assert.ok(await page.locator('#runAudit').isVisible(),'Diagnostic controls lost');
    assert.ok(await page.locator('#createFourBiomeWorld').isVisible(),'Legacy generator controls lost');
    assert.ok(await page.locator('#vaultBackup').isVisible(),'Recovery controls lost');
    assert.ok(await page.locator('#pack3Material').isVisible(),'Existing palette lost');
    await page.locator('#closeHelp').click();
    await page.locator('#menu').click();
    assert.equal(await page.locator('#advancedMenu').evaluate(el=>el.open),false);
    await page.locator('#closeHelp').click();
  }
  await page.setViewportSize({width:956,height:440});
  // Persist the ordinary seed using the actual SAVE control before comparing
  // bytes. A fresh default world may have no selected-seed key until saved.
  await page.locator('#menu').click();
  await page.locator('#advancedMenu > summary').click();
  await page.locator('#save').click();
  await page.locator('#closeHelp').click();
  const ordinaryBefore=await page.evaluate(()=>{
    const seed=localStorage.getItem('mythwrought-v002-selected-seed');
    return {seed,raw:localStorage.getItem('mythwrought-v002-world-'+seed)};
  });
  assert.ok(ordinaryBefore.seed&&ordinaryBefore.raw,'Ordinary fixture was not durably saved');
  const oldSeed=ordinaryBefore.seed;
  // The layout and save gate uses a known admissible released-world draw.
  // Both decisions still use the ordinary NEW WORLD menu and creation owner.
  const freshSeed=180;
  assert.notEqual(oldSeed,String(freshSeed));
  await page.evaluate(seed=>{
    const random=crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues=values=>{
      if (!(values instanceof Int32Array) || values.length!==1) return random(values);
      values[0]=seed;
      return values;
    };
  },freshSeed);
  await page.locator('#menu').click();
  page.once('dialog',dialog=>dialog.dismiss());
  await page.locator('#newWorld').click();
  assert.equal(await page.evaluate(()=>localStorage.getItem('mythwrought-v002-selected-seed')),oldSeed,'Canceled NEW WORLD changed selection');
  page.once('dialog',dialog=>dialog.accept());
  await page.locator('#newWorld').click();
  await page.waitForFunction(({prefix,activeKey})=>{
    const seed=localStorage.getItem(prefix+'mythwrought-v002-selected-seed');
    const game=window.__mythwroughtTest;
    return localStorage.getItem(activeKey)==='1'&&seed!==null&&String(game?.snapshot()?.seed)===seed&&
      Boolean(game?.fourBiomeProfile()?.generator);
  },{prefix:V8_STORAGE_PREFIX,activeKey:V8_ACTIVE_KEY},{timeout:180000});
  await page.waitForFunction(()=>Number(document.querySelector('#scene')?.dataset.loadedChunks)>0,null,{timeout:180000});
  const latest=await page.evaluate(({prefix,activeKey,oldSeed})=>{
    const seed=localStorage.getItem(prefix+'mythwrought-v002-selected-seed');
    return {seed,generator:window.__mythwroughtTest.fourBiomeProfile()?.generator,active:localStorage.getItem(activeKey),
      oldSeed:localStorage.getItem('mythwrought-v002-selected-seed'),oldRaw:localStorage.getItem('mythwrought-v002-world-'+oldSeed),
      actualSeed:String(window.__mythwroughtTest.snapshot().seed),canonical:localStorage.getItem(prefix+'mythwrought-v002-world-'+seed)};
  },{prefix:V8_STORAGE_PREFIX,activeKey:V8_ACTIVE_KEY,oldSeed});
  assert.equal(latest.generator,WORLD_ASCENSION_LOWEST_STAIR_GENERATOR,'Stock NEW WORLD must select the latest released generator');
  assert.equal(latest.seed,String(freshSeed));
  assert.equal(latest.active,'1');assert.equal(latest.actualSeed,latest.seed);
  assert.equal(latest.oldSeed,oldSeed);
  assert.equal(latest.oldRaw,ordinaryBefore.raw);
  assert.equal(JSON.parse(latest.canonical).schema,1);
  assert.equal(await page.locator('#help').isVisible(),false,'New world reload did not close menu');
  console.log('PASS compact menu / native Advanced / latest world creation '+JSON.stringify(latest));
  // Enlarged controllers must persist and not cover world on subsequent reloads.
  await page.setViewportSize({width:932,height:430});
  const before=await inspect();
  await page.locator('#menu').click();
  await page.locator('#advancedMenu > summary').click();
  await page.locator('#controlSize').selectOption('large');
  assert.equal(await page.evaluate(prefix=>localStorage.getItem(prefix+'mythwrought-v005-control-size'),V8_STORAGE_PREFIX),'large');
  await page.locator('#closeHelp').click();
  await page.waitForTimeout(120);
  const expanded=await inspect();
  assert.ok(expanded.gripWidth>before.gripWidth,'Large grip setting made no difference');
  assert.ok(expanded.world.width>=932*.45,'Large grip obstructed center viewport');
  await page.screenshot({path:'artifacts/mythwrought-v005-large-landscape.png'});
  await page.reload({waitUntil:'networkidle',timeout:90000});
  await page.waitForFunction(()=>Number(document.querySelector('#scene')?.dataset.loadedChunks)>0);
  await page.locator('#menu').click();
  await page.locator('#advancedMenu > summary').click();
  assert.equal(await page.locator('#controlSize').inputValue(),'large','Grip setting not remembered');
  await page.locator('#closeHelp').click();
  // Simulate landscape safe insets: responsive width calculation must respect CSS padding.
  await page.addStyleTag({content:'.console{padding-left:22px!important;padding-right:28px!important}'});
  await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
  await page.waitForTimeout(80);
  const inset=await inspect();
  assert.ok(inset.left.x>=21,'Left controller ignored safe inset');
  assert.ok(inset.right.right<=932-27,'Right controller ignored safe inset');
  assert.ok(inset.world.width>350,'Safe inset collapsed world');
  assert.deepEqual(errors,[],'Browser exceptions');
  console.log('PASS v0.05 device-size grip layouts, art treatment and control accessibility');
}finally{await browser.close();}
