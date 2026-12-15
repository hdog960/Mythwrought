import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {extname,resolve,sep} from 'node:path';
import {describeCandidateObject} from '../src/nonblock/candidate-scene.mjs';
import {waitForStagedController} from './helpers/nonblock-staged-controller.mjs';

const {chromium}=createRequire(import.meta.url)('playwright');
const root=process.cwd();
const prefix='mythwrought-nonblock-stage-shell-';
const manifestPath='nonblock-stage-assets.json';
const directory=process.env.NONBLOCK_RECOVERY_ARTIFACT_DIR??'artifacts/nonblock-cache-recovery';
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const originalWorker=await readFile('sw-nonblock-stage.js','utf8');
const originalManifest=JSON.parse(await readFile(manifestPath,'utf8'));
const version=originalManifest.version;
const increment=(release,offset)=>release.replace(/v(\d+)$/,(_,n)=>'v'+(Number(n)+offset));
const rejectedVersion=increment(version,1),next=increment(version,2);
const futureBank=prefix+increment(version,3);
function updateWorker(target){
  return originalWorker
    .replace(/const STAGE_PREVIOUS_VERSION='[^']+'/, "const STAGE_PREVIOUS_VERSION='"+version+"'")
    .replace("const STAGE_VERSION='"+version+"'","const STAGE_VERSION='"+target+"'");
}
const reusedWorker=originalWorker+'\n/* another worker under the published version */\n';
const brokenWorker=updateWorker(rejectedVersion);
const repairedWorker=updateWorker(next)+`
// Identify this synthetic candidate while it is still installing.
self.addEventListener('install',event=>{
  event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
    for(const client of clients){
      client.postMessage({type:'verify-staged-recovery-installer',version:STAGE_VERSION});
    }
  }));
});
self.addEventListener('message',event=>{
  if(event.data==='verify-staged-recovery-controller')event.ports[0]?.postMessage(STAGE_VERSION);
});
`;
const releases={
  reused:{version,worker:reusedWorker},
  broken:{version:rejectedVersion,worker:brokenWorker},
  updated:{version:next,worker:repairedWorker}
};
const updateManifest=({version:release,worker})=>({
  version:release,assets:{...originalManifest.assets,'./sw-nonblock-stage.js':digest(worker)}
});
const contentTypes={'.html':'text/html','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript',
  '.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml','.png':'image/png'};
