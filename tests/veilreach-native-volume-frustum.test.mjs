import test from 'node:test';
import assert from 'node:assert/strict';
import {veilreachSideFrustum,veilreachOutsideSideFrustum,veilreachUploadedBounds} from '../src/veilreach/native-volume-frustum.mjs';
import {veilreachProductionVP} from '../src/veilreach/native-volume-appearance.mjs';
const norm=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
test('side rejection has an independent all-corners witness and preserves boundary boxes',()=>{
 let comparisons=0,rejected=0,retained=0;
 for(let i=0;i<32;i++){
  const eye=[Math.sin(i*1.2)*95,60+Math.cos(i*.7)*48,Math.sin(i*.9)*95],forward=norm([Math.cos(i*.7),Math.sin(i*.8)*.9,Math.sin(i*.7)]),right=norm(cross(forward,[0,1,0])),up=cross(right,forward);
  const aspect=1+(i%4)*.5,tan=.72;
  const vp=veilreachProductionVP({eye,forward,right,up,aspect,tan}),planes=veilreachSideFrustum(vp);
  for(let j=0;j<256;j++){
   const lo=[Math.sin(j*2.4+i)*130,40+Math.sin(j*.81+i)*100,Math.cos(j*1.32-i)*130],hi=lo.map((n,k)=>n+1+((j+k*7)%16)),bounds=[...lo,...hi];
   const points=Array.from({length:8},(_,k)=>lo.map((n,a)=>k&(1<<a)?hi[a]:n));
   const clips=points.map(p=>{const d=p.map((n,a)=>n-eye[a]),dot=v=>d.reduce((s,n,k)=>s+n*v[k],0);return [dot(right)/(aspect*tan),dot(up)/tan,dot(forward)];});
   if(veilreachOutsideSideFrustum(planes,bounds)){
    assert.ok([0,1].some(a=>[-1,1].some(sign=>clips.every(c=>c[2]+sign*c[a]<0))));rejected++;
   }else retained++;
   comparisons++;
  }
 }
 const vp=veilreachProductionVP({eye:[0,0,0],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:1,tan:1}),p=veilreachSideFrustum(vp);
 assert.equal(veilreachOutsideSideFrustum(p,[10,0,10,12,1,12]),false);
 assert.equal(veilreachOutsideSideFrustum(p,[-1,-1,-1,1,1,1]),false);
 assert.equal(veilreachOutsideSideFrustum(p,[Infinity,0,0,0,0,0]),false);
 assert.equal(veilreachOutsideSideFrustum(p,[20,0,2,21,1,3]),true);
 assert.equal(comparisons,8192);assert.ok(rejected>1000&&retained>100);
 console.log(JSON.stringify({comparisons,rejected,retained}));
});

test('uploaded opaque bounds use actual Float32 positions, including overhangs and invalid input',()=>{
 const data=new Float32Array([-17,21,33,0,0,0,0,0,1, 2,48,-8,0,0,0,0,0,1, 4,19,40,0,0,0,0,0,1]);
 assert.deepEqual(veilreachUploadedBounds(data),[-17,19,-8,4,48,40]);
 assert.equal(veilreachUploadedBounds(new Float32Array(0)),null);
 assert.equal(veilreachUploadedBounds([1,2]),null);
 data[0]=NaN;assert.equal(veilreachUploadedBounds(data),null);
 const planes=veilreachSideFrustum(veilreachProductionVP({eye:[0,0,0],forward:[0,0,1],right:[1,0,0],up:[0,1,0],aspect:1,tan:1}));
 assert.equal(veilreachOutsideSideFrustum(planes,veilreachUploadedBounds(data)),false);
});
