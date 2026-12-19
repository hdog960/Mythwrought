import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';

const digest=/^[a-f0-9]{64}$/;
const axes={north:[0,1],east:[-1,0],south:[0,-1],west:[1,0]};
const same=(a,b)=>a?.x===b?.x&&a?.feet===b?.feet&&a?.z===b?.z;
const close=(a,b)=>Math.abs(a-b)<1e-9;

/** Consume an independently pinned existing native entrance packet, not a pose
 * solver. Outputs key-drive targets only. Never teleport or count as gameplay.
 * The stock retained-descent controller uses the course's x/z + 0.5 convention.
 */
export function readEntranceKeyTargets(bytes,expected){
  if(!Buffer.isBuffer(bytes)||!bytes.length||bytes.length>65536||!digest.test(expected?.sha256??'')||
    createHash('sha256').update(bytes).digest('hex')!==expected.sha256)return null;
  let packet;
  try{packet=JSON.parse(bytes).publicApproachCourse;}catch{return null;}
  if(packet?.kind!=='candidate-only-stock-native-entrance-course'||packet.version!==1||packet.walkedStage!=='placement')return null;
  for(const k of ['scope','classification','plot','contractSha256','placementSha256','mountedImageSha256'])
    if(expected[k]===undefined||!equal(expected[k],packet[k]))return null;
  if(!['contractSha256','placementSha256','mountedImageSha256'].every(k=>digest.test(packet[k])))return null;
  const w=packet.winner, c=w?.course, entry=w?.entrance;
  if(!entry||!equal(entry,expected.entrance)||!Object.hasOwn(axes,entry.facing)||!Array.isArray(entry.at)||
    entry.at.length!==3||!entry.at.every(Number.isSafeInteger)||!Number.isSafeInteger(entry.index)||entry.index<0||
    ![.1,-.1,0,.25,-.25,.375,-.375].includes(w.offset)||w.forward?.ok!==true||w.reverse?.ok!==true||
    !Array.isArray(c)||c.length<4||c.length>64||!c.every(p=>['x','feet','z'].every(k=>Number.isFinite(p?.[k])))||
    !same(c[0],w.roadStart)||!same(c[entry.index>0?1:0],w.approachRoadEnd))return null;
  const [x,,z]=entry.at,[dx,dz]=axes[entry.facing],threshold=c.at(-2),inside=c.at(-1);
  if(!close(threshold.x,x+(dz?w.offset:0))||!close(threshold.z,z+(dx?w.offset:0))||
    inside.x!==x+dx||inside.z!==z+dz)return null;
  const inbound=Object.freeze(c.map(p=>Object.freeze({x:p.x+.5,feet:p.feet,z:p.z+.5})));
  return Object.freeze({inbound,outbound:Object.freeze(inbound.toReversed()),offset:w.offset,
    courseSha256:expected.sha256,mountedImageSha256:packet.mountedImageSha256,grantsGameplayAuthority:false});
}
