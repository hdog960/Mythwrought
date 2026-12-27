import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve,posix} from 'node:path';
import {pathToFileURL} from 'node:url';

const stagedPaths=[
  "./src/nonblock/stage-offline.mjs",
  "./sw-nonblock-stage.js",
];

const importMapMarker=/<script type="importmap" id="releaseModulePins">[\s\S]*?<\/script>/;
const productionDirectory='./assets/civilization/ordinary-desert-production/';
const productionPins=productionDirectory+'catalog-pins.mjs';

async function includeProductionGeometry(root,worker,paths,updatePins){
  if(!paths.includes(productionPins))return paths;
  const source=await readFile(resolve(root,productionPins),'utf8');
  const declaration=/^export const pins = (\{[\s\S]*\});\s*$/.exec(source);
  if(!declaration)throw new Error('Invalid ordinary production catalog pins');
  const {geometry}=JSON.parse(declaration[1]);
  const required=Object.entries(geometry).map(([version,producer])=>{
    if(!/^[a-f0-9]{64}$/.test(version)||!/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(producer))
      throw new Error('Invalid ordinary production geometry path');
    return './assets/civilization/'+producer+'/'+version+'.json.gz';
  });
  const absent=required.filter(path=>!paths.includes(path)).sort();
  if(!absent.length)return paths;
  if(!updatePins)throw new Error('Missing ordinary production geometry from the offline shell: '+absent.join(', '));
  const anchor='  '+JSON.stringify(productionPins)+',';
  if(!worker.includes(anchor))throw new Error('Missing ordinary production asset insertion point');
  const patched=worker.replace(anchor,()=>[anchor,...absent.map(path=>'  '+JSON.stringify(path)+',')].join('\n'));
  const index=paths.indexOf(productionPins)+1;
  await Promise.all(absent.map(path=>readFile(resolve(root,path))));
  await writeFile(resolve(root,'sw-m5.js'),patched);
  return [...paths.slice(0,index),...absent,...paths.slice(index)];
}

// Detect new runtime module edges that would otherwise make the game boot
// online and hang on a cold install. Includes literal dynamic imports and
// re-exports. Staging-only assets are listed separately but part of the seal.
// Conservatively reject any unresolved literal relative source, never cache
// it implicitly or silently rely on a network request after installation.
export async function assertOfflineModuleClosure(root,paths){
  const known=new Set(paths),missing=new Map();
  const pattern=/\b(?:import\s+(?:[^;]*?\sfrom\s*)?|export\s+(?:[^;]*?\sfrom\s*)?|import\s*\(\s*)['"]((?:\.\.?\/)[^'"]+\.mjs)['"]/g;
  await Promise.all(paths.filter(path=>path.startsWith('./src/')&&path.endsWith('.mjs')).map(async asset=>{
    const bytes=await readFile(resolve(root,asset),'utf8');
    for(const match of bytes.matchAll(pattern)){
      const imported='./'+posix.normalize(posix.join(posix.dirname(asset),match[1]));
      if(!known.has(imported)){
        const refs=missing.get(imported)??new Set();refs.add(asset);missing.set(imported,refs);
      }
    }
  }));
  if(missing.size)throw Error('Missing offline runtime module(s): '+[...missing].sort(([a],[b])=>a.localeCompare(b)).map(([path,refs])=>path+' from '+[...refs].sort().join(', ')).join('; '));
}
// Exact generated shell map shared by the writer and every installed dispatch.
// Repair only mutable pre-seal roots; readers never modify a sealed stage.
export function pinStageShellIndex(index,paths,release,{updatePins=false}={}) {
  const imports=Object.fromEntries(paths.filter(path=>path.endsWith('.mjs'))
    .map(path=>[path,path+'?mw-release='+release]));
  const pinScript='<script type="importmap" id="releaseModulePins">\n'+
    JSON.stringify({imports},null,2)+'\n</script>';
  const htmlPins=[
    ['release meta tag',/<meta name="mythwrought-release" data-mw-release="[^"]+" content="[^"]+">/,
      '<meta name="mythwrought-release" data-mw-release="'+release+'" content="'+release+'">'],
    ['stylesheet URL',/<link rel="stylesheet" href="\.\/styles\.css\?mw-release=[^"]+">/,
      '<link rel="stylesheet" href="./styles.css?mw-release='+release+'">'],
    ['main module URL',/<script type="module" src="\.\/src\/main\.mjs\?mw-release=[^"]+">/,
      '<script type="module" src="./src/main.mjs?mw-release='+release+'">'],
    ['module pin map',importMapMarker,pinScript]
  ];
  let pinnedIndex=index;
  for(const [name,pattern,expected] of htmlPins){
    const matches=[...index.matchAll(new RegExp(pattern.source,pattern.flags+'g'))];
    if(matches.length!==1)throw Error(matches.length?'Duplicate HTML '+name:'Missing HTML '+name);
    const actual=matches[0][0];
    if(!actual)throw new Error('Missing HTML '+name);
    if(actual===expected)continue;
    if(!updatePins)throw new Error('Stale HTML '+name);
    pinnedIndex=pinnedIndex.replace(pattern,()=>expected);
  }
  return pinnedIndex;
}

