import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {lstat,readFile,readdir} from 'node:fs/promises';
import {join} from 'node:path';

const schema='mythwrought.prestige-cold-custody.v1';
const sha=b=>createHash('sha256').update(b).digest('hex');
const helperSha256=sha(await readFile(new URL(import.meta.url)));
const launcherSha256=sha(await readFile(new URL('../civ-prestige-initial-road-browser.mjs',import.meta.url)));
const endpoints=origin=>[origin+'/preboot',origin+'/?alpha-preview'];

// Keep the profile and its entire history. Only an inert tab should be open
// at shutdown, so Chromium cannot restore the saved app before CDP attaches.
function assertBlank(context){
  assert(context.pages().length && context.pages().every(p=>p.url()==='about:blank'),'unexpected startup page');
}
export async function retireSavedTab(page,origin){
  const context=page.context();
  assert.equal(page.url(),endpoints(origin)[1]);
  const keeper=await context.newPage();
  assert.equal(keeper.url(),'about:blank');
  await page.close();
  assert(!keeper.isClosed());
  assertBlank(context);
}

async function historyPin(profile){
  const path=join(profile,'Default/History');
  assert((await lstat(path)).isFile());
  for(const ext of ['-wal','-journal']){
    const info=await lstat(path+ext).catch(e=>{if(e.code!=='ENOENT')throw e});
    assert(!info || (info.isFile() && info.size===0),'unsettled History');
  }
  return sha(await readFile(path));
}

// Preserve multiplicity, including automatic same-URL restores before CDP.
// Only closed profiles are read. A fourth row is sufficient to refuse.
export async function readDocumentHistory(profile,c){
  const {DatabaseSync}=await import('node:sqlite');
  const pin=c.launches[1].historySha256;
  assert.equal(await historyPin(profile),pin,'changed closed History');
  const db=new DatabaseSync(join(profile,'Default/History'),{readOnly:true});
  try{
    const rows=db.prepare(`SELECT v.id, u.url, v.visit_time-11644473600000000 AS visitUs,
      (v.transition & 255) AS core FROM visits v LEFT JOIN urls u ON u.id=v.url
      ORDER BY v.id LIMIT 4`).all();
    assert.equal(rows.length,3,'unexpected History visit count');
    assert(rows.every(row=>endpoints(c.origin).includes(row.url)),'foreign History visit');
    return {sha256:pin,rows};
  }finally{db.close()}
}

export async function readSessions(profile){
  const dir=join(profile,'Default/Sessions');
  const names=(await readdir(dir)).filter(n=>/^Session_\d+$/.test(n)).sort();
  return Promise.all(names.map(async name=>{
    const path=join(dir,name);
    const info=await lstat(path);
    assert(info.isFile());
    const bytes=await readFile(path);
    const visits=[...new Set(bytes.toString('latin1').match(/http:\/\/127[.]0[.]0[.]1:[0-9]+\/(?:preboot|[?]alpha-preview)/g))];
    return {name,bytes:bytes.length,sha256:sha(bytes),createdMs:info.birthtimeMs,modifiedMs:info.mtimeMs,visits};
  }));
}

// The normal report digest covers the producer, both launches and the raw-file pins.
export async function startColdCustody(profile,origin){
  await assert.rejects(lstat(profile),{code:'ENOENT'});
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  const launches=[],allowed=endpoints(origin);
  const data={schema,origin,profileAbsentMs:Date.now(),launcherSha256,helperSha256,launches};
  // No request headers, response bodies, query arguments or unexpected URLs.
  const safe=url=>allowed.includes(url)?url:'unexpected';
  return {
    data,
    async begin(page,label){
      assert.equal(label,['warm','cold'][launches.length]);
      if(launches.length)assert(launches[0].closedMs);
      assertBlank(page.context());
      const row={label,startedMs:Date.now(),requests:[],responses:[],visits:[]};
      launches.push(row);
      const cdp=await page.context().newCDPSession(page);
      cdp.on('Network.requestWillBeSent',({type,requestId,request})=>{
        if(type==='Document')row.requests.push({requestId,method:request.method,url:safe(request.url),ms:Date.now()});
      });
      cdp.on('Network.responseReceived',({type,requestId,response})=>{
        if(type==='Document')row.responses.push({requestId,url:safe(response.url),status:response.status,
          serviceWorker:response.fromServiceWorker===true,ms:Date.now()});
      });
      cdp.on('Page.frameNavigated',({frame})=>{
        if(!frame.parentId)row.visits.push({url:safe(frame.url),ms:Date.now()});
      });
      await Promise.all([cdp.send('Page.enable'),cdp.send('Network.enable')]);
    },
    async navigate(page,url,options){
      const row=launches.at(-1);
      assert(row && !row.closedMs && allowed.includes(url),'unexpected navigation intent');
      (row.navigationStarts??=[]).push({url,ms:Date.now()});
      return page.goto(url,options);
    },
    async closed(label){
      const row=launches.at(-1);
      assert(row && row.label===label && !row.closedMs);
      row.closedMs=Date.now();
      row.sessions=await readSessions(profile);
      if(label==='cold'){
        row.historySha256=await historyPin(profile);
        const documentHistory=await readDocumentHistory(profile,data);
        checkColdCustody(data,{sessions:row.sessions,launcherSha256,documentHistory});
      }
    }
  };
}

