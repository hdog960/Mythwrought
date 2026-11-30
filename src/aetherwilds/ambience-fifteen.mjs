// Original deterministic PCM ambience candidates; no samples or third-party assets.
// Host owns playback, mixing, accessibility and audio context.
export const AMBIENCE15=Object.freeze([
 {cue:'wind-birds',f:[117,233,467],noise:.32,rate:.6},
 {cue:'leaves-creaking-sap',f:[83,147,211],noise:.44,rate:.4},
 {cue:'soft-bubbling-chirps',f:[98,196,311],noise:.17,rate:1.2},
 {cue:'distant-bell-wind',f:[61,123,185],noise:.38,rate:.25},
 {cue:'crystal-chimes-water',f:[155,262,392],noise:.16,rate:.8},
 {cue:'grass-herd-wind',f:[73,109,173],noise:.48,rate:.5}
].map(v=>Object.freeze({...v,f:Object.freeze(v.f)})));
export function ambiencePCM15(index,{seconds=4,sampleRate=16000}={}){
 if(!Number.isInteger(index)||index<0||index>=6||!Number.isInteger(seconds)||seconds<1||seconds>8||![8000,16000,24000].includes(sampleRate))throw RangeError('bounded audio fixture');
 const d=AMBIENCE15[index],n=seconds*sampleRate,out=new Int16Array(n);let state=(0x42ac17^Math.imul(index+1,0x9e3779b1))>>>0,noise=0;
 for(let i=0;i<n;i++){state^=state<<13;state^=state>>>17;state^=state<<5;noise=.985*noise+.015*((state>>>0)/2147483648-1);const t=i/sampleRate,env=Math.sin(Math.PI*i/(n-1))**2,mod=.55+.45*Math.sin(2*Math.PI*d.rate*t)**2;
 const harmonic=d.f.reduce((s,f,k)=>s+Math.sin(2*Math.PI*f*t)/(k+2),0);out[i]=Math.round(32767*env*.22*(harmonic*.28*mod+noise*d.noise));}
 return out;
}
