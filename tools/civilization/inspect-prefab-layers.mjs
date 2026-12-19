import {createHash} from 'node:crypto';
import {lstat,readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const key=at=>at.join(',');
const pos=at=>Array.isArray(at)&&at.length===3&&at.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=512);
const wallPolicies=new Set(['wall-face','vertical-face']);
const structural=new Set(['wall','partition','foundation','floor','ceiling','structural','post']);
const xml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const add=(a,b)=>a.map((n,i)=>n+b[i]);

/** Read-only original/mount-input comparison. Reviewed pins must be supplied
 * independently by the developer; matching bytes are not a reviewer grant.
 * This does not mount terrain or certify a cell as a solid runtime anchor. */
export function inspectPrefabLayers({sourceBytes,sourceSha,reviewed}={}){
 if(!Buffer.isBuffer(sourceBytes)||sourceBytes.length>16*1024*1024||sha(sourceBytes)!==sourceSha)
  throw Error('Expected exact source pin');
 const source=JSON.parse(sourceBytes), authored=source.placements;
 let rows=authored;
 if(reviewed!==undefined){
  const {overlay,overlaySha,pinnedSourceSha}=reviewed??{};
  if(!overlay||!Array.isArray(overlay.staticPlacements)||pinnedSourceSha!==sourceSha||
     sha(JSON.stringify(overlay))!==overlaySha||(!overlay.original||sha(JSON.stringify(overlay.original))!==sourceSha))
   throw Error('Expected exact reviewed overlay pin and original');
  rows=overlay.staticPlacements;
 }
 if(typeof source.id!=='string'||!Array.isArray(rows)||rows.length>100000||
    rows.some(r=>!pos(r?.at)||typeof r.asset!=='string'))throw Error('Invalid bounded prefab cells');
 const occupancy=new Map(),layers=new Map(),fixtures=[];
 for(const row of rows){
  const name=key(row.at),group=occupancy.get(name)??[];group.push(row);occupancy.set(name,group);
  const layer=layers.get(row.at[1])??[];layer.push({at:row.at,asset:row.asset,role:row.role});layers.set(row.at[1],layer);
 }
 for(const row of rows){
  if(!/^pack[14]:/.test(row.asset))continue;
  let shape;
  try{shape=resolveHearthCell(row);}catch(err){
   fixtures.push({at:row.at,asset:row.asset,orientation:row.orientation,status:'unresolved-asset-or-orientation',
    reason:String(err.message),anchors:[]});continue;
  }
  if(!wallPolicies.has(shape.supportPolicy))continue;
  const item={at:row.at,asset:row.asset,orientation:row.orientation,policy:shape.supportPolicy};
  if(shape.supportPolicy==='vertical-face'&&(!pos(row.supportAt)||row.supportAt[1]!==row.at[1]||
    Math.abs(row.supportAt[0]-row.at[0])+Math.abs(row.supportAt[2]-row.at[2])!==1)){
   fixtures.push({...item,status:'unresolved-explicit-wall-anchor',anchors:[]});continue;
  }
  const points=shape.supportOffsets.map(offset=>add(row.at,offset));
  if(pos(row.supportAt)){
   if(shape.supportPolicy!=='vertical-face'&&!points.some(at=>key(at)===key(row.supportAt))){
    fixtures.push({...item,status:'unresolved-explicit-wall-anchor',anchors:[]});continue;
   }
   if(!points.some(at=>key(at)===key(row.supportAt)))points.push(row.supportAt);
  }
  const anchors=points.map(at=>{
   const owner=occupancy.get(key(at))??[];
   if(owner.length===0)return {at,presence:'absent'};
   if(owner.length!==1)return {at,presence:'ambiguous'};
   return {at,presence:structural.has(owner[0].role)?'authored-structure':'authored-nonstructure',
    asset:owner[0].asset,role:owner[0].role};
  });
  const status=!anchors.length?'unresolved-wall-offset':
   anchors.some(a=>a.presence==='absent')?'missing-authored-backing':
   anchors.every(a=>a.presence==='authored-structure')?'authored-backing-present':'authored-backing-needs-native-inspection';
  fixtures.push({...item,anchors,status});
 }
 return {mode:reviewed?'pinned-mount-input':'authored-source',id:source.id,sourceSha,
  ...(reviewed&&{overlaySha:reviewed.overlaySha}),provesNativePlacement:false,
  warning:'Authored layer diagnostic only. Missing authored backing needs native inspection; present backing is not certified solid. No placement or rendering proof.',
  layers:[...layers.entries()].sort(([a],[b])=>a-b).map(([y,cells])=>({y,count:cells.length,cells})),fixtures};
}

