import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import {openPinnedBuilderSources,readPinnedBlueprint} from '../tools/civilization/pinned-builder-sources.mjs';
import {createPack3RuntimeStage,Pack3ChunkBudgetExceeded,pack3CompactAssetBudget,pack3HasFullRoofUnderlay,
  validatePack3ChunkVertexBudget} from '../src/builder-assets/pack3-runtime.mjs';
import {touchingRoofUnderlays} from '../src/builder-assets/pack3-roof-contact.mjs';
import {runtimeSectionForY} from '../src/world-height.mjs';

const t0=performance.now();
const [builder,screen,output]=process.argv.slice(2);
assert.ok(builder&&screen&&output,'Pass the pinned Builder checkout, the exact neighbor screen and a fresh output path.');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const sourceId='r2:jeweler:desert:medium:01';
const screenBytes=await readFile(screen),{builderHead:screenHead,builderTree:screenTree,results:[screenRow]}=JSON.parse(screenBytes);
assert.equal(screenRow.id,sourceId);
const {builderHead,builderTree,sources,inherited}=await openPinnedBuilderSources(builder);
assert.deepEqual([builderHead,builderTree],[screenHead,screenTree]);
assert.equal(screenRow.metrics.current.alignmentsWithinRawLimit,0);
const source=sources.get(sourceId),origin=screenRow.metrics.current.alignment;
assert.equal(source.version,screenRow.version);
const {blueprint}=await readPinnedBlueprint(inherited,source);
const pack=(blueprint.placements??blueprint.voxels).flatMap(cell=>{
  const asset=cell.asset??cell.material;
  if(!asset.startsWith('pack3:'))return [];
  const at=cell.at??[cell.x,cell.y,cell.z];
  const yaw=cell.orientation??'north';
  return [{at:at.map((value,axis)=>value+origin[axis]),asset,yaw,authoredRoof:true}];
});
assert.equal(pack.length,509);
assert.ok(pack.every(({asset,yaw})=>asset==='pack3:023'&&[0,'north','none'].includes(yaw)));
const records=pack.map(({yaw,...row})=>({...row,orientation:yaw}));
const sectionOf=([x,y,z])=>[Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y)].join(',');
const groups=new Map();
for(const row of pack){
  const section=sectionOf(row.at);
  if(!groups.has(section))groups.set(section,[]);
  groups.get(section).push(row);
}
const sections=[];
for(const [section,entries] of groups){
  const contacts=touchingRoofUnderlays(entries,pack3HasFullRoofUnderlay);
  const totals={raw:0,vertices:0,bytes:0};
  for(const entry of entries){
    const costs=pack3CompactAssetBudget(entry.asset,entry.yaw,true,contacts.get(entry));
    for(const field of Object.keys(totals))totals[field]+=costs[field];
  }
  sections.push({section,cells:entries.length,touchingCells:contacts.size,...totals});
}
sections.sort((a,b)=>b.raw-a.raw||a.section.localeCompare(b.section));
assert.equal(sections[0].raw,screenRow.metrics.current.minimum);
function mustRefuse(action){
  let response;
  assert.throws(action,error=>{
    if(!(error instanceof Pack3ChunkBudgetExceeded))return false;
    response={reason:error.message,section:error.sectionKey};
    return true;
  });
  return response;
}
const intrinsic=mustRefuse(()=>validatePack3ChunkVertexBudget(records,{allowIndexed:true}));
const world={seed:180,edits:new Map(),get:()=>0};
const owner=createPack3RuntimeStage(world,{worldId:'original-jeweler-section-only',allowIndexed:true});
const control=[180,7,180];
owner.placeMany([{at:control,asset:'pack3:023',orientation:'north'}]);
const saved=owner.serialize(), oldShape=owner.readShape(...control);
const placement=mustRefuse(()=>owner.placeMany(records,{allowAuthoredRoofs:true}));
assert.deepEqual(placement,intrinsic);
assert.equal(owner.serialize(),saved);
assert.deepEqual(owner.readShape(...control),oldShape);
assert.equal(owner.entries().length,1);
assert.equal(world.edits.size,0);
const report={scope:'Authenticated intrinsic Pack 3 refusal at the minimum raw original pose. Ordinary support, installed optics and whole-building approval were not tested.',
  builderHead,builderTree,sourceId,sourceVersion:source.version,sourceBlob:source.sourceBlob,originalPack3Cells:pack.length,origin,
  rawScreenSha256:digest(screenBytes),sections,limits:{raw:24000,vertices:12000,bytes:432000},intrinsic,placement,
  control:{at:control,cellsAfter:owner.entries().length,stockEditsAfter:world.edits.size,snapshotSha256:digest(saved),placementPreserved:true,collisionShapePreserved:true},
  elapsedMs:Math.round(performance.now()-t0)};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(report,null,2));
