// Exact ordinary aperture demand: a source-visible upper+ground pair in ring3
// or one independently corroborated ground-only aperture. No extended general view.
const rays=[[0,0],[0,-.24],[0,.12],[0,-.12],[-.12,0],[.12,0],[-.12,-.24],[.12,-.24],[0,-.36],[-.12,-.45],[-.12,-.60],[-.05,-.45],[-.05,-.60],[0,-.48],[0,-.65],[.12,-.45],[.12,-.60]];
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export const APERTURE_LIMITS=Object.freeze({reach:56,ring:3,rays:rays.length,pairs:1,groundOnly:1,acceptedViewCache:4});
// Exact source-ray nominations only. Never retain mesh bytes or GPU owners.
const exactView=(c,wanted)=>JSON.stringify([c.eye,c.forward,c.right,c.up,c.aspect,c.tan,[...wanted].sort()]);
const sameCell=(a,b)=>a?.key===b?.key&&a?.section===b?.section&&a?.at?.every((v,i)=>v===b?.at?.[i]);
export function createSurfaceApertureDemand({raycast,regionAt,readRevision,profile,clock=()=>performance.now()}){
 let worldRef=null,read=null,rev=null,signature=null,index=0,byColumn=new Map(),ground=new Map(),pendingPair=null,used=false,cool=0,refusals=0,finished=false;
 let exact=null,cacheRev=null,replay=null,replayProbes=0;const cache=new Map(),contexts=new WeakMap();
 function clearSweep(){signature=null;index=0;byColumn=new Map();ground=new Map();pendingPair=null;used=false;cool=0;refusals=0;finished=false;replay=null;replayProbes=0;}
 function hit(world,p,camera,wanted,[sx,sy]){
  const dir=camera.forward.map((v,i)=>v+camera.right[i]*sx*camera.tan*camera.aspect+camera.up[i]*sy*camera.tan),before=clock(),h=raycast(world,camera.eye,dir,APERTURE_LIMITS.reach);if(clock()-before>4)cool=3;
  if(read()!==rev||!h||!finite3(h.hit)||!h.hit.every(Number.isSafeInteger))return null;
  const a=h.hit,row=world.manual14Layer?.get?.(a),reg=regionAt(...a),distance=Math.hypot(...a.map((v,i)=>v+.5-camera.eye[i]));
  if(!row?.shape?.collisionBoxes?.length||!row.at?.every((v,i)=>v===a[i])||!reg||![0,1].includes(reg.section)||Math.max(Math.abs(reg.cx-Math.floor(p.x/16)),Math.abs(reg.cz-Math.floor(p.z/16)))!==3||distance>APERTURE_LIMITS.reach)return null;
  const record={...reg,at:[...a],distance,ray:[sx,sy]};contexts.set(record,exact);return record;
 }
 function next(world,p,camera,wanted){
  if(!profile(world)||!p?.onGround||![p.x,p.feet,p.z,p.vX,p.vZ].every(Number.isFinite)||p.feet<3||p.feet>=16||Math.hypot(p.vX,p.vZ)>.001||!(wanted instanceof Set)||wanted.size!==25||!camera||![camera.eye,camera.forward,camera.up,camera.right].every(finite3)||![camera.tan,camera.aspect].every(Number.isFinite))return null;
  if(worldRef!==world){worldRef=world;read=readRevision(world);cache.clear();cacheRev=null;clearSweep();}
  const r=read(),sig=[...camera.eye.map(x=>Math.floor(x*4)),...camera.forward.map(x=>Math.floor(x*32)),camera.aspect,camera.tan].join('|');
  if(r!==cacheRev){cache.clear();cacheRev=r;}
  if(r!==rev||sig!==signature){clearSweep();rev=r;signature=sig;}
  exact=exactView(camera,wanted);
  // Cache exact prior accepted view only; any changed camera, wanted keys,
  // source revision or world gets an ordinary fresh bounded sweep. Two fresh
  // stock rays must reproduce prior exact cells before an exchange is proposed.
  if(replay&&replay.key!==exact)replay=null;
  if(!replay&&!used&&!pendingPair&&cache.has(exact)){const c=cache.get(exact);replay={key:exact,c,index:0,fresh:[]};}
  if(used)return null;if(pendingPair){if(pendingPair.every(x=>wanted.has(x.key))){used=true;return null;}return pendingPair;}
  if(cool){cool--;return null;}
  if(replay){const old=replay.c.rays[replay.index++],v=hit(world,p,camera,wanted,old.ray);replayProbes++;
   if(!sameCell(v,old)||wanted.has(v.key)||read()!==rev){cache.delete(replay.key);replay=null;return null;}
   replay.fresh.push(v);if(replay.fresh.length<replay.c.rays.length)return null;
   const fresh=replay.fresh;pendingPair=replay.c.single?[{...fresh[0],confirmed:fresh}]:fresh;replay=null;return pendingPair;
  }
  if(index===rays.length){
   finished=true;
   // A paired first-hit column won immediately during the sweep. Only now,
   // if none won, permit a single actual ground owner seen through two
   // independent real rays hitting different authored cells in that owner.
   const choices=[...ground.values()].filter(a=>a.length>=2&&!wanted.has(a[0].key)).sort((a,b)=>b.length-a.length||Math.min(...a.map(v=>v.distance))-Math.min(...b.map(v=>v.distance))||a[0].key.localeCompare(b[0].key));
   if(choices.length){const hits=choices[0];pendingPair=[{...hits[0],confirmed:[hits[0],hits[1]]}];return pendingPair;}return null;
  }
  const v=hit(world,p,camera,wanted,rays[index++]);if(!v)return null;
  const k=`${v.cx},${v.cz}`,both=byColumn.get(k)??new Map();both.set(v.section,v);byColumn.set(k,both);
  if(v.section===0&&!wanted.has(v.key)){const hits=ground.get(k)??[];if(!hits.some(h=>h.at.every((n,i)=>n===v.at[i])))hits.push(v);ground.set(k,hits);}
  if(both.size===2){const pair=[both.get(0),both.get(1)];if(pair.every(x=>!wanted.has(x.key))){pendingPair=pair;return pair;}}
  return null;
 }
 function accepted(){
  if(pendingPair&&read&&read()===rev&&rev===cacheRev){const single=pendingPair.length===1,hits=single?pendingPair[0].confirmed:pendingPair;
   if(hits?.length===2&&hits.every(v=>contexts.get(v)===exact)){const records=hits.map(({key,section,at,ray})=>({key,section,at:[...at],ray:[...ray]}));cache.delete(exact);cache.set(exact,{single,rays:records});while(cache.size>APERTURE_LIMITS.acceptedViewCache)cache.delete(cache.keys().next().value);}
  }
  used=true;pendingPair=null;replay=null;
 }
 return Object.freeze({next,status(){return {complete:used||finished&&!pendingPair,used,probes:index,replayProbes,acceptedViews:cache.size};},reset(){clearSweep();},accepted,rejected(){if(++refusals>=3){used=true;pendingPair=null;replay=null;}}});
}
