import {createHash} from 'node:crypto';
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const key=a=>a.join(','), chunk=([x,,z])=>[Math.floor(x/16),Math.floor(z/16)];
const xyz=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=1e7);
const seal=/^[0-9a-f]{64}$/;
const box=b=>Array.isArray(b)&&b.length===2&&b.every(xyz)&&b[1].every((n,i)=>n>b[0][i]&&n-b[0][i]<=48);
const inside=(a,b)=>a.every((n,i)=>n>=b[0][i]&&n<b[1][i]);
const fail=(reason,at)=>({ok:false,reason,...(at?{at}:{}),wouldClear:[],grantsClearance:false});

/** DEV preview only; ports must come from the exact pinned current stock world.
 * Bounds are independently pinned; clearance and full-tree read envelopes differ.
 * This does not authorize storage edits, support construction, or a road. */
export function previewForestRootUnion({before,bounds,boundsSha,roots}={},p){
 if(!seal.test(before??'')||!seal.test(boundsSha??'')||!box(bounds?.clear)||!box(bounds?.read)||
    hash(bounds)!==boundsSha||!inside(bounds.clear[0],bounds.read)||
    !inside(bounds.clear[1].map(n=>n-1),bounds.read)||
    !Array.isArray(roots)||roots.length<1||roots.length>8||
    roots.some(r=>!xyz(r?.root)||!xyz(r.anchor)||typeof r.key!=='string'||!seal.test(r.sha??'')||
      !inside(r.root,bounds.read)||!inside(r.anchor,bounds.clear))||
    new Set(roots.map(r=>r.key)).size!==roots.length||
    !['current','read','chunk'].every(k=>typeof p?.[k]==='function')) return fail('missing-pinned-input');
 const banks=new Map(),union=new Map();
 const current=()=>p.current()===before;
 function report(c){
   const id=key(c);
   if(!banks.has(id)){
    const src=p.chunk(...c);
    if(!Array.isArray(src?.sources)||!Array.isArray(src.rows))throw Error('unknown chunk');
    const byCell=new Map();
    for(const row of src.rows){
      if(!xyz(row?.at))throw Error('unknown chunk row');
      const k=key(row.at);
      byCell.set(k,byCell.has(k)?null:row);
    }
    banks.set(id,{sources:src.sources,byCell});
   }
   return banks.get(id);
 }
 const exact=(report,r)=>report.sources.filter(s=>s.enchanted===true&&s.sourceKey===r.key&&xyz(s.root)&&key(s.root)===key(r.root));
 try{
  if(!current())return fail('stale-before');
  for(const r of [...roots].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0)){
   const first=exact(report(chunk(r.anchor)),r);
   const rows=first[0]?.postHeadroomCells;
   if(first.length!==1||!Array.isArray(rows)||!rows.length||rows.length+union.size>1024||hash(rows)!==r.sha)
     return fail('incomplete-or-over-budget-root',r.anchor);
   const chunks=new Map();
   let touches=false;
   for(const row of rows){
    if(!Array.isArray(row)||row.length!==4)return fail('invalid-root-row');
    const at=row.slice(0,3), id=row[3];
    if(!xyz(at)||!inside(at,bounds.read)||![408,409,410].includes(id))return fail('disallowed-root-row',at);
    const k=key(at);
    if(union.has(k))return fail('duplicate-or-shared-root-row',at);
    touches||=key(r.anchor)===k;
    const c=chunk(at), bank=report(c);
    if(!chunks.has(key(c))){
      const match=exact(bank,r);
      if(match.length!==1||hash(match[0].postHeadroomCells)!==r.sha)return fail('incomplete-seam-source',at);
      chunks.set(key(c),c);
    }
    const e=bank.byCell.get(k), live=p.read(...at);
    if(e?.reason!=='emitted-unique'||e.sourceKey!==r.key||e.emittedMaterial!==id||
       e.claimants?.length!==1||e.claimants[0].sourceKey!==r.key||e.claimants[0].material!==id||
       live?.safe!==true||live.id!==id||live.layer!=='environment-tree')return fail('protected-mixed-or-unverified-cell',at);
    union.set(k,Object.freeze([...row]));
   }
   const cs=[...chunks.values()];
   if(!touches||cs.length>2||cs.length===2&&cs[0].reduce((n,v,i)=>n+Math.abs(v-cs[1][i]),0)!==1)
     return fail('unverified-necessary-root-or-seam',r.anchor);
  }
  const [lo,hi]=bounds.clear;
  for(let x=lo[0];x<hi[0];x++)for(let y=lo[1];y<hi[1];y++)for(let z=lo[2];z<hi[2];z++){
    const at=[x,y,z],live=p.read(...at),row=union.get(key(at));
    if(live?.safe!==true||live.id!==(row?.[3]??0))return fail('clearance-remains-blocked',at);
  }
  if(!current())return fail('stale-before');
  const wouldClear=[...union.values()].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
  return Object.freeze({ok:true,kind:'prestige-forest-root-union-advisory',before,boundsSha,
    wouldClear:Object.freeze(wouldClear),grantsClearance:false});
 }catch{return fail('unverified-stock-observation');}
}
