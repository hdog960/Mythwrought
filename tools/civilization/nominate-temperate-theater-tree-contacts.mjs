import {settlementFootprintBounds} from '../../src/civilization/settlement-footprint-cuts.mjs';
const key=(x,z)=>x+','+z;
const isCell=v=>Array.isArray(v)&&v.length>=3&&v.slice(0,3).every(Number.isSafeInteger);

/** Shared stock placement orientation expansion. Never invent an unproven turn. */
export function theaterPlacementChoices(placements){
  const choices=new Map();
  for(const placement of placements)for(const turn of placement.orientations){
    choices.set(turn,placement);
  }
  return choices;
}

/**
 * One authenticated nomination after stock static exhaustion. Index each column once and
 * rasterize the candidate-origin rectangles hit by each distinct tree. All hard owners and
 * unrecognized tree columns stay blocked. Neither this adapter nor authentication writes a world.
 */
export function discoverTemperateTheaterTreeContacts({placements,center,radius,reasonAt,districtAt,footprintMask,authenticate,expired=()=>false}){
  const reasons=new Map(), districts=new Set();
  const reason=(x,z)=>{
    const k=key(x,z);if(reasons.has(k))return reasons.get(k);
    const why=reasonAt(x,z);
    if(why==='district-tree')districts.add(districtAt(x,z));
    reasons.set(k,why); return why;
  };
  const choices=theaterPlacementChoices(placements);
  if(!choices.size||[...choices].some(([turn,p])=>footprintMask({...p,orientations:[turn]},center,radius,(x,z)=>reason(x,z)!==null).remaining()>0)||expired())return null;
  const treeRows=[], ownerColumns=new Set(), distinct=new Set(), duplicate=new Set();
  for(const tree of new Set([...districts].flatMap(d=>d?.trees??[]))){
    if(!isCell(tree?.origin)||!Array.isArray(tree.cells)||!tree.cells.every(isCell))continue;
    const root=String(tree.origin);if(distinct.has(root))duplicate.add(root);distinct.add(root);
    const columns=new Map();
    for(const at of tree.cells){const [x,,z]=at,k=key(x,z);if(reasons.get(k)==='district-tree'&&!columns.has(k))columns.set(k,at.slice(0,3));}
    if(columns.size)treeRows.push({root,columns});
  }
  for(const tree of treeRows)if(!duplicate.has(tree.root))for(const k of tree.columns.keys())ownerColumns.add(k);
  const ambiguous=new Set();
  for(const tree of treeRows)if(duplicate.has(tree.root))for(const k of tree.columns.keys())ambiguous.add(k);
  const n=2*radius+1, stride=n+1;
  let best;
  for(const [turn,p] of choices){
    if(expired())return null;
    const legal=footprintMask({...p,orientations:[turn]},center,radius,(x,z)=>{const why=reason(x,z),k=key(x,z);
      return why!==null&&(why!=='district-tree'||!ownerColumns.has(k)||ambiguous.has(k));});
    if(!legal.remaining())continue;
    const [width,,depth]=p.dimensions,s=p.setbacks;
    const {max:[w,d]}=settlementFootprintBounds({width,depth},{origin:[0,0,0],turns:turn});
    const x0=center[0]-Math.floor(w/2)-radius,z0=center[2]-Math.floor(d/2)-radius;
    const counts=new Uint32Array(n*n), delta=new Int32Array(stride*stride);
    for(const tree of treeRows){
      if(expired())return null;
      if(duplicate.has(tree.root))continue;
      delta.fill(0);let contributes=false;
      for(const [x,,z] of tree.columns.values()){
        const l=Math.max(0,x-x0-w-s+1), r=Math.min(n,x-x0+s+1);
        const t=Math.max(0,z-z0-d-s+1), b=Math.min(n,z-z0+s+1);
        if(l>=r||t>=b)continue;
        delta[t*stride+l]++;delta[t*stride+r]--;delta[b*stride+l]--;delta[b*stride+r]++;contributes=true;
      }
      if(!contributes)continue;
      for(let v=0;v<n;v++){let row=0;for(let u=0;u<n;u++){
        const i=v*stride+u;row+=delta[i];delta[i]=row+(v?delta[i-stride]:0);
        if(delta[i]>0)counts[v*n+u]++;
      }}
    }
    for(let v=0;v<n;v++)for(let u=0;u<n;u++){
      const count=counts[v*n+u],score=(u-radius)**2+(v-radius)**2,x=x0+u,z=z0+v;
      if(!count||legal.refuses(x,z,turn)||best&&(count>best.count||count===best.count&&score>=best.pose.score))continue;
      best={count,pose:{turn,min:[x-s,z-s],max:[x+w+s,z+d+s],score}};
    }
  }
  if(!best||expired())return null;
  const {pose}=best,contacts=[],roots=[];
  for(const tree of treeRows){
    if(duplicate.has(tree.root))continue;
    const at=[...tree.columns.values()].find(([x,,z])=>x>=pose.min[0]&&x<pose.max[0]&&z>=pose.min[1]&&z<pose.max[1]);
    if(at){contacts.push(at);roots.push(tree.root);}
  }
  if(contacts.length!==best.count||expired())return null;
  const proof=authenticate(contacts,roots);
  if(proof?.ok!==true||!Array.isArray(proof.record?.cells)||!proof.record.cells.length)return null;
  const proven=proof.record.trees?.map(t=>String(t.origin))??[String(proof.record.origin)];
  if(proven.length!==roots.length||new Set(proven).size!==proven.length||roots.some(root=>!proven.includes(root)))return null;
  return {pose,contacts,roots};
}
