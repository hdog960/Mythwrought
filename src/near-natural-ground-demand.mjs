// Private first-view natural surface candidate policy. No persistence or allocation.
// The stock stream alone retires/selects/uploads owners under existing caps.
const xs=Object.freeze([-.90,-.77,-.45,0,.45,.77,.90]);
const ys=Object.freeze([-.08,-.31,-.55]);
export const NEAR_NATURAL_LIMITS=Object.freeze({reach:48,maxRing:3,rays:xs.length*ys.length,maxSwaps:3,angleBucket:.14,positionBucket:2,slowProbeMs:4,pauseFrames:3});
const number3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),finiteBounds=v=>v?.length===6&&Array.from(v).every(Number.isFinite);
const cxcz=p=>[Math.floor(p.x/16),Math.floor(p.z/16)],ring=(c,p)=>Math.max(Math.abs(c.cx-Math.floor(p.x/16)),Math.abs(c.cz-Math.floor(p.z/16)));
export function eligibleNearNaturalCamera(player,wanted){return wanted instanceof Set&&wanted.size===25&&player?.onGround===true&&[player.x,player.z,player.feet,player.vX,player.vZ].every(Number.isFinite)&&player.feet>=3&&player.feet<16&&Math.hypot(player.vX,player.vZ)<=.001;}
const signature=(p,c)=>[Math.floor(p.x/NEAR_NATURAL_LIMITS.positionBucket),Math.floor(p.feet/NEAR_NATURAL_LIMITS.positionBucket),Math.floor(p.z/NEAR_NATURAL_LIMITS.positionBucket),Math.floor(Math.atan2(c.forward[0],c.forward[2])/NEAR_NATURAL_LIMITS.angleBucket),Math.floor(Math.asin(Math.max(-1,Math.min(1,c.forward[1])))/NEAR_NATURAL_LIMITS.angleBucket),c.aspect,c.tan].join('|');
export function exactNearNaturalHit(hit,world,player,wanted,{regionAt,naturalAt}){
 if(!hit||!number3(hit.hit)||!hit.hit.every(Number.isSafeInteger)||!Number.isFinite(hit.distance)||hit.distance<=0||hit.distance>NEAR_NATURAL_LIMITS.reach)return null;
 const [x,y,z]=hit.hit,owner=regionAt(x,y,z);if(!owner||owner.section!==0||wanted.has(owner.key)||ring(owner,player)<=1||ring(owner,player)>NEAR_NATURAL_LIMITS.maxRing)return null;
 const actual=world.get(x,y,z),natural=naturalAt(world,hit.hit);if(![1,2,3,4,7].includes(actual)||natural!==actual)return null;
 return {...owner,at:[x,y,z],id:actual,distance:hit.distance};
}
// One real stock ray per eligible settled frame. No new ray while mesh work is pending.
// World/revision/pose buckets start one finite sweep; slow probe yields cooldown frames,
// and the caller must revalidate the actual donor before performing any stock exchange.
export function createNearNaturalDemand({raycast,regionAt,naturalAt,readRevision,profile,clock=()=>performance.now()}){
 let identity=null,revisionReader=null,revision=null,key=null,index=0,swaps=0,pause=0;
 const rays=ys.flatMap(y=>xs.map(x=>[x,y]));
 function reset(next,key0,rev){identity=next;key=key0;revision=rev;index=0;swaps=0;pause=0;}
 function next(world,player,camera,wanted){
  if(!eligibleNearNaturalCamera(player,wanted)||!profile(world)||!camera||![camera.eye,camera.forward,camera.right,camera.up].every(number3)||![camera.aspect,camera.tan].every(Number.isFinite)||camera.aspect<=0||camera.tan<=0)return null;
  if(identity!==world){revisionReader=readRevision(world);reset(world,null,revisionReader());}
  const rev=revisionReader(),k=signature(player,camera);if(rev!==revision||k!==key)reset(world,k,rev);
  if(pause>0){pause--;return null;}if(swaps>=NEAR_NATURAL_LIMITS.maxSwaps||index>=rays.length)return null;
  const [sx,sy]=rays[index++],direction=camera.forward.map((v,i)=>v+camera.right[i]*sx*camera.aspect*camera.tan+camera.up[i]*sy*camera.tan),begin=clock();
  const hit=raycast(world,camera.eye,direction,NEAR_NATURAL_LIMITS.reach);if(clock()-begin>NEAR_NATURAL_LIMITS.slowProbeMs)pause=NEAR_NATURAL_LIMITS.pauseFrames;
  if(revisionReader()!==revision)return null;
  return exactNearNaturalHit(hit,world,player,wanted,{regionAt,naturalAt});
 }
 return {next,reset(){identity=null;key=null;revision=null;index=0;swaps=0;pause=0;},committed(){swaps++;},status(){return {rays:index,swaps,pause};}};
}
// Donor may be an outer natural ground owner only: never a source, body,
// wet/unknown geometry, or any uploaded part that touches the padded frustum.
// It is selected BEFORE probing; one existing owner is exchanged for one
// actual first-hit owner, no cap/upper/body/renderer budget change.
export function chooseNearNaturalDonor({world,player,planes,chunks,wanted,body,authored,outside,sectionBounds}){
 if(!eligibleNearNaturalCamera(player,wanted)||!planes||!(chunks instanceof Map)||typeof authored!=='function'||!body)return null;
 const [cx,cz]=cxcz(player),bounds=sectionBounds(0),donors=[];
 for(const [key,gpu] of chunks){if(!wanted.has(key)||body.has(key)||!/^[-]?\d+,[-]?\d+$/.test(key)||!gpu||gpu.section!==0)continue;
  const [x,z]=key.split(',').map(Number),c={cx:x,cz:z,section:0,key};if(Math.max(Math.abs(x-cx),Math.abs(z-cz))<=1||authored(c)||gpu.waterCount!==0||gpu.water?.count>0||gpu.indexedWater||gpu.waterIndexCount>0)continue;
  const padded=[x*16-1,bounds.minY-1,z*16-1,x*16+17,bounds.maxY+2,z*16+17];if(!outside(planes,padded))continue;
  const parts=[];if(gpu.count>0||gpu.styledOpaque)parts.push(gpu.visualBounds);if(gpu.packedOpaque)parts.push(gpu.packedOpaque.bounds);if(gpu.instancedRoof)parts.push(gpu.instancedRoof.bounds);if(gpu.brickRoof)parts.push(gpu.brickRoof.bounds);
  if(!parts.length||parts.some(b=>!finiteBounds(b)||!outside(planes,b)))continue;
  donors.push({...c,distance:(x-cx)**2+(z-cz)**2});
 }
 return donors.sort((a,b)=>b.distance-a.distance||a.cz-b.cz||a.cx-b.cx)[0]??null;
}

