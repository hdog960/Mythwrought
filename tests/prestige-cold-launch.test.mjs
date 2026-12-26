// Only disposable static documents. No game, imported profile, stage or trial.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {startColdCustody,checkColdCustody,retireSavedTab,readDocumentHistory,readSessions} from './helpers/civ-prestige-cold-custody.mjs';

test('retire the saved tab, preserve storage, require exactly one offline cold visit even for same-URL reloads',{
  skip:!process.env.CHROMIUM_EXECUTABLE_PATH && 'set CHROMIUM_EXECUTABLE_PATH for disposable Chromium test',
  timeout:40000
},async t=>{
  for(const reload of [false,true])await control(t,reload);
});

async function control(t,reload){
  const {chromium}=createRequire(import.meta.url)('playwright');
  const out=await mkdtemp(join(tmpdir(),'cold-static-')),profile=join(out,'profile');
  const server=createServer((req,res)=>{
    if(req.url==='/worker.js'){
      res.setHeader('Content-Type','text/javascript');
      res.end(`self.onfetch=e=>{if(e.request.mode==='navigate')
        e.respondWith(new Response('<title>offline</title>',{headers:{'Content-Type':'text/html'}}))}`);
    }else if(req.url==='/preboot'){
      res.setHeader('Content-Type','text/html');
      res.end('<title>static</title>');
    }else res.writeHead(404).end();
  });
  let context;
  t.after(async()=>{
    if(server.listening)server.close();
    await context?.close();
    await rm(out,{recursive:true,force:true});
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const urls=[origin+'/preboot',origin+'/?alpha-preview'];
  const recorder=await startColdCustody(profile,origin);
  const c=recorder.data;
  for(const label of ['warm','cold']){
    context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
      headless:true,viewport:{width:932,height:430},isMobile:true,hasTouch:true,
      args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']});
    const page=context.pages()[0]??await context.newPage();
    await recorder.begin(page,label);
    if(label==='warm'){
      await recorder.navigate(page,urls[0]);
      await page.evaluate(async()=>{
        localStorage.marker='retained';
        await navigator.serviceWorker.register('/worker.js');
        await navigator.serviceWorker.ready;
      });
    }
    await context.setOffline(true);
    assert((await recorder.navigate(page,urls[1])).fromServiceWorker());
    assert.equal(await page.title(),'offline');
    assert.equal(await page.evaluate(()=>localStorage.marker),'retained');
    if(label==='cold' && reload)assert((await page.reload()).fromServiceWorker());
    // Let Chromium flush its initial Session, as happens during a real walk.
    await page.waitForTimeout(3000);
    if(label==='warm')await retireSavedTab(page,origin);
    await context.close();
    context=null;
    if(label==='cold' && reload){
      await assert.rejects(recorder.closed(label),/unexpected History visit count/);
    }else await recorder.closed(label);
    if(label==='warm'){
      await new Promise(resolve=>server.close(resolve));
      await assert.rejects(fetch(origin),e=>e.cause?.code==='ECONNREFUSED');
    }
  }
  const sessions=await readSessions(profile);
  assert.deepEqual(sessions.map(s=>s.visits),[urls,urls.slice(1)]);
  assert.deepEqual(c.launches[0].sessions,[sessions[0]]);
  const audit={sessions,launcherSha256:c.launcherSha256};
  if(reload){
    const {DatabaseSync}=await import('node:sqlite');
    const db=new DatabaseSync(join(profile,'Default/History'),{readOnly:true});
    try{
      const rows=db.prepare('SELECT u.url,v.transition & 255 AS core FROM visits v JOIN urls u ON u.id=v.url ORDER BY v.id').all();
      assert.deepEqual(rows.map(r=>r.url),[...urls,urls[1],urls[1]]);
      assert.equal(rows.at(-1).core,8);
      t.diagnostic('Real offline reload refused. Same Session URLs, History transitions '+rows.map(r=>r.core));
    }finally{db.close()}
    await assert.rejects(readDocumentHistory(profile,c),/unexpected History visit count/);
    assert.throws(()=>checkColdCustody(c,audit),/unexpected document navigation/);
    return;
  }
  audit.documentHistory=await readDocumentHistory(profile,c);
  checkColdCustody(JSON.parse(JSON.stringify(c)),JSON.parse(JSON.stringify(audit)));
  t.diagnostic('Cold storage retained, origin stopped, visits '+audit.documentHistory.rows.map(r=>r.url.slice(origin.length)));
  assert.throws(()=>checkColdCustody(undefined,audit),/missing fresh browser custody/);
  const early=structuredClone(audit);
  early.documentHistory.rows[0].visitUs=c.launches[0].navigationStarts[0].ms*1000-1;
  assert.throws(()=>checkColdCustody(c,early),/unobserved History visit/);
  const falseIntent=structuredClone(c);
  falseIntent.launches[0].navigationStarts[0].url=urls[1];
  assert.throws(()=>checkColdCustody(falseIntent,audit),/unexpected navigation intent/);
  const foreign=structuredClone(audit);
  foreign.sessions[1].visits.unshift(urls[0]);
  assert.throws(()=>checkColdCustody(c,foreign),/foreign Session visits/);
  const changed=structuredClone(c);
  changed.launches[1].historySha256='0'.repeat(64);
  await assert.rejects(readDocumentHistory(profile,changed),/changed closed History/);
}
