/** Pure authored-hill geometry. The caller supplies revision-bound stock terrain
 * and complete owner/water/protection observations. No world or writer ports. */
const profiles=Object.freeze({
  desert:Object.freeze({shape:'wind-dune',surface:257,subsurface:258,reach:4,step:1}),
  snow:Object.freeze({shape:'snow-drift',surface:272,subsurface:278,reach:3,step:1}),
  mountain:Object.freeze({shape:'rock-bench',surface:402,subsurface:400,reach:2,step:2}),
  'enchanted-forest':Object.freeze({shape:'woodland-terrace',surface:405,subsurface:403,reach:3,step:2}),
  temperate:Object.freeze({shape:'meadow-rise',surface:1,subsurface:3,reach:4,step:2}),
});
const integer=x=>Number.isSafeInteger(x);
const pair=x=>Array.isArray(x)&&x.length===2&&x.every(n=>integer(n)&&Math.abs(n)<=10000000);
const digest=/^[0-9a-f]{64}$/;
const fail=(reason,at)=>({ok:false,reason,...(at&&{at}),edits:[],grantsAuthority:false});
const string=(x,z)=>x+','+z;
const noise=(seed,x,z)=>((Math.imul(seed^Math.imul(x,73856093),19349663)^Math.imul(z,83492791))>>>0)%3;
const dis=(x,z,lo,hi)=>Math.max(lo[0]-x,x-hi[0]+1,lo[1]-z,z-hi[1]+1,0);

/** One detached transaction may change this many cells, whether earth, whole trees, support or paving. */
export const maxPrestigeBrushEdits=40960;

