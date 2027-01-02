// Single installed qualification dispatch gate. No browser, timer or output directory until exact dependency closure is ready.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {tmpdir} from 'node:os';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import {isBuiltin} from 'node:module';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {assertCatalogSecondSiteTicket} from './prestige-catalog-second-site-dispatch.mjs';
import {assertCatalogSiteSeedTarget} from './prestige-catalog-seed-plan.mjs';
import {checkStageDependencies} from './prestige-stage-deps.mjs';
import {checkPrestigeOutputTarget} from './prestige-output-parent.mjs';
import {assertSealedStageShell} from '../../scripts/ci/build-stage-cache-manifest.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
// Cache only *syntax* by verified content in this process. Every pass still
// opens current bytes, resolves paths in its own stage and verifies all pins.
const parsedModules=new Map();
function parseEdges(bytes,pin,p){
 const hit=parsedModules.get(pin);
 if(hit)return hit;
 const source=bytes.toString();
 const module=new vm.SourceTextModule(source,{identifier:p});
 const names=module.moduleRequests?.map(r=>r.specifier)??module.dependencySpecifiers;
 const edges={
   imports:[...new Set([...names,...Array.from(source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g),x=>x[1])])],
   computed:/\bimport\s*\(\s*['"][^'"]+['"]\s*\+/.test(source),
   files:Array.from(source.matchAll(/\b(?:readFile|readFileSync)\s*\(\s*new URL\(\s*['"](\.\.?\/[^'"]+)['"]\s*,\s*import\.meta\.url\s*\)/g),x=>x[1]),
   packages:['playwright','pngjs'].filter(n=>new RegExp(`['"]${n}(?:/package\\.json)?['"]`).test(source))
 };
 if(parsedModules.size>=256)parsedModules.delete(parsedModules.keys().next().value);
 parsedModules.set(pin,edges);
 return edges;
}
function readStageFile(stage,p){
 assert(typeof p==='string'&&!p.startsWith('/')&&!p.includes('\\')&&!p.split('/').includes('..')&&/^[\w./-]+$/.test(p),'Unsafe runner dependency '+p);
 const file=fs.realpathSync(path.join(stage,p));
 assert(file.startsWith(stage+path.sep),'Dependency escapes installed stage '+p);
 return fs.readFileSync(file);
}
export function planInstalledDispatch({stage,runner,runnerSha256,manifestSha256,dynamicDependencies={}}){
 assert(vm.SourceTextModule,'Use node --experimental-vm-modules to inspect exact dependency closure');
 stage=fs.realpathSync(stage);
 const seen=new Set(),consumers={},pins={};
 const read=p=>readStageFile(stage,p);
 const manifest=read('nonblock-stage-assets.json');
 assert.equal(sha(manifest),manifestSha256,'Installed manifest hash changed');
 const sealed=JSON.parse(manifest),assets=sealed.assets;
 const shell=assertSealedStageShell(sealed,p=>read(p==='./'?'index.html':p.slice(2)));
 function packageAt(n,p){
   assert(['playwright','pngjs'].includes(n),'Unrecognized installed runner package '+n);
   const a=consumers[n]??=[], owner=p.endsWith('/ordinary-theater-browser-dependency.mjs')?runner:p;
   if(!a.includes(owner))a.push(owner);
 }
 function visit(p,asData=false){
   if(seen.has(p)||(asData&&Object.hasOwn(pins,p)))return;
   const b=read(p),pin=sha(b);
   if(p===runner)assert.equal(pin,runnerSha256,'Installed runner hash changed');
   if(Object.hasOwn(pins,p))assert.equal(pins[p],pin,'Runner input changed during inspection '+p);
   Object.defineProperty(pins,p,{value:pin,enumerable:true,configurable:true});
   const asset=Object.hasOwn(assets,'./'+p);
   if(asset)assert.equal(pin,assets['./'+p],'Installed asset hash changed '+p);
   if(asData)return;
   seen.add(p);
   if(asset||(!p.endsWith('.mjs')&&!p.endsWith('.js')))return;
   const edges=parseEdges(b,pin,p);
   if(edges.computed)assert(Object.keys(dynamicDependencies).length,'Computed runner imports require explicit pinned dynamicDependencies '+p);
   const relative=name=>path.posix.normalize(path.posix.join(path.posix.dirname(p),name));
   for(const name of edges.imports){
     if(isBuiltin(name))continue;
     if(name.startsWith('/src/')||name.startsWith('/assets/'))visit(name.slice(1));
     else if(/^\.\.?\//.test(name))visit(relative(name));
     else packageAt(name,p);
   }
   for(const name of edges.files)visit(relative(name),true);
   for(const name of edges.packages)packageAt(name,p);
 }
 visit(runner);
 for(const [p,h] of Object.entries(dynamicDependencies)){
   visit(p);
   assert.equal(pins[p],h,'Dynamic runner dependency hash changed '+p);
 }
 assert(consumers.playwright?.length,'No exact Playwright consumer found');
 return {stage,runner,runnerSha256,manifestSha256,consumers,pins,shell};
}

// A second-site or health probe can outlive an earlier stage. Never start
// the browser under a different manifest, script, seed, output or profile.
export function recheckDispatchFiles(plan){
 assert.equal(fs.realpathSync(plan.stage),plan.stage,'Moved installed stage');
 const read=p=>readStageFile(plan.stage,p);
 const manifest=read('nonblock-stage-assets.json');
 assert.equal(sha(manifest),plan.manifestSha256,'Changed manifest at launch');
 assertSealedStageShell(JSON.parse(manifest),p=>read(p==='./'?'index.html':p.slice(2)));
 for(const [p,h] of Object.entries(plan.pins))assert.equal(sha(read(p)),h,'Changed runner input at launch '+p);
 assert.equal(plan.pins[plan.runner],plan.runnerSha256);
}
// Mirror freshPrestigeProfile's final path guard without allocating the parent or leaf.
// The installer still checks again immediately before mkdtemp, including on retries.
export function checkPrestigeProfilePath(parent,platform=process.platform){
 const paths=platform==='win32'?path.win32:path.posix;
 assert(paths.isAbsolute(parent),'Use an absolute, private MW_PRESTIGE_PROFILE_ROOT');
 const candidate=paths.join(parent,'mw-XXXXXX','p');
 const length=candidate.length,socketBytes=Buffer.byteLength(paths.join(candidate,'SingletonSocket'));
 assert(length<=64&&(platform!=='linux'||socketBytes<=107),
   'Set MW_PRESTIGE_PROFILE_ROOT to a short existing private directory (profile '+length+'/64 chars'+
   (platform==='linux'?', socket '+socketBytes+'/107 bytes':'')+')');
 return {root:parent,length,...(platform==='linux'&&{socketBytes})};
}

export function preflightPrestigeProfileRoot(){
 // Use Node's actual TMPDIR/TMP/TEMP precedence, including Windows TEMP before TMP.
 const root=process.env.MW_PRESTIGE_PROFILE_ROOT??tmpdir();
 assert(path.isAbsolute(root),'Use an absolute, private MW_PRESTIGE_PROFILE_ROOT');
 const parent=fs.realpathSync.native(root);
 assert(fs.statSync(parent).isDirectory(),'MW_PRESTIGE_PROFILE_ROOT must resolve to a directory');
 return checkPrestigeProfilePath(parent);
}

// New exact ordinary player-health jobs declare this gate explicitly. Legacy
// runners without the declaration retain their original (unassessed) behavior;
// a required declaration cannot silently fall back to file-only preflight.
export function preflightInstalledPlayerHealth(config){
 const gate=config.playerHealthPreflight;
 if(gate===undefined){assert(config.requireCanonicalHealthPreflight!==true,'Required semantic player health preflight missing');return null;}
 assert(gate&&typeof gate==='object'&&/^[a-f0-9]{64}$/.test(gate.helperSha256)&&/^[a-f0-9]{64}$/.test(gate.planSha256)&&typeof gate.planPath==='string'&&path.isAbsolute(gate.planPath),'Exact semantic player health plan required');
 const stage=fs.realpathSync(config.stage),script=fs.realpathSync(path.join(stage,'tools/civilization/prestige-player-health-preflight.mjs'));assert(script.startsWith(stage+path.sep),'Semantic health helper escapes installed stage');assert.equal(sha(fs.readFileSync(script)),gate.helperSha256,'Semantic health helper changed');assert.equal(sha(fs.readFileSync(gate.planPath)),gate.planSha256,'Semantic health plan changed');
 const declaration=JSON.parse(fs.readFileSync(gate.planPath,'utf8'));assert.equal(declaration.manifestSha256,config.manifestSha256,'Semantic health plan not bound to installed manifest');
 const child=spawnSync(process.execPath,[script,gate.planPath,gate.planSha256],{cwd:stage,encoding:'utf8',timeout:30000,maxBuffer:1024*1024,windowsHide:true});if(child.error)throw child.error;
 let result;try{result=JSON.parse(child.stdout);}catch{throw Error('Semantic player health preflight could not execute: '+String(child.stderr).slice(0,600));}
 assert(child.status===0&&result.ready===true&&result.actualHealth===false&&result.authority===false&&result.state==='canonical-health-wiring-and-native-scope-ready','Semantic player health refused: '+result.state+' '+(result.detail??''));return result;
}
// Explicit two-world fresh catalog lanes must provide a sealed seed plan before
// checking browser dependencies; ordinary one-site job lanes need no such plan.
export function preflightInstalledCatalogSeedPlan(config){
 const gate=config.catalogSeedPlan;
 if(gate===undefined){assert(config.catalogPlanRequired!==true,'Required two-world catalog seed plan missing');return null;}
 assert(config.catalogPlanRequired===true&&gate&&typeof gate.path==='string'&&path.isAbsolute(gate.path)&&/^[a-f0-9]{64}$/.test(gate.sha256)&&typeof gate.nativePath==='string'&&path.isAbsolute(gate.nativePath)&&/^[a-f0-9]{64}$/.test(gate.nativeSha256),'Exact catalog seed plan and native target pins required');
 const bytes=fs.readFileSync(gate.path),nativeBytes=fs.readFileSync(gate.nativePath);assert.equal(sha(bytes),gate.sha256,'Catalog seed plan changed');assert.equal(sha(nativeBytes),gate.nativeSha256,'Catalog native target changed');const plan=JSON.parse(bytes),n=JSON.parse(nativeBytes),checked=assertCatalogSiteSeedTarget(plan,gate.target);assert.equal(checked.purpose,'two-world-catalog','Not a catalog two-world plan');assert.deepEqual([n.seed,n.site?.id],[gate.target.seed,gate.target.site],'Catalog native target scope drift');const rows=n.results.filter(r=>r.canonicalId===gate.target.id&&r.sourceVersion===gate.target.version&&r.state==='native-placement'&&r.accepted);assert.equal(rows.length,1,'Exact accepted catalog native target required');assert(n.saveUnchanged===true);return{...checked,planSha256:gate.sha256,nativeSha256:gate.nativeSha256,target:gate.target};
}
export function preflightInstalledDispatch(config){
 const catalogSeedPlan=preflightInstalledCatalogSeedPlan(config);
 const profile=preflightPrestigeProfileRoot(); const outputTarget=config.outputTarget===undefined?null:checkPrestigeOutputTarget(config.outputTarget);
 const p=planInstalledDispatch(config);
 const health=preflightInstalledPlayerHealth(config);
 const dep=checkStageDependencies({stage:p.stage,consumers:p.consumers,modules:config.modules,chromium:config.chromium,playwright:config.playwright});
 return {...p,profile,...(catalogSeedPlan&&{catalogSeedPlan}),...(outputTarget&&{outputTarget}),...(health&&{playerHealthPreflight:health}),dependencies:dep,ready:true};
}
export const d3d11InstalledFlags='--enable-gpu --use-gl=angle --use-angle=d3d11 --disable-software-rasterizer --disable-crash-reporter';
export function installedDispatchEnvironment(config,dependencies,parent=process.env){
 assert(config.rendererProfile===undefined||config.rendererProfile==='windows-d3d11','Unknown installed renderer profile');
 const env={...parent,NODE_PATH:dependencies.modules,CHROMIUM_EXECUTABLE_PATH:dependencies.chromium,MW_PRESTIGE_QUALIFICATION:'1'};
 if(config.rendererProfile==='windows-d3d11'){assert(process.platform==='win32','D3D11 profile requires Windows');env.CHROMIUM_ARGS=d3d11InstalledFlags;}
 return env;
}
export function runInstalledDispatch(config,args=[],historicalTicket){
 if(config.dispatchPurpose==='catalog-second-site')assertCatalogSecondSiteTicket(historicalTicket,config);
 else assert(config.dispatchPurpose===undefined||config.dispatchPurpose==='fresh-first-site','Unknown installed dispatch purpose');
 assert(Array.isArray(args)&&args.every(v=>typeof v==='string'),'Provide exact runner arguments');
 const p=preflightInstalledDispatch(config);
 if(p.catalogSeedPlan){
   assert(args.some(a=>path.resolve(a)===path.resolve(config.catalogSeedPlan.nativePath)),'Catalog native target must be exact runner input');
   assert.deepEqual(preflightInstalledCatalogSeedPlan(config),p.catalogSeedPlan);
 }
 if(p.outputTarget){
   assert.equal(path.resolve(args[p.outputTarget.argumentIndex]??''),p.outputTarget.path,'Runner output argument differs from checked target');
   checkPrestigeOutputTarget(config.outputTarget);
 }
 const env=installedDispatchEnvironment(config,p.dependencies);
 env.MW_PRESTIGE_PROFILE_ROOT=p.profile.root;
 assert.deepEqual(preflightPrestigeProfileRoot(),p.profile);
 if(config.playerHealthPreflight){
   const h=config.playerHealthPreflight,b=fs.readFileSync(h.planPath);
   assert.equal(sha(b),h.planSha256,'Health plan changed at launch');
   assert.equal(sha(readStageFile(p.stage,'tools/civilization/prestige-player-health-preflight.mjs')),h.helperSha256);
   const plan=JSON.parse(b);
   for(const k of ['pair','native']){
     const f=plan[k+'Path'];
     assert(path.isAbsolute(f));
     assert.equal(sha(fs.readFileSync(f)),plan[k+'Sha256'],'Health '+k+' changed at launch');
   }
 }
 recheckDispatchFiles(p);
 const result=spawnSync(process.execPath,[path.join(p.stage,p.runner),...args],{cwd:p.stage,env,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.signal)throw Error('Installed runner interrupted by '+result.signal);
 assert(Number.isInteger(result.status),'No installed runner exit status');
 return {...p,exitCode:result.status};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){const [mode,configFile,...args]=process.argv.slice(2);assert(['probe','run'].includes(mode)&&configFile,'Usage: node --experimental-vm-modules prestige-installed-dispatch.mjs probe|run exact-plan.json [runner args]');const config=JSON.parse(fs.readFileSync(configFile,'utf8'));if(mode==='probe'){assert(!args.length);console.log(JSON.stringify(preflightInstalledDispatch(config)));}else{const result=runInstalledDispatch(config,args);console.log(JSON.stringify({ready:result.exitCode===0,preflightReady:result.ready,exitCode:result.exitCode,runnerSha256:result.runnerSha256,manifestSha256:result.manifestSha256}));process.exitCode=result.exitCode??1;}}
