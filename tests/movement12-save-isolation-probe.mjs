import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const roots=[['prior',resolve('prior-production')],['candidate',process.cwd()]];
const report=[];
let root=roots[0][1];
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=resolve(root,pathname==='/'?'index.html':'.'+pathname);if(!file.startsWith(root+sep))throw Error('path');res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(file));}catch{res.writeHead(404).end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('artifacts/physics-save-diagnostic',{recursive:true});
try{
 for(const [label,path] of roots){
  root=path;
  const context=await browser.newContext({viewport:{width:667,height:375},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
  await page.addInitScript(()=>{if(localStorage.getItem('mythwrought-v002-selected-seed')===null)localStorage.setItem('mythwrought-v002-selected-seed','7');});
  const read=()=>page.evaluate(()=>({raw:localStorage.getItem('mythwrought-v002-world-179'),priorMap:localStorage.getItem('mythwrought-exploration-v1-7'),priorProfile:localStorage.getItem('mythwrought-v002-world-7-four-biomes-profile-v1'),priorWorld:localStorage.getItem('mythwrought-v002-world-7'),seed:window.__mythwroughtTest.m5ObservedPose().seed,generator:window.__mythwroughtTest.fourBiomeProfile()?.generator??null}));
  await page.goto(origin+'/index.html',{waitUntil:'load',timeout:90000});
  await page.waitForFunction(()=>Boolean(window.__mythwroughtTest),null,{timeout:90000});
  await page.waitForTimeout(6500);
  const beforeSwitch=await read();assert.equal(beforeSwitch.seed,7);
  await page.locator('#menu').click();await page.locator('#advancedMenu > summary').click();
  await page.locator('#seedInput').fill('179');await page.locator('#createExperimentalV5World').click();await page.locator('#closeHelp').click();
  const before=await read();assert.equal(before.seed,179);assert.equal(before.generator,'mythwrought-four-surface-regions-v5');assert.ok(before.raw);
  await page.locator('#miniMapButton').click();await page.locator('#closeExploration').click();
  await page.locator('#menu').click();await page.locator('#advancedMenu > summary').click();await page.locator('#save').click();
  const after=await read();
  const row={label,beforeSwitch,before,after,errors,canonicalUnchanged:before.raw===after.raw,otherSeedUnchanged:['priorMap','priorProfile','priorWorld'].every(k=>before[k]===after[k]),oldFixtureWouldReject:after.raw!==before.raw||Boolean(after.priorMap)||Boolean(after.priorProfile)};
  report.push(row);await writeFile('artifacts/physics-save-diagnostic/report.json',JSON.stringify(report,null,2));console.log('SAVE_DIAGNOSTIC',JSON.stringify(row));
  await context.close();
  assert.ok(row.canonicalUnchanged&&row.otherSeedUnchanged&&errors.length===0,'Actual save or isolation failure');
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
