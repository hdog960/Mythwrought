// Offline controls and a disposable static shell. No candidate, save, game or imported profile.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {lstat,realpath,mkdtemp} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {tmpdir} from 'node:os';
import {runInNewContext} from 'node:vm';
import {freshPrestigeProfile,installPrestigeShell,observePrestigeShell} from './helpers/civ-prestige-install.mjs';
import {retireSavedTab} from './helpers/civ-prestige-cold-custody-observed.mjs';

test('exclusive short parents and absent profile leaves, independent of the results tree',async()=>{
  const [a,b]=await Promise.all([freshPrestigeProfile(),freshPrestigeProfile()]);
  assert.notEqual(dirname(a),dirname(b));
  for(const path of [a,b]){
    assert.equal(dirname(dirname(path)),await realpath(process.env.MW_PRESTIGE_PROFILE_ROOT ?? tmpdir()));
    assert(path.length<=64);
    await assert.rejects(lstat(path),{code:'ENOENT'});
  }
  await assert.rejects(freshPrestigeProfile('relative'),/absolute/);
  const long=await mkdtemp(join(dirname(a),'x'.repeat(68)));
  await assert.rejects(freshPrestigeProfile(long),/short existing/);
});

test('control only: lost registration, redundant worker and foreign controller are distinct',async()=>{
  const origin='http://127.0.0.1:1234';
  const worker={scriptURL:origin+'/sw-m5.js',state:'installing'};
  const reg={scope:origin+'/',installing:worker};
  const sw={register:async()=>reg,getRegistration:async()=>undefined};
  const probe=()=>runInNewContext('('+observePrestigeShell+')({})',{navigator:{serviceWorker:sw},location:{origin},setTimeout});
  assert.equal((await probe()).state,'registration-disappeared');
  sw.getRegistration=async()=>reg;
  worker.state='redundant';
  assert.equal((await probe()).state,'worker-lost');
  worker.state='activated';reg.active=worker;reg.installing=null;sw.controller={...worker};
  await assert.rejects(probe(),/Unexpected shell worker/);
});

test('control only: an activated but partial or tampered cache cannot pass',async()=>{
  const origin='http://127.0.0.1:1234',worker={scriptURL:origin+'/sw-m5.js',state:'activated'};
  const reg={scope:origin+'/',active:worker};
  const sw={register:async()=>reg,getRegistration:async()=>reg,controller:worker};
  const cache={keys:async()=>[],match:async()=>new Response('wrong bytes')};
  const caches={keys:async()=>['mythwrought-m5-shell-control'],open:async()=>cache};
  const probe=()=>runInNewContext('('+observePrestigeShell+')(assets)',{
    navigator:{serviceWorker:sw},location:{origin},caches,URL,crypto,assets:{'./':'0'.repeat(64)}});
  await assert.rejects(probe(),/Incomplete shell/);
  cache.keys=async()=>[{url:origin+'/'}];
  await assert.rejects(probe(),/Changed cached asset/);
});

for(const noShell of [true,false])test(noShell?
  'static Chrome: zero shell requests, stop after two distinct refusals':
  'static Chrome: failed install, fresh slow install, then strict stopped-origin warm/cold custody',
  {skip:!process.env.CHROMIUM_EXECUTABLE_PATH,timeout:40000},async t=>{
  const {chromium}=createRequire(import.meta.url)('playwright');
  const sha=body=>createHash('sha256').update(body).digest('hex');
  const html='<title>offline control</title>';
  const worker=noShell?"self.oninstall=e=>e.waitUntil(Promise.reject(Error('abort before cache')))":`
    const cacheName='mythwrought-m5-shell-control';
    self.oninstall=e=>e.waitUntil((async()=>{
      await new Promise(done=>setTimeout(done,900));
      const cache=await caches.open(cacheName);
      for(const path of ['/','/index.html','/sw-m5.js']){
        const res=await fetch(path+'?mw-cache-install='+cacheName);
        if(res.headers.has('X-Test-Reject'))throw Error('injected install refusal');
        await cache.put(path,res);
      }
      await self.skipWaiting();
    })());
    self.onactivate=e=>e.waitUntil(clients.claim());
    self.onfetch=e=>{if(e.request.mode==='navigate')e.respondWith(caches.match('/'));};
  `;
  const assets={'./':sha(html),'./index.html':sha(html),'./sw-m5.js':sha(worker)};
  let reject=true,context,profile,custody;
  const server=createServer((req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/preboot')return res.end('<title>control</title>');
    if(reject && path==='/'){res.setHeader('X-Test-Reject','1');reject=false;}
    const script=path==='/sw-m5.js';
    res.setHeader('Content-Type',script?'text/javascript':'text/html');
    res.end(script?worker:html);
  });
  t.after(async()=>{await context?.close();server.close();});
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const origin='http://127.0.0.1:'+server.address().port,report={errors:[]},profiles=[];
  async function launch(label,fresh){
    if(label==='warm')({profile,custody}=fresh);
    profiles.push(profile);
    context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
    const page=context.pages()[0] ?? await context.newPage();
    page.on('pageerror',e=>report.errors.push(e.message));
    await custody.begin(page,label);
    return page;
  }
  const install=()=>installPrestigeShell({origin,server,assets,report,launch});
  if(noShell){
    await assert.rejects(install(),/registration-lost-before-shell/);
    t.diagnostic(JSON.stringify(report.shellAttempts.map(({state,shellRequests,elapsedMs})=>({state,shellRequests,elapsedMs}))));
    assert.deepEqual(report.shellAttempts.map(a=>a.shellRequests),[0,0]);
    assert.equal(new Set(profiles).size,2);
    await assert.rejects(install(),/already attempted/);
    assert.equal(profiles.length,2);
    return;
  }
  await install();
  const [failed,ok]=report.shellAttempts;
  t.diagnostic(JSON.stringify(report.shellAttempts.map(({refusedCustody,...r})=>r)));
  assert.equal(failed.reason,'atomic-install-aborted');
  assert.equal(failed.refusedCustody.launches.length,1);
  assert.notEqual(profiles[0],profiles[1]);
  assert.equal(ok.verified,3);
  assert.equal(ok.state,'activated');
  assert.equal(report.errors.length,0);
  for(const label of ['warm','cold']){
    const page=label==='warm'?context.pages()[0]:await launch(label);
    await context.setOffline(true);
    custody.observeNavigation(origin+'/?alpha-preview');
    const response=await page.goto(origin+'/?alpha-preview');
    assert(response.fromServiceWorker());
    assert.equal(sha(await response.body()),assets['./']);
    await page.waitForTimeout(2600); // let Chromium persist the Session as during a walk
    if(label==='warm')await retireSavedTab(page,origin);
    await context.close();
    await custody.closed(label);
    if(label==='warm'){
      await new Promise(done=>server.close(done));
      await assert.rejects(fetch(origin),e=>e.cause?.code==='ECONNREFUSED');
    }
  }
  assert.equal(profiles[2],profiles[1]);
  assert.equal(custody.data.launches.length,2);
  assert.equal(custody.data.launches[1].sessions.length,2);
});
