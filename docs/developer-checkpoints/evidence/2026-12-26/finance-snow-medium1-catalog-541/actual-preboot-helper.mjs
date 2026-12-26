// Preboot only. Never restart a mounted world, gameplay, Save or cold custody.
import assert from 'node:assert/strict';
import {mkdtemp,realpath} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename,dirname,isAbsolute,join} from 'node:path';
import {startColdCustody} from './civ-prestige-cold-custody-observed.mjs';

export async function freshPrestigeProfile(root=process.env.MW_PRESTIGE_PROFILE_ROOT ?? tmpdir()){
  assert(isAbsolute(root),'Use an absolute, private MW_PRESTIGE_PROFILE_ROOT');
  const parent=await realpath(root);
  const candidate=join(parent,'mw-XXXXXX','p');
  // Leave Windows headroom for Chrome's nested CacheStorage names. Linux
  // additionally limits the socket name in bytes, including its directory.
  assert(candidate.length<=64 && (process.platform!=='linux' ||
    Buffer.byteLength(join(candidate,'SingletonSocket'))<=107),
    'Set MW_PRESTIGE_PROFILE_ROOT to a short existing private directory');
  // Only the parent exists. startColdCustody independently checks ENOENT.
  return join(await mkdtemp(join(parent,'mw-')),'p');
}

// Runs in the actual preboot document. Idle requests and an empty cache
// cannot tell us that installation has failed. Observe the registered worker.
export async function observePrestigeShell(assets){
  const sw=navigator.serviceWorker;
  const reg=await sw.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});
  const first=reg.installing || reg.waiting || reg.active;
  let missing=false;
  for(;;){
    const live=await sw.getRegistration('/');
    if((live && live!==reg) || reg.scope!==location.origin+'/')throw Error('Unexpected registration');
    const worker=reg.installing || reg.waiting || reg.active;
    if(!live || !worker || worker.state==='redundant'){
      // Confirm a lost slot across polls unless Chrome already marked it redundant.
      if(missing || first?.state==='redundant')
        return {state:live?'worker-lost':'registration-disappeared',worker:first?.state};
      missing=true;
      await new Promise(done=>setTimeout(done,150));
      continue;
    }
    missing=false;
    if(worker!==first || worker.scriptURL!==location.origin+'/sw-m5.js' ||
       (sw.controller && sw.controller!==worker))throw Error('Unexpected shell worker');
    if(reg.active===worker && sw.controller===worker && worker.state==='activated')break;
    await new Promise(done=>setTimeout(done,150));
  }
  // Only these two staged updater files are outside sw-m5's SOURCE_ASSETS.
  const entries=Object.entries(assets).filter(([k])=>k!=='./src/nonblock/stage-offline.mjs' && k!=='./sw-nonblock-stage.js');
  const names=await caches.keys();
  if(names.length!==1 || !names[0].startsWith('mythwrought-m5-shell-'))throw Error('Unexpected shell cache');
  const cache=await caches.open(names[0]);
  const keys=new Set((await cache.keys()).map(r=>r.url));
  if(keys.size!==entries.length)throw Error('Incomplete shell cache');
  for(let i=0;i<entries.length;i+=6){
    await Promise.all(entries.slice(i,i+6).map(async ([key,expected])=>{
      const url=new URL(key,location.origin+'/').href;
      if(!keys.has(url))throw Error('Missing cached asset '+key);
      const response=await cache.match(url);
      if(!response?.ok)throw Error('Unreadable cached asset '+key);
      const bytes=await crypto.subtle.digest('SHA-256',await response.arrayBuffer());
      if(Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('')!==expected)
        throw Error('Changed cached asset '+key);
    }));
  }
  return {state:'activated',cache:names[0],verified:keys.size};
}

export async function installPrestigeShell({origin,server,assets,report,launch}){
  assert(!report.shellAttempts && !report.custody,'Warm preboot already attempted');
  const attempts=report.shellAttempts=[];
  const deadline=performance.now()+180000;
  for(let i=0;i<2;i++){
    assert(performance.now()<deadline,'Shell install budget expired');
    const profile=await freshPrestigeProfile();
    const custody=await startColdCustody(profile,origin);
    report.custody=custody.data;
    const row={profileId:basename(dirname(profile)),shellRequests:0};
    attempts.push(row);
    console.log('Prestige preboot profile',profile);
    const page=await launch('warm',{profile,custody});
    custody.observeNavigation(origin+'/preboot');
    const remaining=deadline-performance.now();
    assert(remaining>0,'Shell install budget expired');
    const response=await page.goto(origin+'/preboot',{timeout:Math.min(30000,remaining)});
    assert(response?.status()===200 && !response.fromServiceWorker() && page.url()===origin+'/preboot');
    const observe=(req,res)=>{
      if(!new URL(req.url,origin).searchParams.has('mw-cache-install'))return;
      row.shellRequests++;
      res.once('finish',()=>{if(res.statusCode!==200)row.httpFailure=res.statusCode;});
    };
    const began=performance.now();
    let timer;
    server.on('request',observe);
    try{
      assert(began<deadline,'Shell install budget expired');
      Object.assign(row,await Promise.race([page.evaluate(observePrestigeShell,assets),
        new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Shell install deadline')),deadline-began);})]));
    }finally{
      clearTimeout(timer);
      server.off('request',observe);
      row.elapsedMs=Math.round(performance.now()-began);
    }
    if(row.state==='activated'){
      assert(row.shellRequests && !row.httpFailure,'Unverified shell responses');
      return;
    }
    assert(['registration-disappeared','worker-lost'].includes(row.state));
    row.reason=row.shellRequests?'atomic-install-aborted':'registration-lost-before-shell';
    console.warn('Prestige preboot refused',row);
    if(i || row.httpFailure || report.errors.length || performance.now()>=deadline)
      throw Error(row.reason);
    // Preserve the failed visit independently. Never carry its cookies,
    // cache, launch array or History into the successful warm/cold pair.
    await page.context().close();
    await custody.closed('warm');
    row.refusedCustody=custody.data;
    const [visit]=custody.data.launches;
    for(const log of [visit.navigationStarts,visit.requests,visit.responses,visit.visits])
      assert.deepEqual(log.map(v=>v.url),[origin+'/preboot'],'Unexpected failed-profile navigation');
  }
}