export function checkColdCustody(c,audit){
  assert(c?.schema===schema,'missing fresh browser custody');
  // These exact earlier recorder builds retain the same strict request-based
  // History chronology when navigationStarts was not used. No arbitrary
  // recorder hash or alternate chronology is accepted.
  const reviewedLegacy=new Set(['8410b48e6751d304b5cec87fc6481ccc46f5602ff5b8fb29f0afcc1ec66cb628','f25a5aad5e71f6b08ebbeace5b6889d0a561f8e9132ea6498deaf3207c3667f6','0f43185ebcb56490edb87268216603bbe15a5410af28146244b759fc8d801906']);
  assert(c.helperSha256===helperSha256 || (reviewedLegacy.has(c.helperSha256)&&Array.isArray(c.launches)&&c.launches.every(row=>row.navigationStarts===undefined)),'unrecognized cold custody recorder');
  assert.equal(c.launcherSha256,launcherSha256);
  assert.equal(audit.launcherSha256,launcherSha256);
  assert.match(c.origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  const urls=endpoints(c.origin);
  assert.equal(c.launches.length,2);
  assert.equal(audit.sessions.length,2);
  assert.notEqual(audit.sessions[0].sha256,audit.sessions[1].sha256);
  assert.notEqual(audit.sessions[0].name,audit.sessions[1].name);
  for(const session of audit.sessions){
    assert.match(session.name,/^Session_\d+$/);
    assert.match(session.sha256,/^[a-f0-9]{64}$/);
    assert(Number.isSafeInteger(session.bytes) && session.bytes>0);
  }
  let prior=0;
  function advance(ms){
    assert(Number.isSafeInteger(ms) && ms>0 && ms>=prior,'invalid custody chronology');
    prior=ms;
  }
  advance(c.profileAbsentMs);
  for(const [i,row] of c.launches.entries()){
    assert.equal(row.label,['warm','cold'][i]);
    advance(row.startedMs);
    const targets=urls.slice(i);
    assert.deepEqual(row.visits.map(v=>v.url),targets,'unexpected document navigation');
    assert.deepEqual(audit.sessions[i].visits,targets,'foreign Session visits');
    assert.equal(row.requests.length,targets.length);
    assert.equal(row.responses.length,targets.length);
    if(row.navigationStarts!==undefined){
      assert(Array.isArray(row.navigationStarts),'invalid navigation intents');
      assert.deepEqual(row.navigationStarts.map(v=>v.url),targets,'unexpected navigation intent');
    }
    for(const [j,url] of targets.entries()){
      const req=row.requests[j],res=row.responses[j];
      assert(req.requestId && req.requestId===res.requestId && req.method==='GET' && req.url===url);
      assert(res.url===url && res.status===200 && res.serviceWorker===(url===urls[1]),'wrong document response');
      if(row.navigationStarts)advance(row.navigationStarts[j].ms);
      advance(req.ms);advance(res.ms);advance(row.visits[j].ms);
    }
    advance(row.closedMs);
    assert.deepEqual(row.sessions,audit.sessions.slice(0,i+1),'changed closed Session');
  }
  const history=audit.documentHistory;
  assert(history && history.rows.length===3,'expected three History visits');
  assert.match(history.sha256,/^[a-f0-9]{64}$/);
  assert.equal(history.sha256,c.launches[1].historySha256,'changed closed History');
  let index=0,previous=0;
  for(const row of c.launches)for(const [j,req] of row.requests.entries()){
    const {id,url,core,visitUs}=history.rows[index++];
    assert(id===index && url===req.url && core===1,'unexpected History visit');
    assert(Number.isSafeInteger(visitUs) && visitUs>previous &&
      visitUs>=(row.navigationStarts?.[j]?.ms??req.ms)*1000 && visitUs<(row.closedMs+1)*1000,'unobserved History visit');
    previous=visitUs;
  }
}