let publish='original';
let alteredResponseCount=0;
const transport={requests:[],installs:{},offlineResponses:0,workerErrors:[],workerVersions:[],workerConsole:[]};
function observeResponse({url,pathname,publication,status,headers,body,destination}){
  const cache=url.searchParams.get('mw-cache-install');
  const at=new Date().toISOString();
  if(cache){
    const counts=transport.installs[publication+':'+cache]??={requests:0,failures:[],sample:[]};
    counts.requests++;
    if(status!==200)counts.failures.push({at,pathname,status});
    counts.sample.push({at,pathname,status});
    if(counts.sample.length>12)counts.sample.shift();
  }
  if(pathname==='/sw-nonblock-stage.js'||pathname==='/'+manifestPath){
    transport.requests.push({at,path:url.pathname+url.search,destination,publication,status,headers,
      sha256:body&&digest(body),bytes:body?.length});
  }
}
const server=createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const pathname=decodeURIComponent(url.pathname);
  const file=resolve(root,pathname==='/'?'index.html':'.'+pathname);
  if(!file.startsWith(root+sep)){res.writeHead(403).end();return;}
  const publication=publish;
  const destination=req.headers['sec-fetch-dest'];
  if(publication==='disconnected'){
    // Browser-side offline emulation may still allow background worker script
    // requests outside the page. Withdraw the fixture responses for installs.
    const headers={'Cache-Control':'no-store'};
    transport.offlineResponses++;
    observeResponse({url,pathname,publication,status:503,headers,destination});
    res.writeHead(503,headers).end();
    return;
  }
  try{
    let body=await readFile(file);
    if(publication!=='original'){
      const release=releases[publication];
      if(pathname==='/sw-nonblock-stage.js')body=Buffer.from(release.worker);
      if(pathname==='/'+manifestPath)body=Buffer.from(JSON.stringify(updateManifest(release))+'\n');
      if(publication==='broken'&&pathname==='/src/nonblock/candidate-effects.mjs'){
        body=Buffer.concat([body,Buffer.from('\n/* deliberately mismatched staged publish bytes */\n')]);
        alteredResponseCount++;
      }
    }
    const headers={'Content-Type':contentTypes[extname(file)]??'application/octet-stream','Cache-Control':'no-store'};
    observeResponse({url,pathname,publication,status:200,headers,body,destination});
    res.writeHead(200,headers).end(body);
  }catch{
    observeResponse({url,pathname,publication,status:404,destination});
    res.writeHead(404).end();
  }
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const layout=[
  {sceneId:'scene48:single-wildflower',anchor:[10,9,7]},
  {sceneId:'scene36:rope-coil',anchor:[11,9,8],variant:1}
];
const victim=describeCandidateObject(179,layout[0]).instanceKey;
const route=origin+'/?nonblock-stage='+encodeURIComponent(JSON.stringify(layout))+'&nonblock-offline=1';
const worldKey='mythwrought-v002-world-179';
const saved=JSON.stringify({schema:1,seed:179,edits:[[100,12,100,3]]});
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,args:[
  '--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'
]});
const captures=[];
try{
  const context=await browser.newContext({
    viewport:{width:932,height:430},hasTouch:true,isMobile:true,deviceScaleFactor:1,serviceWorkers:'allow',
    storageState:{cookies:[],origins:[{origin,localStorage:[{name:worldKey,value:saved}]}]}
  });
  const attachWorkerDiagnostics=async tab=>{
    const session=await context.newCDPSession(tab);
    session.on('ServiceWorker.workerErrorReported',event=>{
      transport.workerErrors.push({at:new Date().toISOString(),publication:publish,...event.errorMessage});
    });
    session.on('ServiceWorker.workerVersionUpdated',event=>{
      transport.workerVersions.push({at:new Date().toISOString(),publication:publish,versions:event.versions});
    });
    await session.send('ServiceWorker.enable');
  };
  context.on('console',message=>{
    if(!message.page()&&['error','warning'].includes(message.type())){
      transport.workerConsole.push({at:new Date().toISOString(),publication:publish,text:message.text(),
        location:message.location()});
    }
  });
  const page=await context.newPage();
  await attachWorkerDiagnostics(page);
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  // A newer installation can have started filling a bank while an older
  // worker still owns the scope. Activation may only prune superseded banks.
  await page.goto(origin+'/'+manifestPath);
  await page.evaluate(async key=>{
    const bank=await caches.open(key);
    await bank.put(new URL('/__future-bank',location.href),new Response('pending'));
  },futureBank);
  await page.goto(route);
  const count=(tab,n)=>tab.waitForFunction(value=>{
    const c=document.querySelector('#scene').dataset;
    return Number(c.nonblockInstances)===value&&Number(c.loadedChunks)===25;
  },n,{timeout:45000});
  await count(page,2);
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.scriptURL.endsWith(
    '/sw-nonblock-stage.js?nonblock-staging=1'),null,{timeout:45000});
  await page.evaluate(()=>{
    window.__mythwroughtTest.teleport(10.5,5.5);
    window.__mythwroughtTest.aimAtStagedPoint(10.58387,9.6238,7.5254);
  });
  await page.waitForFunction(key=>document.querySelector('#scene').dataset.nonblockTarget===key,victim);
  await page.locator('#dig').tap();
  await count(page,1);
  const originalTombstone=await page.evaluate(()=>localStorage.getItem('mythwrought:nonblock-stage:v1:legacy:179'));
  assert.deepEqual(JSON.parse(originalTombstone).tombstones,[victim]);
  const banks=tab=>tab.evaluate(prefix=>caches.keys().then(keys=>
    keys.filter(key=>key.startsWith(prefix)).sort()),prefix);
  const oldBank=prefix+version,newBank=prefix+next;
  async function verifyCompleteBanks(tab,expected){
    const cached=await tab.evaluate(async({expected,path})=>{
      const results=[];
      for(const {key,version} of expected){
        if(!await caches.has(key))throw new Error('Missing installed bank '+key);
        const bank=await caches.open(key);
        const manifestUrl=new URL(path,location.href);
        const asset=await bank.match(manifestUrl);
        const artifact=await asset?.json();
        const worker=await bank.match(new URL('sw-nonblock-stage.js',location.href));
        const hash=worker&&new Uint8Array(await crypto.subtle.digest('SHA-256',await worker.arrayBuffer()));
        const sha=hash&&[...hash].map(value=>value.toString(16).padStart(2,'0')).join('');
        const entries=new Set((await bank.keys()).map(request=>request.url));
        const assets=Object.keys(artifact?.assets??{});
        const completeShell=entries.delete(manifestUrl.href)&&entries.size===assets.length&&
          assets.every(assetPath=>entries.has(new URL(assetPath,location.href).href));
        if(artifact?.version!==version||!completeShell)
          throw new Error('Incomplete installed bank '+key+' ('+entries.size+' assets, '+(artifact?.version??'missing manifest')+')');
        results.push({key,version:artifact.version,workerMatchesManifest:sha===artifact.assets['./sw-nonblock-stage.js']});
      }
      return results;
    },{expected,path:manifestPath});
    assert.deepEqual(cached,expected.map(bank=>({...bank,workerMatchesManifest:true})));
  }
  assert.deepEqual(await banks(page),[oldBank,futureBank].sort());
  async function triggerUpdate(tab){
    return tab.evaluate(async()=>{
      const registration=await navigator.serviceWorker.getRegistration();
      return new Promise((resolve,reject)=>{
        const timer=setTimeout(()=>reject(new Error('Timed out waiting for an update state')),40000);
        registration.addEventListener('updatefound',()=>{
          const candidate=registration.installing;
          const status=()=>{
            if(candidate.state==='activated'||candidate.state==='redundant'){
              clearTimeout(timer);
              resolve(candidate.state);
            }
          };
          candidate.addEventListener('statechange',status);
          status();
        },{once:true});
        registration.update().catch(error=>{clearTimeout(timer);reject(error);});
      });
    });
  }
  publish='reused';
  assert.equal(await triggerUpdate(page),'redundant');
  assert.deepEqual(await banks(page),[oldBank,futureBank].sort());
  assert.equal(await page.evaluate(async({key,path})=>{
    const cache=await caches.open(key);
    const artifact=await cache.match(new URL(path,location.href));
    return (await artifact?.json())?.version;
  },{key:oldBank,path:manifestPath}),version);
  publish='broken';
  assert.equal(await triggerUpdate(page),'redundant');
  assert.ok(alteredResponseCount>0);
  assert.deepEqual(await banks(page),[oldBank,futureBank].sort());
  publish='disconnected';
  await page.close();

  await context.setOffline(true);
  const retained=await context.newPage();
  await attachWorkerDiagnostics(retained);
  retained.on('pageerror',error=>errors.push(error.message));
  assert.equal((await retained.goto(route)).fromServiceWorker(),true);
  await count(retained,1);
  assert.equal(await retained.evaluate(key=>localStorage.getItem(key),worldKey),saved);
  await retained.evaluate(()=>{
    window.__mythwroughtTest.teleport(11.5,6.5);
    window.__mythwroughtTest.aimAtStagedPoint(11.6,9.11,8.53);
  });
  await mkdir(directory,{recursive:true});
  const file=directory+'/previous-good-offline-932x430.png';
  const bytes=await retained.screenshot({path:file});
  assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[932,430]);
  captures.push({file,sha256:digest(bytes),width:932,height:430});
  assert.equal(await retained.evaluate(()=>localStorage.getItem('mythwrought:nonblock-stage:v1:legacy:179')),originalTombstone);

  await context.setOffline(false);
  publish='updated';
  const repairedWorkerSha256=digest(repairedWorker);
  const repair=await retained.evaluate(waitForStagedController,{
    expected:next,repairedWorkerSha256
  }).catch(async error=>{
    await writeFile(directory+'/repair-controller-failure.txt',String(error.stack??error)+'\n');
    throw error;
  });
  await writeFile(directory+'/repair-controller.json',JSON.stringify(repair,null,2)+'\n');
  assert.ok(repair.candidates.some(candidate=>candidate.version===next),'The repaired installer did not identify itself');
  assert.ok(transport.requests.some(request=>request.publication==='updated'&&request.destination==='serviceworker'&&
    request.path==='/sw-nonblock-stage.js?nonblock-staging=1'&&request.status===200&&request.sha256===repairedWorkerSha256),
    'Chromium did not request the exact repaired worker script outside the page');
  assert.deepEqual(await banks(retained),[oldBank,newBank,futureBank].sort());
  const expectedBanks=[{key:oldBank,version},{key:newBank,version:next}];
  await verifyCompleteBanks(retained,expectedBanks);
  publish='disconnected';
  await retained.close();
  await context.setOffline(true);
  const updated=await context.newPage();
  updated.on('pageerror',error=>errors.push(error.message));
  assert.equal((await updated.goto(route)).fromServiceWorker(),true);
  await count(updated,1);
  await updated.evaluate(waitForStagedController,{expected:next});
  assert.deepEqual(await banks(updated),[oldBank,newBank,futureBank].sort());
  assert.equal(await updated.evaluate(async key=>{
    const response=await caches.match(new URL('/__future-bank',location.href),{cacheName:key});
    return response?.text();
  },futureBank),'pending');
  await verifyCompleteBanks(updated,expectedBanks);
  assert.equal(await updated.evaluate(key=>localStorage.getItem(key),worldKey),saved);
  assert.equal(await updated.evaluate(()=>localStorage.getItem('mythwrought:nonblock-stage:v1:legacy:179')),originalTombstone);
  assert.deepEqual(errors,[]);
  await context.close();
}finally{
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
  await mkdir(directory,{recursive:true});
  await writeFile(directory+'/repair-worker-transport.json',JSON.stringify(transport,null,2)+'\n');
}
const paths=['sw-nonblock-stage.js',manifestPath,'tests/nonblock-cache-recovery-browser.mjs',
  'tests/helpers/nonblock-staged-controller.mjs'];
const sourceSha256=Object.fromEntries(await Promise.all(paths.map(async path=>[path,digest(await readFile(path))])));
await writeFile(directory+'/manifest.json',JSON.stringify({
  version,attemptedVersion:rejectedVersion,repairedVersion:next,rejectedVersionReuse:true,rejectedMismatchedAsset:true,previousShellOpenedOffline:true,
  retainedTwoVerifiedBanks:true,preservedFutureBank:true,repairedShellOpenedOffline:true,schema1SaveBytesUnchanged:true,captures,sourceSha256
},null,2)+'\n');
console.log('PASS staged cache rejected version reuse and invalid assets; both verified banks opened offline');
