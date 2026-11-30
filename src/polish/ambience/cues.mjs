// Local, bounded environmental one-shots; no creature or gameplay state.
export const CUE_NAMES=Object.freeze(['bird','drip','rustle','gust']);
export function cueFor(kind,daylight){
 if(kind==='cave')return 'drip';
 if(kind==='forest')return daylight>.35?'bird':'rustle';
 if(kind==='plains')return daylight>.35?'bird':'gust';
 if(['snow','desert','mountain'].includes(kind))return 'gust';
 return null;
}
export function buildCue(name,rate=22050){
 if(!CUE_NAMES.includes(name)||!Number.isInteger(rate)||rate<8000||rate>48000)throw new TypeError('invalid cue');
 const n=Math.round(rate*.8),out=new Float32Array(n),tau=2*Math.PI;let seed=137,filtered=0;
 for(let i=0;i<n;i++){
  const t=i/(n-1),s=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;filtered=.92*filtered+.08*(seed/2147483648-1);
  const envelope=Math.sin(Math.PI*t)**2;let wave=0;
  if(name==='bird'){const chirp=Math.sin(tau*(1550*s+420*s*s));wave=.12*chirp*(.5+.5*Math.sin(tau*5*s))**2;}
  if(name==='drip')wave=.15*Math.sin(tau*(740*s-260*s*s))*Math.exp(-5*t);
  if(name==='rustle')wave=.18*filtered*(.5+.5*Math.sin(tau*9*s));
  if(name==='gust')wave=.15*filtered+.025*Math.sin(tau*46*s);
  out[i]=envelope*wave;
 }
 out[0]=out[n-1]=0;return out;
}