export function readStageShellDeclarations(worker,stage){
  const version=stage.match(/const STAGE_VERSION='(\d{8}-v\d+)'/)?.[1];
  const common=worker.match(/const SOURCE_ASSETS=\[([\s\S]*?)\];/)?.[1];
  const release=worker.match(/const ASSET_RELEASE='([^']+)'/)?.[1];
  if(!version||!common||!release||!stage.includes("const SITE_RELEASE='"+release+"'")||
      !worker.includes("const CACHE_NAME=CACHE_PREFIX+'"+release+"';"))throw Error('Stage shell declarations missing or mismatched');
  const listed=[...common.matchAll(/^\s*"([.]\/[^"\n]*)",?$/gm)].map(m=>m[1]);
  // Parse the generated literal array as JSON too: a malformed/unrecognized
  // line may never disappear from the module pin map silently.
  let literal;try{literal=JSON.parse('['+common.replace(/,\s*$/,'')+']');}catch{throw Error('Invalid stage shell asset array');}
  if(JSON.stringify(literal)!==JSON.stringify(listed))throw Error('Stage shell assets are not exact generated literals');
  const paths=[...listed,...stagedPaths];
  if(!listed.length||new Set(paths).size!==paths.length||paths.some(p=>typeof p!=='string'||!/^\.\/[\w./-]*$/.test(p)||p.includes('..')||p!=='./'&&p.endsWith('/')))throw Error('Stage shell paths invalid');
  return {version,release,listed,paths};
}

// The exact manifest hash alone does not prove that the generated HTML map
// and service-worker list agree. Verify both shell bytes and semantic closure.
export function assertSealedStageShell(manifest,readAsset){
  if(!manifest||typeof readAsset!=='function'||!manifest.assets||typeof manifest.assets!=='object')throw Error('Exact sealed stage shell required');
  const assets=manifest.assets,readPinned=p=>{const raw=readAsset(p);if(!Buffer.isBuffer(raw)||!Object.hasOwn(assets,p)||createHash('sha256').update(raw).digest('hex')!==assets[p])throw Error('Installed stage shell hash changed: '+p);return raw.toString('utf8');};
  const worker=readPinned('./sw-m5.js'),stage=readPinned('./sw-nonblock-stage.js');
  const {version,release,paths}=readStageShellDeclarations(worker,stage);
  if(manifest.version!==version||Object.keys(assets).length!==paths.length||paths.some(p=>!Object.hasOwn(assets,p)||!/^[a-f0-9]{64}$/.test(assets[p])))throw Error('Installed manifest differs from generated shell asset list');
  if(!paths.includes('./')||!paths.includes('./index.html')||assets['./']!==assets['./index.html'])throw Error('Stage shell entries disagree');
  const index=readPinned('./');if(readPinned('./index.html')!==index)throw Error('Stage shell entries disagree');
  pinStageShellIndex(index,paths,release);
  const updater=readPinned('./src/app-update.mjs');if(!updater.includes("export const GAME_RELEASE='"+release+"';"))throw Error('Stale game updater release');
  if(paths.includes('./recover.html')&&!readPinned('./recover.html').includes('data-mw-release="'+release+'"'))throw Error('Stale recovery release');
  return {version,release,modulePins:paths.filter(p=>p.endsWith('.mjs')).length,assets:paths.length};
}

