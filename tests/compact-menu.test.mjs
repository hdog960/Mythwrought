import {WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator,isGeneratedDungeonGenerator} from '../src/environment-ground.mjs';
import {GAME_RELEASE} from '../src/app-update.mjs';
import {SELECTED_SEED_KEY} from '../src/seeds.mjs';
import {DUPLICATIVE_RPG_MODE,GAME_MODES,resolveGameMode} from '../src/duplicative-rpg/game-mode.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const html=read('index.html'),src=read('src/main.mjs'),css=read('styles.css');
const worker=read('sw-m5.js'),updater=read('src/app-update.mjs');
const menu=html.slice(html.indexOf('<div id="help" hidden>'),html.indexOf('<script type="module"'));
const primary=menu.split('<details id="advancedMenu">')[0],advanced=menu.split('<div id="advancedTools">')[1];
test('compact default menu retains requested controls without old generators or diagnostics',()=>{
  for(const id of ['closeHelp','skySetDay','skySetNight','newWorld','newWorldMode','seedInput','switchWorld'])assert.ok(primary.includes('id="'+id+'"'),id);
  for(const id of ['startMiningTrace','runAudit','caveCreateWorld','caveLoadWorld','pack2Materials','vaultBackup','mirrorSync','renderPreset','checkGameUpdate'])assert.ok(!primary.includes('id="'+id+'"')&&advanced.includes('id="'+id+'"'),id);
  assert.ok(!html.includes('id="g2bFlightProfile"'));
  assert.ok(!html.includes('id="newSnowWorld"'));
  assert.ok(src.includes('if(seedRow&&developerWorldFixtures)'));
  assert.ok(src.includes("!launchOptions.has('production-ui')"));
  assert.ok(menu.includes('<details id="advancedMenu">'));
});
test('HUD creative checkbox and REC are siblings within world header',()=>{
  const header=html.match(/<header class="bezel">[\s\S]*?<\/header>/)[0];
  assert.ok(header.includes('id="g2bFlightEnable"')&&header.includes('id="captureToggle"'));
  assert.ok(src.includes("selectG2FlightProfile(active,'travel')"));
  assert.ok(!src.includes('g2Profile'));
});
test('runtime generated legacy and palette controls remain in Advanced',()=>{
  assert.ok(src.includes("const seedRow=document.getElementById('legacyWorldTools')"));
  assert.ok(src.includes("document.getElementById('advancedTools').append(mobActions)"));
  assert.ok(src.includes("document.getElementById('advancedTools').append(pack3Palette.material.closest('.looksetting'))"));
  assert.ok(css.includes('.helpbody.compact-menu'));
  assert.ok(src.includes("document.getElementById('advancedMenu').open=false"));
});
test('release ID matches HTML, updater and existing worker cache',()=>{
  const release=GAME_RELEASE;
  assert.ok(html.includes('data-mw-release="'+release+'"'));
  assert.ok(html.includes('styles.css?mw-release='+release));
  assert.ok(html.includes('src/main.mjs?mw-release='+release));
  assert.ok(updater.includes("GAME_RELEASE='"+release+"'"));
  assert.ok(worker.includes("ASSET_RELEASE='"+release+"'"));
  assert.ok(worker.includes("CACHE_NAME=CACHE_PREFIX+'"+release+"'"));
});
function fixture({candidates=[179,2026,7654321],cancel=false,saveOK=true,writeOK=true,readOnly=false,allClaimed=false,unsafe=[],stagedSnow=false}={}){
  const begin=src.indexOf("  const newWorldMode=document.getElementById('newWorldMode');");
  const end=src.indexOf("  document.getElementById('switchWorld').onclick=",begin);
  assert.ok(begin>=0&&end>begin);
  const calls=[],surveyed=[],admissions=new Map(),seedMessage={textContent:''},newWorld={},createEnchantedButton={},seedInput={value:'179'};
  const world={seed:179},rawStorage={};
  const ordinaryAlphaAdmission={allowRotatedStairFallback:false,allowSurveyedFrontierFallback:false};
  const scoped=new Map();
  const storage={getItem:key=>scoped.get(key)??null,setItem(key,value){
    scoped.set(key,value);
    if(key===SELECTED_SEED_KEY)calls.push(['select',value]);
  }};
  const modeOptions=[];
  const modeSelect={append:choice=>modeOptions.push(choice)};
  const document={getElementById:id=>{
    assert.ok(id==='newWorld'||id==='newWorldMode');
    return id==='newWorld'?newWorld:modeSelect;
  },createElement:tag=>{assert.equal(tag,'option');return {}}};
  const crypto={getRandomValues:a=>{a[0]=candidates.shift()??179;return a}};
  const source=src.slice(begin,end).replace(/\bimport\(/g,'loadModule(');
  const chooseSeed=src.slice(src.indexOf('async function unusedCombinedSeed('),src.indexOf('if(!gl)fatal('));
  const bindings={
    world, rawStorage, document, crypto, createEnchantedButton, seedInput, seedMessage,
    DUPLICATIVE_RPG_MODE,GAME_MODES,resolveGameMode,
    persistWorldGameMode:(scope,seed,mode)=>{
      assert.equal(scope,storage);assert.equal(seed,7654321);assert.equal(mode,modeSelect.value);
    },
    window:{confirm:text=>{calls.push(['confirm',text]);return !cancel}},
    storageReadOnly:readOnly, mountainEnabled:true, changed:false, requireWorldTransfer:()=>{},
    temporalSlot:null,
    newWorldGenerator:generator, newWorldLabel:'CREATE NEW WORLD', alphaPreview:stagedSnow, stagedSnowEarthworks:stagedSnow, ordinaryAlphaAdmission,
    WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR:'mythwrought-world-ascension-v47',
    WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR:'mythwrought-world-ascension-v120',
    DEFAULT_WORLD_SEED:179, SELECTED_SEED_KEY, worldSeedFromText:Number,
    save:()=>{calls.push(['save-old']);return saveOK},
    isUnclaimedWorldSeed:(_,n)=>!allClaimed&&(n===7654321||unsafe.includes(n)),
    surveyCombinedRandomSeed(n,plannedGenerator,options){
      assert.equal(plannedGenerator,generator);
      assert.deepEqual(options,ordinaryAlphaAdmission);
      surveyed.push(n);
      if(unsafe.includes(n))return null;
      const admission=Object.freeze({seed:n,generator:plannedGenerator});
      admissions.set(n,admission);
      return admission;
    },
    isGeneratedDungeonGenerator,
    async loadModule(path){
      if(stagedSnow&&path==='./civilization/fresh-snow-earthworks.mjs')
        return {stagedSnowEarthworksSeed:1184566856,prepareStagedSnowEarthworks:()=>assert.fail('Native admission owns preparation')};
      if(stagedSnow&&path==='./civilization/reviewed-settlement-startup.mjs')return {};
      assert.equal(path,'./manual-biomes/mountain-v8-new-world-admission.mjs');
      return {async createMountainV8IsolatedWorld(seed,opts){
        calls.push(['admit',seed,opts.confirmed,opts.generator]);
        assert.equal(opts.storage,rawStorage);
        if(stagedSnow){
          assert.equal(seed,'1184566856');
          assert.equal(opts.generator,'mythwrought-world-ascension-v120');
          assert.equal(typeof opts.prepareEarthworks,'function');
          assert.equal(opts.allowRotatedStairFallback,undefined);
          assert.equal(opts.allowSurveyedFrontierFallback,undefined);
          throw Error('Snow earthworks refused (unverified-bearing at 451, -1232)');
        }
        assert.equal(opts.allowRotatedStairFallback,false);
        assert.equal(opts.allowSurveyedFrontierFallback,false);
        assert.equal(opts.admission,admissions.get(Number(seed)));
        return {world:{seed:Number(seed)},base:{generationProfile:{generator}}};
      }};
    },
    mountainV8Storage:raw=>{assert.equal(raw,rawStorage);return storage;},
    saveM2World:(scope,world,options)=>{
      assert.equal(scope,storage);
      assert.equal(world.seed,7654321);
      assert.deepEqual(options,{select:false});
      calls.push(['save-new']);
      return {ok:writeOK,reason:'fixture write refused'};
    },
    enableOrdinarySettlementSlot:(scope,seed,profile)=>{
      assert.equal(scope,storage);
      assert.equal(seed,7654321);
      assert.equal(profile,generator);
      calls.push(['enable-civilization']);
    },
    setMountainV8Active:(raw,active)=>{
      assert.equal(raw,rawStorage);
      assert.equal(active,true);
      calls.push(['activate']);
    },
    location:{reload:()=>calls.push(['reload'])}
  };
  Function(...Object.keys(bindings),chooseSeed+source)(...Object.values(bindings));
  return {click:()=>newWorld.onclick(),calls,seedMessage,surveyed};
}
test('NEW WORLD skips current and claimed seeds then uses verified combined world admission',async()=>{
  const f=fixture();await f.click();
  assert.deepEqual(f.calls.find(x=>x[0]==='admit'),['admit','7654321',true,generator]);
  assert.deepEqual(f.calls.map(x=>x[0]),['confirm','save-old','admit','save-new','enable-civilization','select','activate','reload']);
});
test('cancel NEW WORLD before creating or saving any new seed',async()=>{
  const f=fixture({cancel:true});await f.click();
  assert.deepEqual(f.calls.map(x=>x[0]),['confirm']);
});
test('old save refusal prevents latest world activation',async()=>{
  const f=fixture({saveOK:false});await f.click();
  assert.ok(!f.calls.some(x=>x[0]==='admit'));assert.match(f.seedMessage.textContent,/Save current world/);
});
test('new save refusal never enters candidate world',async()=>{
  const f=fixture({writeOK:false});await f.click();
  assert.ok(f.calls.some(x=>x[0]==='save-new'));assert.ok(!f.calls.some(x=>['select','activate','reload'].includes(x[0])));
  assert.match(f.seedMessage.textContent,/not verified/);
});
test('bounded random search never creates claimed seed',async()=>{
  const f=fixture({allClaimed:true});await f.click();
  assert.deepEqual(f.calls,[]);assert.match(f.seedMessage.textContent,/unused seed/);
});

test('random NEW WORLD skips cave-refused seeds before any confirmation or write',async()=>{
  const f=fixture({candidates:[1606283545,1606283545,7654321],unsafe:[1606283545]});await f.click();
  assert.deepEqual(f.surveyed,[1606283545,7654321]);
  assert.equal(f.calls.filter(x=>x[0]==='confirm').length,1);
  assert.match(f.calls[0][1],/7654321/);
  assert.deepEqual(f.calls.find(x=>x[0]==='admit'),['admit','7654321',true,generator]);
});

test('staged Snow New World retains the current selection after the native plan refuses',async()=>{
  const f=fixture({stagedSnow:true});
  await f.click();
  assert.deepEqual(f.calls.map(x=>x[0]),['confirm','save-old','admit']);
  assert.deepEqual(f.surveyed,[]);
  assert.match(f.seedMessage.textContent,/unverified-bearing at 451, -1232/);
});