export function planPrestigeHillBrush({scope,biome,footprint,padY,clearHeight,shoulders=[],maxEdits=maxPrestigeBrushEdits,readCell,current,inspectFill}={}){
  const palette=Object.hasOwn(profiles,biome)?profiles[biome]:null;
  const {min,max}=footprint??{};
  const [w,d]=pair(min)&&pair(max)?[max[0]-min[0],max[1]-min[1]]:[0,0];
  if(!palette||!pair(min)||!pair(max)||w<1||d<1||w>192||d>192||
     !integer(padY)||!integer(clearHeight)||clearHeight<2||clearHeight>64||padY-10< -210||padY+clearHeight>256||
     !scope||!integer(scope.seed)||typeof scope.site!=='string'||typeof scope.generator!=='string'||
     !/^civ:surface-v1:-?\d+:-?\d+:-?\d+$/.test(scope.site)||Number(scope.site.split(':')[2])!==scope.seed||
     scope.generator!=='mythwrought-world-ascension-v120'||!integer(maxEdits)||maxEdits<1||maxEdits>40960||
     !digest.test(scope.beforeSha256??'')||typeof readCell!=='function'||typeof current!=='function'||(inspectFill!==undefined&&typeof inspectFill!=='function')||
     !Array.isArray(shoulders)||shoulders.length>32||!shoulders.every(pair))return fail('invalid-input');
  const lo=min.map(n=>n-1),hi=max.map(n=>n+1), shoulderKeys=new Set(shoulders.map(([x,z])=>string(x,z)));
  if(shoulderKeys.size!==shoulders.length||shoulders.some(([x,z])=>dis(x,z,lo,hi)!==1||
    !(x>=lo[0]&&x<hi[0]||z>=lo[1]&&z<hi[1])))return fail('invalid-shoulder');
  const cells=new Map(),columns=[],edits=[],bankToe=[],waters=new Map(),clipped=new Set();
  // The complete read envelope includes the irregular skirt and two water rings.
  // Index within it, keeping the same per-cell observations for every later read.
  const edge=palette.reach+2, stride=w+2+2*edge, levels=clearHeight+11;
  const columnKey=(x,z)=>(z-lo[1]+edge)*stride+x-lo[0]+edge;
  const read=(x,y,z)=>{
    const k=columnKey(x,z)*levels+y-(padY-10);
    if(!cells.has(k)){
      const r=readCell(x,y,z);
      if(!r||!['solid','empty','local-cave','water','protected'].includes(r.kind)||!integer(r.id)||r.id<0||
          (r.kind!=='protected'&&(['empty','local-cave'].includes(r.kind)!==(r.id===0))))throw {reason:'unverified-cell',at:[x,y,z]};
      cells.set(k,{kind:r.kind,id:r.id,bounded:r.verifiedBounded===true});
    }
    return cells.get(k);
  };
  const fresh=()=>{if(current()!==true)throw {reason:'stale-world'};};
  const low=padY-10;
  function waterNear(x,z){
    let near=Infinity;
    for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++){
      const u=x+dx,v=z+dz,k=columnKey(u,v);
      if(!waters.has(k)){
        let found=false;
        for(let y=low;y<=padY+clearHeight;y++)if(read(u,y,v).kind==='water')found=true;
        waters.set(k,found);
      }
      if(waters.get(k))near=Math.min(near,Math.max(Math.abs(dx),Math.abs(dz)));
    }
    return near;
  }
  try{
    fresh();
    for(let z=lo[1]-palette.reach;z<hi[1]+palette.reach;z++)for(let x=lo[0]-palette.reach;x<hi[0]+palette.reach;x++){
      const distance=dis(x,z,lo,hi), shoulder=shoulderKeys.has(string(x,z)), core=distance===0||shoulder;
      const jitter=noise(scope.seed,x,z);
      if(!core&&distance>Math.max(1,palette.reach-(jitter===0?1:0)))continue;
      let drop=distance*palette.step;
      if(biome==='desert')drop+=Math.abs(x-(lo[0]+hi[0]-1)/2)>Math.abs(z-(lo[1]+hi[1]-1)/2)?jitter:0;
      if(biome==='snow')drop+=Number(z<lo[1]&&jitter===1);
      if(biome==='mountain')drop+=Number(distance===1&&jitter===2);
      if(biome==='enchanted-forest')drop=2*Math.ceil((distance+Number(jitter===2))/2);
      if(biome==='temperate')drop=Math.max(1,Math.floor(distance*distance/3)+Number(jitter===2));
      const top=core?padY:padY-Math.max(1,drop);
      if(top<=low)continue;
      columns.push({xz:[x,z],topY:top,zone:shoulder?'shoulder':core?'platform':'slope'});
    }
    let toeY=Infinity;
    column: for(const col of columns){
      fresh();const {xz:[x,z],topY,zone}=col,core=zone!=='slope';
      if(core)for(let y=topY+1;y<=topY+clearHeight;y++){
        const r=read(x,y,z);
        if(r.kind!=='empty')throw {reason:r.kind==='water'?'water-halo':'protrusion',at:[x,y,z]};
      }
      const near=waterNear(x,z),start=read(x,topY,z);
      if(near<2&&core)throw {reason:'water-halo',at:[x,topY,z]};
      if(near<2)continue; // preserve the river and its full horizontal halo
      const capped=start.kind==='solid';
      // A retained natural pad cap can conceal a shallow void after excavation.
      // Keep the cap itself, but use the same bounded authenticated fill directly beneath it.
      if(capped&&(!core||read(x,topY-1,z).kind==='solid'))continue;
      // A covered fringe stays exactly as generated; this is not a burial path.
      if(!core&&read(x,topY+1,z).kind!=='empty')continue;
      const next=[];
      for(let y=capped?topY-1:topY;y>=low;y--){
        const r=read(x,y,z);
        if(r.kind==='solid')break;
        if(!core&&r.kind==='protected'){clipped.add(col);continue column;}
        // An optional decorative skirt may taper off above a deep void instead
        // of turning a supported platform into a rejected lot. Never float fill.
        if(y===low){
          if(!core){clipped.add(col);continue column;}
          throw {reason:'no-solid-contact',at:[x,y,z]};
        }
        if(r.kind==='local-cave'&&!r.bounded)throw {reason:'unverified-local-cave',at:[x,y,z]};
        if(!['empty','local-cave'].includes(r.kind))throw {reason:'protected-fill',at:[x,y,z]};
        if(inspectFill){
          const verdict=inspectFill(x,y,z);
          if(verdict==='protected'&&!core){clipped.add(col);continue column;}
          if(verdict!=='clear')throw {reason:verdict==='protected'?'protected-fill':'unverified-fill',at:[x,y,z]};
        }
        next.push({at:[x,y,z],prior:r.id,state:{id:y===topY?palette.surface:palette.subsurface,rotation:0}});
      }
      if(!core&&next.length)toeY=Math.min(toeY,topY);
      // Second ring can use only one layer at the completed hill’s common lowest toe.
      if(near===2){
        if(core)throw {reason:'water-second-ring-platform',at:[x,topY,z]};
        if(next.length===1&&dis(x,z,lo,hi)>=2)bankToe.push(next[0]);
        continue;
      }
      if(edits.length+next.length>maxEdits)throw {reason:'local-edit-budget',at:[x,topY,z]};
      edits.push(...next);
    }
    const acceptedToe=bankToe.filter(edit=>edit.at[1]===toeY);
    if(edits.length+acceptedToe.length>maxEdits)throw {reason:'local-edit-budget'};
    edits.push(...acceptedToe);
    fresh();
  }catch(error){return fail(typeof error?.reason==='string'?error.reason:'unverified-read',error?.at);}
  edits.sort((a,b)=>a.at[0]-b.at[0]||a.at[2]-b.at[2]||a.at[1]-b.at[1]);
  return {ok:true,kind:'prestige-hill-brush-read-only-v1',scope:{...scope},biome,palette,
    footprint:{min:[...min],max:[...max]},platform:{min:lo,max:hi,topY:padY},shoulders:shoulders.map(p=>[...p]),
    columns:columns.filter(c=>!clipped.has(c)),edits,work:{edits:edits.length,editBytes:new TextEncoder().encode(JSON.stringify(edits)).byteLength,maxEdits},grantsAuthority:false};
}
