import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {isAbsolute,join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gunzipSync} from 'node:zlib';
const sha=b=>createHash('sha256').update(b).digest('hex');
const digest=/^[a-f0-9]{64}$/;
const point=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger);
const same=(a,b)=>point(a)&&a.every((n,i)=>n===b[i]);
const refuse=reason=>({state:'not-reusable',reason,alphaAuthority:false});
export function openWorkshopFixtureLookup(packageRoot,filesPin){
 assert(digest.test(filesPin),'expected externally supplied files.json SHA-256');
 const root=resolve(packageRoot),site=join(root,'site'),fileBytes=readFileSync(join(root,'files.json'));
 assert.equal(sha(fileBytes),filesPin,'untrusted Workshop file index');
 const files=JSON.parse(fileBytes);
 const tracked=relativePath=>{
  assert(!isAbsolute(relativePath)&&!relativePath.split(/[\\/]/).some(x=>x==='..'||x===''),'invalid Workshop path');
  const pin=files[relativePath];assert(Number.isSafeInteger(pin?.bytes)&&digest.test(pin.sha256),'untracked Workshop file');
  const bytes=readFileSync(join(site,relativePath));assert.equal(bytes.length,pin.bytes);assert.equal(sha(bytes),pin.sha256);
  return bytes;
 };
 const index=JSON.parse(tracked('workshop-data/index.json')),directory=JSON.parse(tracked('workshop-data/strips.json'));
 assert.equal(index.worldId,directory.worldId);assert.equal(index.plots.length,index.count);
 const entries=new Map();
 for(const r of index.plots){const a=entries.get(r.canonicalId)??[];a.push(r);entries.set(r.canonicalId,a);}
 const source=tracked('src/workshop-paged-runtime.mjs').toString();
 const hit=[...source.matchAll(/\bpacked:(\{[^}\r\n]*\})/g)];
 assert.equal(hit.length,1,'unsupported Workshop packed directory');
 const ranges=JSON.parse(hit[0][1]),cache=new Map();
 const readStrip=record=>{
  const stem='workshop-data/'+record.file,[bank,offset,length]=ranges[stem]??[];
  assert([bank,offset,length].every(Number.isSafeInteger)&&bank>=0&&offset>=0&&length>0,'bad sealed Workshop byte range');
  const path='workshop-data/offline/'+bank+'.bin';
  if(!cache.has(path)){cache.clear();cache.set(path,tracked(path));}
  const bytes=cache.get(path);assert(offset+length<=bytes.length,'truncated Workshop range');
  const raw=gunzipSync(bytes.subarray(offset,offset+length),{maxOutputLength:record.bytes});
  assert.equal(raw.length,record.bytes);assert.equal(sha(raw),record.sha256);
  const rows=JSON.parse(raw);assert.equal(rows.length,record.count);return rows;
 };
 return ({canonicalId,sourceVersion,localAnchor,asset})=>{
  if(typeof canonicalId!=='string'||!digest.test(sourceVersion??'')||!point(localAnchor)||
     typeof asset!=='string'||!/^pack[1-5]:\d{3}$/.test(asset)) return refuse('invalid-exact-fixture-key');
  const identified=entries.get(canonicalId)??[];
  const matches=identified.filter(r=>r.sourceVersion===sourceVersion&&r.payloadSha256===sourceVersion);
  if(matches.length!==1)return refuse(matches.length?'ambiguous-source':'no-exact-source-version');
  const [plot]=matches;if(!plot.completeProjection||plot.turns!==0||!point(plot.origin))return refuse('unsupported-workshop-plot-transform');
  if(localAnchor.some((v,i)=>v<plot.localBounds.min[i]||v>plot.localBounds.max[i]))return refuse('anchor-outside-exact-source');
  const worldAnchor=localAnchor.map((v,i)=>v+plot.origin[i]),stripe=Math.floor(worldAnchor[0]/directory.width),
   records=(directory.stripes[stripe]??[]).filter(r=>r.index===plot.index);
  if(records.length!==1)return refuse(records.length?'ambiguous-workshop-strip':'missing-workshop-strip');
  const rows=readStrip(records[0]).filter(row=>same(row.at,worldAnchor));
  if(rows.length!==1)return refuse(rows.length?'ambiguous-fixture-anchor':'fixture-anchor-not-found');
  const [row]=rows;if(row.asset!==asset||Number(asset[4])!==row.owner)return refuse('different-fixture-asset-or-owner');
  if(typeof row.variant!=='string'||!row.variant||row.workshopDividerCell)return refuse('no-reusable-physical-variant');
  if(!Number.isSafeInteger(row.yaw)||row.yaw<0||row.yaw>3)return refuse('unverified-physical-yaw');
  return {state:'exact-workshop-baseline',worldId:index.worldId,plot:plot.index,canonicalId,sourceVersion,localAnchor,asset,
   worldAnchor,variant:row.variant,yaw:row.yaw,variantBasis:typeof row.variantBasis==='string'?row.variantBasis:null,variantProvenance:/^workshop-private-owner-selection-\d{8}-\d{4}$/.test(row.variantBasis??'')?'workshop-owner-selection-record':'visual-precedent-only',stripSha256:records[0].sha256,
   filesPin,catalogScope:'private-workshop-only',alphaAuthority:false};
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const [root,pin,canonicalId,sourceVersion,anchor,asset,...extra]=process.argv.slice(2);
 assert(root&&pin&&canonicalId&&sourceVersion&&anchor&&asset&&!extra.length,'PACKAGE_ROOT FILES_SHA256 ORIGINAL_ID SOURCE_SHA256 X,Y,Z ASSET');
 const result=openWorkshopFixtureLookup(root,pin)({canonicalId,sourceVersion,localAnchor:anchor.split(',').map(v=>/^-?\d+$/.test(v)?Number(v):NaN),asset});
 console.log(JSON.stringify(result,null,2));if(result.state==='not-reusable')process.exitCode=2;
}
