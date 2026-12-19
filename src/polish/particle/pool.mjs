// Transient, fixed-capacity cosmetic particles. No world reads or gameplay writes.
export const CAPACITY=256;
const validPos=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6)&&p[1]>=-210&&p[1]<=257;
const validColor=c=>Array.isArray(c)&&c.length===3&&c.every(x=>Number.isFinite(x)&&x>=0&&x<=1);
const specs=Object.freeze({break:[12,.55,2.2,7],place:[5,.32,.7,4],landing:[8,.45,1.1,6],leaf:[1,2,.18,5]});
function seed(id){let h=2166136261;for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);return h>>>0;}
export function createParticlePool(){
 // position xyz, velocity xyz, age, lifetime, rgb, diameter; 12 floats/slot.
 const data=new Float32Array(CAPACITY*12),ids=new Set();let count=0,enabled=true,reduced=false;
 function clear(){count=0;ids.clear();}
 function configure({enabled:e=true,reducedMotion:r=false}={}){enabled=e===true;reduced=r===true;if(!enabled||reduced)clear();}
 function emit(event){
  const {id,kind,at,color,confirmed}=event??{};
  if(!enabled||reduced||confirmed!==true||typeof id!=='string'||!/^[A-Za-z0-9:_-]{1,96}$/.test(id)||!Object.hasOwn(specs,kind)||!validPos(at)||!validColor(color)||ids.has(id))return 0;
  const [amount,life,speed,size]=specs[kind];let h=seed(id);const rand=()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296;};
  ids.add(id);if(ids.size>2048)ids.delete(ids.values().next().value);
  const n=Math.min(amount,CAPACITY-count);
  for(let i=0;i<n;i++){const j=count++*12;data.set(at,j);data[j+3]=(rand()-.5)*speed;data[j+4]=kind==='leaf'?-.15:rand()*speed;data[j+5]=(rand()-.5)*speed;data[j+6]=0;data[j+7]=life*(.75+.25*rand());data.set(color,j+8);data[j+11]=size*(.7+.3*rand());}
  return n;
 }
 function step(dt){if(!enabled||reduced)return;if(!Number.isFinite(dt)||dt<0||dt>.1){clear();return;}for(let i=count-1;i>=0;i--){const j=i*12;data[j+6]+=dt;if(data[j+6]>=data[j+7]){count--;if(i!==count)data.copyWithin(j,count*12,count*12+12);continue;}data[j+4]-=dt*.8;for(let k=0;k<3;k++)data[j+k]+=data[j+3+k]*dt;}}
 // Caller owns reusable output; eight floats/particle = 8192 bytes maximum.
 function writeBatch(out){if(!(out instanceof Float32Array)||out.length<CAPACITY*8)throw new TypeError('bounded output required');for(let i=0;i<count;i++){const j=i*12,k=i*8;for(let a=0;a<3;a++)out[k+a]=data[j+a];for(let a=0;a<4;a++)out[k+3+a]=data[j+8+a];out[k+7]=Math.max(0,1-data[j+6]/data[j+7]);}return count;}
 return Object.freeze({configure,emit,step,clear,writeBatch,count:()=>count});
}