export async function buildStageCacheManifest(root,{updatePins=false}={}) {
  if(updatePins){
    const decision=await readFile(resolve(root,productionDirectory,'decision.json'),'utf8').catch(e=>{if(e.code==='ENOENT')return null;throw e;});
    if(decision&&JSON.parse(decision).entries?.some(x=>x.productionReceivingParity)){
      const {verifyStagedProductionReceivingDecision}=await import(pathToFileURL(resolve(root,'tools/civilization/passive-production-receiving-parity.mjs')));
      await verifyStagedProductionReceivingDecision(root);
    }
  }
  const worker=await readFile(resolve(root,'sw-m5.js'),'utf8');
  const stage=await readFile(resolve(root,'sw-nonblock-stage.js'),'utf8');
  const {version,release,listed}=readStageShellDeclarations(worker,stage);
  const publicPaths=await includeProductionGeometry(root,worker,listed,updatePins);
  const paths=[...publicPaths,...stagedPaths];
  if(!paths.length||new Set(paths).size!==paths.length||paths.some(path=>
      path.includes('..')||/[?#]/.test(path)))throw new Error('Stage shell paths invalid');
  await assertOfflineModuleClosure(root,paths);
  const indexPath=resolve(root,'index.html');
  const index=await readFile(indexPath,'utf8');
  const pinnedIndex=pinStageShellIndex(index,paths,release,{updatePins});
  if(pinnedIndex!==index)await writeFile(indexPath,pinnedIndex);
  const updaterPath=resolve(root,'src/app-update.mjs');
  const updater=await readFile(updaterPath,'utf8');
  const releasePattern=/^export const GAME_RELEASE='[^']+';$/m;
  const declaration=updater.match(releasePattern)?.[0];
  const pinnedDeclaration="export const GAME_RELEASE='"+release+"';";
  if(!declaration)throw new Error('Missing game updater release');
  if(declaration!==pinnedDeclaration){
    if(!updatePins)throw new Error('Stale game updater release');
    await writeFile(updaterPath,updater.replace(releasePattern,()=>pinnedDeclaration));
  }
  const recoveryPath=resolve(root,'recover.html');
  const recovery=await readFile(recoveryPath,'utf8');
  const recoveryPin=/data-mw-release="[^"]+"/;
  const expectedRecovery='data-mw-release="'+release+'"';
  if(!recoveryPin.test(recovery))throw new Error('Missing recovery release');
  if(recovery.match(recoveryPin)[0]!==expectedRecovery){
    if(!updatePins)throw new Error('Stale recovery release');
    await writeFile(recoveryPath,recovery.replace(recoveryPin,()=>expectedRecovery));
  }
  const assets=await Promise.all(paths.map(async path=>{
    const bytes=await readFile(resolve(root,path==='./'?'index.html':path));
    return [path,createHash('sha256').update(bytes).digest('hex')];
  }));
  return {version,assets:Object.fromEntries(assets)};
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const root=process.cwd();
  const check=process.argv.includes('--check');
  const manifest=await buildStageCacheManifest(root,{updatePins:!check});
  const output=resolve(root,'nonblock-stage-assets.json');
  const body=JSON.stringify(manifest,null,2)+'\n';
  if(check){
    if(await readFile(output,'utf8')!==body)throw new Error('Stage cache manifest is stale');
  }else await writeFile(output,body);
  console.log(manifest.version,Object.keys(manifest.assets).length,'source-verified cache assets');
}
