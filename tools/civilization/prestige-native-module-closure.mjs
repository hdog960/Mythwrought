import assert from'node:assert/strict';import fs from'node:fs';import path from'node:path';import{createHash}from'node:crypto';import{isBuiltin,createRequire}from'node:module';import{fileURLToPath,pathToFileURL}from'node:url';import vm from'node:vm';import{spawnSync}from'node:child_process';
const pin=x=>createHash('sha256').update(x).digest('hex');
/** Parse/link inventory only; never evaluates a module or executes a candidate world. */
export function preflightNativeModuleClosure({stage,entry,canonical,changed={},prepareMissing=false }){
 assert(typeof vm.SourceTextModule==='function','Use node --experimental-vm-modules');
 const root=fs.realpathSync(stage),reference=fs.realpathSync(canonical),seen=new Map(),runtimeReads=new Map(),external=new Set(),copied=[];if(prepareMissing){assert(root!==reference&&!root.startsWith(reference+path.sep)&&!reference.startsWith(root+path.sep),'Separate detached stage required for dependency completion');}
 const inside=(base,f)=>{const rel=path.relative(base,f);return rel&&!rel.startsWith('..'+path.sep)&&!path.isAbsolute(rel);};
 const visit=(f,asData=false)=>{const absolute=path.resolve(f);assert(inside(root,absolute),'Module outside candidate root '+absolute);if(!fs.existsSync(absolute)&&prepareMissing){const rel=path.relative(root,absolute).split(path.sep).join('/'),origin=path.resolve(reference,rel);assert(!Object.hasOwn(changed,rel),'Explicit private module must already exist '+rel);assert(fs.existsSync(origin)&&fs.statSync(origin).isFile()&&inside(reference,fs.realpathSync(origin)),'Missing canonical dependency '+rel);fs.mkdirSync(path.dirname(absolute),{recursive:true});assert(inside(root,fs.realpathSync(path.dirname(absolute)))||fs.realpathSync(path.dirname(absolute))===root,'Module parent escapes detached stage');fs.copyFileSync(origin,absolute,fs.constants.COPYFILE_EXCL);copied.push(rel);}assert(fs.existsSync(absolute)&&fs.statSync(absolute).isFile(),'Missing native module '+absolute);const actual=fs.realpathSync(absolute);assert(inside(root,actual),'Symlink escapes native stage '+absolute);const inventory=asData?runtimeReads:seen;if(inventory.has(actual))return;const rel=path.relative(root,actual).split(path.sep).join('/'),bytes=fs.readFileSync(actual),digest=pin(bytes);if(Object.hasOwn(changed,rel))assert.equal(digest,changed[rel],'Changed private dependency '+rel);else{const original=path.resolve(reference,rel);assert(fs.existsSync(original),'No exact canonical dependency '+rel);assert.equal(digest,pin(fs.readFileSync(original)),'Native dependency differs from canonical '+rel);}inventory.set(actual,{rel,sha256:digest});if(asData||rel.endsWith('.json'))return;
 const source=bytes.toString('utf8');
 // A local read-only byte dependency is distinct from an imported module.
 // Inspect literal URL reads and known computed readers without executing them.
 for(const [,spec]of source.matchAll(/\breadFile(?:Sync)?\s*\(\s*new\s+URL\(\s*['"]([^'"\r\n]+)['"]\s*,\s*import\.meta\.url\s*\)/g)){
  const url=new URL(spec,pathToFileURL(actual));assert.equal(url.protocol,'file:','Nonlocal runtime read');visit(fileURLToPath(url),true);
 }
 const computed={
  'tests/helpers/civ-prestige-known-cold-custody.mjs':['tests/helpers/civ-prestige-cold-custody.mjs','tests/helpers/civ-prestige-cold-custody-observed.mjs'],
  'tools/civilization/upper-resident-alignment.mjs':['src/builder-assets/pack3-runtime.mjs','src/builder-assets/pack3-roof-instancing.mjs','src/terrain-mesh-composition.mjs','src/indexed-terrain-geometry.mjs','src/voxel.mjs'],
  'tools/civilization/reviewed-tailor.mjs':['src/civilization/original-general-store.mjs','src/civilization/ordinary-reviewed-general-store.mjs','src/civilization/original-shop-wares.mjs','src/civilization/paired-reviewed-store-street.mjs','src/civilization/desert-village-workplaces.mjs','src/civilization/trade-materializer.mjs','src/civilization/workplace-citizen.mjs','src/persistence.mjs'],
  'tools/civilization/village-plot-replay.mjs':['src/civilization/placement-owner.mjs'],
 };
 for(const file of computed[rel]??[])visit(path.resolve(root,file),true);
 // This exact stock receiver resolves an opaque asset URL below its catalog root.
 // Verify the bounded canonical manifest namespace, not arbitrary runtime paths.
 if(rel==='tools/civilization/audit-original-city-service-terrain.mjs'){
  const manifest='nonblock-stage-assets.json';visit(path.resolve(root,manifest),true);
  const assets=JSON.parse(fs.readFileSync(path.resolve(reference,manifest))).assets;
  const catalog=Object.keys(assets).filter(k=>k.startsWith('./assets/civilization/ordinary-desert-production/'));assert(catalog.length>0);
  for(const file of catalog){const p=file.slice(2);visit(path.resolve(root,p),true);assert.equal(runtimeReads.get(fs.realpathSync(path.resolve(root,p))).sha256,assets[file],'Changed canonical catalog asset '+p);}
 }
 const module=new vm.SourceTextModule(source,{identifier:pathToFileURL(actual).href}),raw=[...(module.dependencySpecifiers??module.moduleRequests.map(x=>x.specifier)),...Array.from(source.matchAll(/\bimport\s*\(\s*(['"])([^'"\r\n]+)\1\s*\)/g),x=>x[2])];
 for(const spec of new Set(raw)){if(isBuiltin(spec)){external.add(spec);continue;}if(spec.startsWith('.')||spec.startsWith('file:')){const target=fileURLToPath(new URL(spec,pathToFileURL(actual)));visit(target);continue;}assert(!spec.startsWith('/')&&!spec.includes(':'),'Nonlocal native module '+spec);const resolved=createRequire(pathToFileURL(actual)).resolve(spec);external.add(spec+'='+resolved);}
 };
 visit(path.resolve(root,entry));return{ready:true,entry,modules:[...seen.values()].sort((a,b)=>a.rel.localeCompare(b.rel)),runtimeReads:[...runtimeReads.values()].sort((a,b)=>a.rel.localeCompare(b.rel)),externals:[...external].sort(),copied,evaluated:false};
}
/** Normal Node callers may use the static parser without requiring VM flags themselves.
 * The parser child receives only a read-only configuration and never evaluates native code. */
export function preflightNativeDispatchDependencies(config){
 assert(config.prepareMissing!==true,'Native launch preflight must be read-only');
 const child=spawnSync(process.execPath,['--experimental-vm-modules',fileURLToPath(import.meta.url),'--probe-json'],{input:JSON.stringify(config),encoding:'utf8',maxBuffer:8*1024*1024,timeout:15000,windowsHide:true});
 assert(!child.error,child.error?.message);assert.equal(child.status,0,'Native dependency preflight refused: '+child.stderr);const report=JSON.parse(child.stdout);assert(report.ready&&report.evaluated===false&&report.modules.length>0);return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 if(process.argv[2]==='--probe-json'){assert.equal(process.argv.length,3);console.log(JSON.stringify(preflightNativeModuleClosure(JSON.parse(fs.readFileSync(0,'utf8')))));}
 else{const[stage,entry,canonical,changedFile,out]=process.argv.slice(2),changed=JSON.parse(fs.readFileSync(changedFile,'utf8')),report=preflightNativeModuleClosure({stage,entry,canonical,changed});if(out)fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({ready:true,modules:report.modules.length,externals:report.externals,evaluated:false}));}
}