/** Compact batch advisory; never decides eligibility or site acceptance. */
export function summarizePrefabLayerInput({canonicalId,sourceVersion,blueprint,mountedOverlay,mountedOverlaySha256}={}){
 const base={advisoryOnly:true,provesNativePlacement:false};
 const unknown={...base,input:'not-verified',note:'no-authenticated-authored-source',warningCount:0,warningClasses:{},firstWarnings:[]};
 let sourceBytes, report, input='raw-only';
 try{
  if(blueprint?.id!==canonicalId)return unknown;
  sourceBytes=Buffer.from(JSON.stringify(blueprint));
 }catch{return unknown;}
 if(mountedOverlay&&mountedOverlaySha256)try{
  report=inspectPrefabLayers({sourceBytes,sourceSha:sourceVersion,
   reviewed:{overlay:mountedOverlay,overlaySha:mountedOverlaySha256,pinnedSourceSha:sourceVersion}});
  input='pinned-mount-input';
 }catch{}
 if(!report)try{report=inspectPrefabLayers({sourceBytes,sourceSha:sourceVersion});}catch{return unknown;}
 const warningClasses={},firstWarnings=[];
 let warningCount=0;
 for(const f of report.fixtures){
  if(f.status==='authored-backing-present')continue;
  warningCount++;warningClasses[f.status]=(warningClasses[f.status]??0)+1;
  if(firstWarnings.length<8)firstWarnings.push({at:f.at,asset:f.asset,status:f.status,
   anchors:f.anchors.slice(0,4).map(({at,presence})=>({at,presence}))});
 }
 return {...base,input,note:input==='raw-only'?'no-matching-stock-mount-input':'authored-check-only',
  warningCount,warningClasses,firstWarnings};
}

export function renderPrefabLayerSvg(report,y){
 const layer=report.layers.find(r=>r.y===y); if(!layer)throw Error('Unknown authored layer');
 const fixtures=report.fixtures.filter(f=>f.at[1]===y);
 // A single sheet is an inspection aid, not a substitute for the JSON report.
 if(layer.cells.length>4096||fixtures.length>4096)throw Error('Layer too dense for one readable SVG');
 let lowX=Infinity,lowZ=Infinity,highX=-Infinity,highZ=-Infinity;
 const bound=([x,,z])=>{lowX=Math.min(lowX,x);lowZ=Math.min(lowZ,z);highX=Math.max(highX,x);highZ=Math.max(highZ,z);};
 for(const cell of layer.cells)bound(cell.at);
 for(const fixture of fixtures)for(const anchor of fixture.anchors)bound(anchor.at);
 const width=highX-lowX+1,depth=highZ-lowZ+1;
 if(width>64||depth>64)throw Error('Layer exceeds 64×64 readable SVG bounds');
 const cx=at=>8+(at[0]-lowX)*12,cz=at=>32+(at[2]-lowZ)*12;
 const w=Math.max(540,width*12+16), h=depth*12+42;
 const rect=(at,color,label)=>'<rect x="'+cx(at)+'" y="'+cz(at)+'" width="11" height="11" fill="'+color+'"><title>'+xml(key(at)+' '+label)+'</title></rect>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"><rect width="100%" height="100%" fill="#fcfaf4"/>'+
  '<text x="8" y="17" font-family="monospace" font-size="12">'+xml(report.id+' y='+y+' · static only · red = missing/uncertain · green = authored')+'</text>'+
  layer.cells.map(c=>rect(c.at,structural.has(c.role)?'#b49b80':'#cbd6d8',c.asset)).join('')+
  fixtures.flatMap(f=>[rect(f.at,f.status==='authored-backing-present'?'#4269bc':'#ab3692',f.asset+' '+f.status),
   ...f.anchors.map(a=>rect(a.at,a.presence==='authored-structure'?'#489466':'#ba3a2d',a.asset??a.presence))]).join('')+'</svg>';
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const [src,sourceSha,reportPath,layer,...overlayArgs]=process.argv.slice(2);
 if(!src||!reportPath||!/^[-]?\d+$/.test(layer??'')||![0,2].includes(overlayArgs.length))
  throw Error('Usage: node inspect-prefab-layers.mjs source.json sourceSHA output.json layerY [reviewed-mount-input.json overlaySHA]');
 const sourceBytes=await readFile(src);
 let reviewed;
 if(overlayArgs.length){
  const [path,overlaySha]=overlayArgs, file=await readFile(path);if(file.length>32*1024*1024)throw Error('Overlay file too large');
  const obj=JSON.parse(file); reviewed={overlay:obj.overlay??obj,overlaySha,pinnedSourceSha:sourceSha};
 }
 const report=inspectPrefabLayers({sourceBytes,sourceSha,reviewed}), svg=renderPrefabLayerSvg(report,Number(layer));
 for(const path of [reportPath,reportPath+'.svg']){
  if(await lstat(path).catch(e=>{if(e.code!=='ENOENT')throw e;return null;}))throw Error('Output already exists: '+path);
 }
 await writeFile(reportPath,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 await writeFile(reportPath+'.svg',svg+'\n',{flag:'wx'});
}
