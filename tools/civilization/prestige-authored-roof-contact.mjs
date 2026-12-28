import {createHash} from 'node:crypto';
import {resolveAuthoredPack3Asset} from '../../src/builder-assets/pack3.mjs';
import {resolveManualFivePackAsset, normalizeBuilderOrientation} from '../../src/builder-assets/manual-five-pack.mjs';
import {biome130Block} from '../../src/biome130-registry.mjs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const key=at=>at.join(',');
const EPS=1e-8, axes=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const structural=new Set(['foundation','floor','wall','roof','ceiling','column','pillar','beam','support','structural','trim']);
const kinds=v=>structural.has(v.kind)?v.kind:structural.has(v.role)?v.role:null;
const coords=v=>[v.x,v.y,v.z];
const boxValid=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&[0,1,2].every(i=>b[i]<b[i+3]);
const cube=[[0,0,0,1,1,1]];
function stockBoxes(material,orientation,variant,numericId){
  if(material==='live:stone'||material==='live:wood')return cube;
  if(material.startsWith('pack3:'))return resolveAuthoredPack3Asset(material,normalizeBuilderOrientation(orientation)).shape.boxes;
  if(material.startsWith('biome130:')){
    const b=biome130Block(material,normalizeBuilderOrientation(orientation));return b.solid?b.boxes:[];
  }
  return resolveManualFivePackAsset(material,{orientation,variant,numericId}).collisionBoxes;
}
/** Positive-area face contact only; edge/corner/proximity and occupied nominal cells never count. */
function touching(a,b,delta){
  const axis=delta.findIndex(x=>x!==0),dir=delta[axis],other=[0,1,2].filter(i=>i!==axis);
  return a.boxes.some(x=>b.boxes.some(y=>
    Math.abs(x[axis+(dir===1?3:0)]-(y[axis+(dir===1?0:3)]+dir))<=EPS&&
    other.every(i=>Math.min(x[i+3],y[i+3])-Math.max(x[i],y[i])>EPS)));
}
/**
 * Exact authored voxel roof screening before candidate install/browser. A roof may overhang:
 * the proof is physical face-connected to an authored foundation, not one support per column.
 * This does NOT authenticate source ownership, model static load/strength, decide aesthetic edits,
 * grant a site, or apply to a different non-voxel source schema. Caller must authenticate payload.
 */
export function inspectAuthoredRoofContact(blueprint, expectedPayloadSha256){
  const payloadSha256=blueprint&&sha(blueprint),subject={schema:'mythwrought.authored-roof-contact.v1',canonicalId:blueprint?.id??null,payloadSha256,grantsPlacementAuthority:false};
  const refused=(reason,extra={})=>({...subject,state:'refused',reason,...extra});
  if(!blueprint||!expectedPayloadSha256||payloadSha256!==expectedPayloadSha256)return refused('unverified-exact-source');
  if(!Array.isArray(blueprint.voxels))return {...subject,state:'not-applicable',reason:'no-authored-voxel-schema'};
  const authored=blueprint.voxels.filter(v=>kinds(v)),roof=authored.filter(v=>kinds(v)==='roof');
  if(!roof.length)return {...subject,state:'not-applicable',reason:'no-authored-roof-cells'};
  const nodes=new Map(),seen=new Set(),unknown=[],cache=new Map(),overrides=new Map();
  for(const o of blueprint.nativeMaterialOverrides??[]){
    if(!Array.isArray(o.at)||o.at.length!==3||!o.at.every(Number.isSafeInteger)||overrides.has(key(o.at)))return refused('invalid-native-material-override');
    overrides.set(key(o.at),o.asset);
  }
  for(const v of authored){
    const at=coords(v),k=key(at),kind=kinds(v),material=overrides.get(k)??v.material;
    if(!at.every(Number.isSafeInteger)||seen.has(k))return refused('invalid-or-duplicate-authored-structural-cell',{at});
    seen.add(k);
    try{
      const turn=v.orientation??0,variant=v.physicalVariant??null,numericId=v.numericId??null;
      const pin=JSON.stringify([material,turn,variant,numericId]);
      if(!cache.has(pin))cache.set(pin,stockBoxes(material,turn,variant,numericId));
      const boxes=cache.get(pin);
      if(!Array.isArray(boxes)||!boxes.length||!boxes.every(boxValid))throw Error('missing physical collision boxes');
      if(boxes.some(b=>b.some((c,i)=>c < -EPS||c > 1+EPS)))throw Error('multi-cell geometry requires mounted contact adapter');
      nodes.set(k,{at,kind,material,boxes});
    }catch(error){unknown.push({at,kind,material,reason:String(error.message)});}
  }
  const rooted=new Set([...nodes].filter(([,n])=>n.kind==='foundation').map(([k])=>k)),queue=[...rooted];
  const adjacent=(n,delta)=>key(n.at.map((v,i)=>v+delta[i]));
  for(let i=0;i<queue.length;i++){
    const a=nodes.get(queue[i]);
    for(const delta of axes){
      const k=adjacent(a,delta),b=nodes.get(k);
      if(b&&!rooted.has(k)&&touching(a,b,delta)){rooted.add(k);queue.push(k);}
    }
  }
  const missing=roof.filter(v=>!rooted.has(key(coords(v)))).map(v=>{
    const at=coords(v),a=nodes.get(key(at)),below=nodes.get(key([at[0],at[1]-1,at[2]]));
    const neighbors=a?axes.map(delta=>({delta,neighbor:nodes.get(adjacent(a,delta))})).filter(x=>x.neighbor).map(({delta,neighbor:b})=>({at:b.at,material:b.material,physicalContact:touching(a,b,delta)})):[];
    const gap=a&&below?Math.max(0,1+Math.min(...a.boxes.map(b=>b[1]))-Math.max(...below.boxes.map(b=>b[4]))):null;
    return {at,material:overrides.get(key(at))??v.material,reason:!a?'unresolved-physical-roof-geometry':!below?'no-direct-bearing-or-foundation-connected-neighbor':'no-foundation-connected-physical-contact',verticalGap:gap,neighbors};
  });
  const report={roofCells:roof.length,rootedRoofCells:roof.length-missing.length,unsupportedRoofCells:missing.length,foundationCells:[...nodes.values()].filter(n=>n.kind==='foundation').length,unresolvedStructuralCells:unknown.length,unresolved:unknown,unsupported:missing};
  if(missing.length)return refused(unknown.length?'roof-contact-unresolved':'unsupported-physical-roof',report);
  return {...subject,state:'verified',...report};
}
export function requireAuthoredRoofContact(blueprint,expectedPayloadSha256){
  const result=inspectAuthoredRoofContact(blueprint,expectedPayloadSha256);
  if(result.state==='refused'){const error=new Error('Authored roof source preflight: '+result.reason+' ('+(result.unsupportedRoofCells??0)+' roof cells); '+JSON.stringify(result.unsupported?.slice(0,8)??result.unresolved?.slice(0,8)??[]));error.code='AUTHORED_ROOF_CONTACT_REFUSAL';error.report=result;throw error;}
  return result;
}
