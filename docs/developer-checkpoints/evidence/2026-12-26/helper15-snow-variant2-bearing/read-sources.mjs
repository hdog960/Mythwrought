import {openPinnedBuilderSources,authenticatePinnedBlueprint} from './tools/civilization/pinned-builder-sources.mjs';
import {writeFileSync} from 'node:fs';
const f=await openPinnedBuilderSources(process.env.BUILDER),dir=process.env.TMPDIR+'/frozen';
const all=[...f.sources].filter(([id])=>id.includes(':watchtower:'));
console.error(f.builderHead,f.builderTree,all.length);
for(const [id,source] of all){
 const b=await f.inherited.inspectBlueprint(id,source.version);
 const sha=authenticatePinnedBlueprint(b,source);
 let moon=0,roles={},pack={};
 for(const m of b.modules??[])for(const [x,y,z,asset] of m.cells??[]){
  if(asset.startsWith('pack5:'))pack[asset]=(pack[asset]??0)+1;
  if(asset==='pack5:081'){moon++;roles[m.role]=(roles[m.role]??0)+1}
 }
 if(id.startsWith('r3:watchtower:snow:')||moon){
  writeFileSync(dir+'/'+id.replaceAll(':','_')+'.json',JSON.stringify(b),{flag:'wx'});
  if(moon)console.error(id,sha,moon,roles);
 }
 console.log(JSON.stringify({id,sha,source:source.sourcePath,sourceBlob:source.sourceBlob,version:source.version,modules:b.modules?.length,moon,roles,pack}));
}
