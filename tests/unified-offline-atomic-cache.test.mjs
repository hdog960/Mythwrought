// Strict source-driven node harness for the actual GitHub Pages service
// worker. This does NOT replace real Chromium/iPhone offline validation.
// It proves exact candidate-cache completeness, bounded concurrent fetches,
// REC source identity, and untouched last-known-good on a rejected install.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../sw-m5.js',import.meta.url),'utf8');
const index=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const RELEASE=index.match(/data-mw-release="([^"]+)"/)?.[1];
assert.ok(RELEASE);
const CACHE='mythwrought-m5-shell-'+RELEASE;
const PREVIOUS='mythwrought-m5-shell-20261129-veilreach-corrective-v2';
const ROOT='https://example.test/Mythwrought/';
const staged=JSON.parse(readFileSync(new URL('../nonblock-stage-assets.json',import.meta.url),'utf8'));
const expectedPublic=Object.keys(staged.assets).filter(p=>!['./src/nonblock/stage-offline.mjs','./sw-nonblock-stage.js'].includes(p)).map(p=>new URL(p,ROOT).href).sort();
assert.equal(new Set(expectedPublic).size,expectedPublic.length);
assert.ok(source.includes("const ASSET_RELEASE='"+RELEASE+"'"));
assert.ok(source.includes("const CACHE_NAME=CACHE_PREFIX+'"+RELEASE+"'"));

function stage({missing=null,authRedirect=null,authHtml=null}={}){
  const all=new Map(),events={},seen=new Set();
  let waiting=null,skipped=0,active=0,peak=0;
  const original=new Map([[ROOT+'index.html',new Response('PREVIOUS GOOD ORIGINAL SHELL')]]);
  all.set(PREVIOUS,original);
  function open(name){
    if(!all.has(name))all.set(name,new Map());
    const entries=all.get(name);
    return {
      async put(url,response){
        assert.ok(response.ok);
        entries.set(String(url),response.clone());
      },
      async keys(){return [...entries.keys()].map(url=>({url}));},
      async match(url){return entries.get(String(url))?.clone()??undefined;}
    };
  }
  const caches={
    async open(name){return open(name);},
    async keys(){return [...all.keys()];},
    async delete(name){return all.delete(name);}
  };
  const self={
    registration:{scope:ROOT},
    addEventListener(name,handler){events[name]=handler;},
    async skipWaiting(){skipped++;},
    clients:{async claim(){}},
    navigator:{onLine:true}
  };
  async function fetchFresh(request){
    const url=new URL(request.url);
    assert.equal(url.searchParams.get('mw-cache-install'),CACHE,
      'Worker must bypass previous cache with pinned fresh-source request');
    assert.equal(request.cache,'reload');
    assert.equal(request.redirect,'manual');
    seen.add(url.pathname);
    active++;peak=Math.max(peak,active);
    // Independent pending fetches prove streaming and concurrency bounds.
    await new Promise(resolve=>setTimeout(resolve,1));
    active--;
    if(missing&&url.pathname.endsWith(missing))
      return new Response('NOT FOUND',{status:404});
    if(url.pathname===authRedirect)return Response.redirect(new URL('signin',ROOT),302);
    const document=url.pathname===new URL(ROOT).pathname;
    const html=document||url.pathname===authHtml;
    return new Response(document?
      '<html data-mw-release="'+RELEASE+'"><button id="captureToggle">REC</button><script src="./src/main.mjs?mw-release='+RELEASE+'"></script></html>':
      html?'Sign in':'public source bytes for '+url.pathname,{status:200,headers:{'Content-Type':html?'text/html':'text/plain'}});
  }
  runInNewContext(source,{self,caches,fetch:fetchFresh,URL,Request,Response,Headers,console,
    Promise,Set,Map,Error,String,Number,Math,Array,Object},
    {filename:'sw-m5.js'});
  function install(){
    events.install({waitUntil(task){waiting=task;}});
    return waiting;
  }
  async function activate(){
    let task=null;
    events.activate({waitUntil(p){task=p;}});
    return task;
  }
  function navigate(path,online=true){
    self.navigator.onLine=online;
    let intercepted;
    events.fetch({request:{url:new URL(path,ROOT).href,method:'GET',mode:'navigate'},respondWith(value){intercepted=value;}});
    return intercepted;
  }
  return {install,activate,navigate,all,seen,get skipped(){return skipped;},
    get peak(){return peak;}};
}

