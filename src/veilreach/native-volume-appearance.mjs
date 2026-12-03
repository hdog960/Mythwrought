// Exact upper-world ambient/fog and camera depth equations from main.mjs
// pinned blob 1e6b67f22801ee9bf2586467b21bd7058a8cf6cf.
// No material art parity claim; callers supply the already resolved live
// sky light and fog uniforms. Diagnostic rendering stays unchanged.
export function veilreachProductionAppearance(value){
  if(value==null)return null;
  const vector=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isFinite(n)&&n>=0&&n<=2);
  if(!vector(value.skyLight)||!vector(value.fog))throw Error('invalid sky appearance');
  if(value.artQuality!==undefined&&![0,1].includes(value.artQuality))throw Error('invalid art quality');
  if(value.fastReject!==undefined&&typeof value.fastReject!=='boolean')throw Error('invalid ray reject mode');
  return {skyLight:value.skyLight.slice(),fog:value.fog.slice(),artQuality:value.artQuality??0,fastReject:value.fastReject??true};
}
export function veilreachSkyFog(distance){
  const t=Math.max(0,Math.min(1,(distance-55)/405));return .88*t*t*(3-2*t);
}
export function veilreachSkyClipZ(z){return z>68?z-.0481:1.0015*z-.1501;}
export function veilreachProductionVP({eye,forward,right,up,aspect,tan}){
  const vector=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
  if(![eye,forward,right,up].every(vector)||!Number.isFinite(aspect)||aspect<=0||!Number.isFinite(tan)||tan<=0)throw Error('invalid production camera');
  const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
  const R=right.map(n=>n/(aspect*tan)),U=up.map(n=>n/tan);
  return new Float32Array([...Array.from({length:3},(_,i)=>[R[i],U[i],1.0015*forward[i],forward[i]]).flat(),-dot(R,eye),-dot(U,eye),-1.0015*dot(forward,eye)-.1501,-dot(forward,eye)]);
}