test('complete unified original Home Screen shell installs source-exact and leaves prior cache',async()=>{
  const candidate=stage();
  await candidate.install();
  assert.equal(candidate.skipped,1,'Only complete verified shell can activate');
  assert.ok(candidate.peak>1&&candidate.peak<=6,
    'Worker must stream no more than six concurrent origin requests');
  const entries=candidate.all.get(CACHE);
  assert.deepEqual([...entries.keys()].sort(),expectedPublic,'Exact combined source shell required');
  assert.equal(candidate.seen.size,entries.size-1,
    'Every source is freshly fetched, with both launch aliases sharing the direct root document');
  assert.ok(entries.has(ROOT+'src/mobs/live-game.mjs'));
  assert.ok(entries.has(ROOT+'src/mobs/live-render.mjs'));
  assert.ok(entries.has(ROOT+'src/manual-caves/c6-far-wall-gpu.mjs'));
  assert.ok(entries.has(ROOT+'src/sky-atmosphere.mjs'));
  assert.ok(entries.has(ROOT+'src/gameplay-recorder.mjs'));
  assert.ok(entries.has(ROOT+'src/manual-biomes/environment-v7.mjs'));
  assert.ok(entries.has(ROOT+'src/nonblock/staged-habitats.mjs'));
  assert.ok(entries.has(ROOT+'src/nonblock/candidate-scene.mjs'));
  for(const source of ['src/world-height.mjs','src/world-height-budget.mjs','src/world-height-mesh-pages.mjs','src/world-height-stream.mjs','src/pack5-integration/upper-sections.mjs','src/floating-islands/sky-source-mesh.mjs','src/veilreach/source.mjs','src/veilreach/generation.mjs','src/veilreach/distance.mjs','src/veilreach/flora.mjs'])
    assert.ok(entries.has(ROOT+source),'Missing required shared-height source '+source);
  for(const required of ['src/creative-integration/creative-history.mjs','src/creative-integration/creative-inventory.mjs','src/navigation00/observed-navigation.mjs','src/navigation00/navigation-live-observation.mjs','src/mobs/source-edit-epoch.mjs'])assert.ok(entries.has(ROOT+required),'Missing combined source '+required);
  assert.ok(entries.has(ROOT+'src/world-ascension/shattered-peaks-source.mjs'));
  assert.ok(entries.has(ROOT+'src/world-ascension/dry-basin.mjs'));
  for(const kernel of ['basal','colossal','sp1','strata','subregions','terrace'])
    assert.ok(entries.has(ROOT+'src/manual-biomes/shattered-peaks-'+kernel+'.mjs'),'Missing Peaks source '+kernel);
  assert.ok(entries.has(ROOT+'index.html'));
  await candidate.activate();
  assert.equal(candidate.all.get(PREVIOUS).size,1,
    'Old original Home Screen cache must survive activation');
});

test('authentication navigations bypass the worker and offline returns a clean document',async()=>{
  const candidate=stage();
  await candidate.install();
  assert.equal(candidate.navigate('recover.html'),undefined);
  assert.equal(candidate.navigate('?mw-refresh='+RELEASE),undefined);
  assert.equal(candidate.navigate('?code=code&state=state'),undefined);
  for(const path of ['./','index.html?mw-refresh='+RELEASE]){
    const response=await candidate.navigate(path,false);
    assert.equal(response.redirected,false);
    assert.equal(response.url,'');
    assert.match(await response.text(),/captureToggle/);
  }
});

test('a sign-in redirect or HTML sign-in page cannot replace an installed cache',async()=>{
  for(const failure of [{authRedirect:new URL(ROOT).pathname},{authHtml:'/Mythwrought/src/main.mjs'}]){
    const candidate=stage(failure);
    await assert.rejects(candidate.install(),/Non-direct source response|Unexpected HTML/);
    assert.equal(candidate.skipped,0);
    assert.equal(candidate.all.has(CACHE),false);
    assert.equal(candidate.all.get(PREVIOUS).size,1);
  }
});

test('missing source aborts atomic install without replacing previous-good app',async()=>{
  const candidate=stage({missing:'/src/mobs/live-game.mjs'});
  await assert.rejects(candidate.install(),/Cannot verify\/cache original source/);
  assert.equal(candidate.skipped,0,'Broken release must never skipWaiting');
  assert.equal(candidate.all.has(CACHE),false,
    'Incomplete new candidate cache must be discarded');
  assert.equal(candidate.all.get(PREVIOUS).size,1,
    'Known good installed shell remains byte-identical');
});

test('missing new Enchanted tree dependency cannot activate or replace prior shell',async()=>{
  const candidate=stage({missing:'/src/manual-biomes/enchanted-tree-site-biome-cache.mjs'});
  await assert.rejects(candidate.install(),/Cannot verify\/cache original source/);
  assert.equal(candidate.skipped,0);
  assert.equal(candidate.all.has(CACHE),false);
  assert.equal(candidate.all.get(PREVIOUS).size,1);
});

test('missing Snow planner dependency fails closed and retains previous-good shell',async()=>{
 const candidate=stage({missing:'/src/manual-biomes/snowy-s17-fresh-source.mjs'});
 await assert.rejects(candidate.install(),new RegExp('Cannot verify/cache original source'));
 assert.equal(candidate.skipped,0);
 assert.equal(candidate.all.has(CACHE),false);
 assert.equal(candidate.all.get(PREVIOUS).size,1);
});


test('missing shared height runtime dependency refuses installation and preserves prior production',async()=>{
 const candidate=stage({missing:'/src/world-height-mesh-pages.mjs'});
 await assert.rejects(candidate.install(),/Cannot verify\/cache original source/);
 assert.equal(candidate.skipped,0);
 assert.equal(candidate.all.has(CACHE),false);
 assert.equal(candidate.all.get(PREVIOUS).size,1);
});

test('missing new Mob dependency fails atomically and retains prior shell',async()=>{
  const candidate=stage({missing:'src/mobs/cave-spawn-column.mjs'});
  await assert.rejects(candidate.install(),/Cannot verify\/cache/);
  assert.equal(candidate.skipped,0);
  assert.equal(candidate.all.has(CACHE),false);
  assert.equal(candidate.all.get(PREVIOUS).size,1);
});

test('missing a mining, Creative history, lunar, sound, ambience, particle, camera or Photo dependency preserves the previous offline app',async()=>{
 for(const missing of ['src/mining-trace.mjs','src/creative-integration/creative-voxel-batch.mjs',
     'src/polish/sky/lunar-shader.mjs','src/polish/sound/live-edits.mjs','src/polish/ambience/loops.mjs','src/polish/particle/live-edits.mjs','src/polish/particle/nonblock-canopy.mjs','src/polish/camera/effects.mjs','src/polish/photo/live.mjs']){
  const candidate=stage({missing});await assert.rejects(candidate.install(),/Cannot verify\/cache/);
  assert.equal(candidate.skipped,0);assert.equal(candidate.all.has(CACHE),false);assert.equal(candidate.all.get(PREVIOUS).size,1);
 }
});
