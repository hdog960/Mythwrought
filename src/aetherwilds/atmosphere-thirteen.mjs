import {BIOMES} from './provider.mjs';
const clamp13=(v,a,b)=>Math.max(a,Math.min(b,v));
const blend13=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const frozen13=v=>Object.freeze(v);
export const ATMOSPHERES13=frozen13([
 {id:'meadow-breeze',fog:[153,218,192],night:[51,76,105],density:.12,sound:'wind-birds',particle:'petal'},
 {id:'canopy-light',fog:[134,182,128],night:[46,68,75],density:.19,sound:'leaves-creaking-sap',particle:'pollen'},
 {id:'spore-glow',fog:[208,157,219],night:[80,52,112],density:.20,sound:'soft-bubbling-chirps',particle:'spore'},
 {id:'spectral-mist',fog:[104,115,141],night:[43,49,72],density:.28,sound:'distant-bell-wind',particle:'mist'},
 {id:'prism-haze',fog:[168,216,231],night:[65,75,119],density:.10,sound:'crystal-chimes-water',particle:'glint'},
 {id:'sun-dust',fog:[227,186,119],night:[78,65,85],density:.16,sound:'grass-herd-wind',particle:'dust'}
].map(v=>frozen13({...v,fog:frozen13(v.fog),night:frozen13(v.night)})));
// Host time is an input, never a second clock. No main-world sky assets.
export function sampleSky13({phase,weights,quality=1,reducedMotion=false,reducedFlash=false}={}){
 if(!Number.isFinite(phase)||phase<0||phase>=1||!Array.isArray(weights)||weights.length!==6||weights.some(v=>!Number.isFinite(v)||v<0)||Math.abs(weights.reduce((s,v)=>s+v,0)-1)>1e-5||!Number.isFinite(quality))return null;
 const day=clamp13(.5+.7*Math.sin(2*Math.PI*(phase-.25)),0,1),twilight=1-Math.abs(2*day-1);
 const fog=[0,0,0];let density=0;for(let i=0;i<6;i++){const a=ATMOSPHERES13[i],c=blend13(a.night,a.fog,day);for(let j=0;j<3;j++)fog[j]+=weights[i]*c[j];density+=weights[i]*a.density;}
 const zenith=blend13([35,47,90],[75,204,211],day),horizon=blend13([71,72,116],[193,170,235],day);
 const azimuth=2*Math.PI*phase,body=frozen13({kind:'ringed-celestial',direction:frozen13([Math.cos(azimuth),Math.sin(azimuth)*.72,.65]),ringTilt:.34,angularRadius:.12});
 const aurora=day<.28&&!reducedMotion?clamp13((.28-day)*2,0,.45):0;
 return frozen13({zenith:frozen13(zenith),horizon:frozen13(horizon),fog:frozen13(fog.map(Math.round)),density,ambient:.28+.62*day,twilight,body,aurora:reducedFlash?aurora*.4:aurora,cloudBudget:Math.floor(32*clamp13(quality,0,1)),particleBudget:reducedMotion?0:Math.floor(48*clamp13(quality,0,1)),audio:frozen13(ATMOSPHERES13.map((a,i)=>frozen13({cue:a.sound,gain:weights[i]*.5})))});
}
export const EFFECTS13=frozen13([
 {id:'dream-current',biome:BIOMES[0],lift:2.2,fallScale:.62,drift:.35},
 {id:'canopy-current',biome:BIOMES[1],lift:1.6,fallScale:.78,drift:.22},
 {id:'elastic-spore',biome:BIOMES[2],lift:0,fallScale:1,drift:0,bounce:3.8},
 {id:'spectral-pool',biome:BIOMES[3],lift:0,fallScale:1,drift:.25,slow:.72},
 {id:'resonant-levitation',biome:BIOMES[4],lift:2.8,fallScale:.55,drift:0},
 {id:'titan-wind',biome:BIOMES[5],lift:.4,fallScale:.9,drift:1.2}
].map(frozen13));
const normal13=()=>frozen13({kind:'normal',lift:0,fallScale:1,driftX:0,driftZ:0,bounce:0,movementScale:1});
// Bounded influence only; authoritative host must validate collision and apply once.
export function sampleInfluence13(view,zones){
 if(!view||view.dimension!=='aetherwilds_v1'||view.resident!==true||view.creativeFlight===true||view.swimming===true||view.ladder===true||view.safeExit!==true||![view.x,view.y,view.z].every(Number.isFinite)||!Array.isArray(zones)||zones.length>32)return normal13();
 const candidates=[];
 for(const z of zones){const d=EFFECTS13.find(v=>v.id===z?.effect);if(!d||z.biome!==d.biome||view.biome!==d.biome||z.enabled!==true||z.telegraphed!==true||![z.x,z.y,z.z,z.radius,z.height].every(Number.isFinite)||z.radius<=0||z.radius>16||z.height<=0||z.height>24)continue;
 const r=Math.hypot(view.x-z.x,view.z-z.z),dy=Math.abs(view.y-z.y);if(r>=z.radius||dy>=z.height/2)continue;
 const strength=(1-r/z.radius)*(1-dy/(z.height/2));candidates.push({d,z,strength});}
 candidates.sort((a,b)=>b.strength-a.strength||a.d.id.localeCompare(b.d.id)||a.z.x-b.z.x||a.z.z-b.z.z||a.z.y-b.z.y);
 const c=candidates[0];if(!c)return normal13();const {d,z,strength:s}=c;
 const angle=Number.isFinite(z.direction)?z.direction:0;
 const bounce=d.bounce&&view.grounded===true&&view.entered===true&&view.bounceReady===true?d.bounce*s:0;
 return frozen13({kind:d.id,lift:d.lift*s,fallScale:1-(1-d.fallScale)*s,driftX:d.drift*s*Math.cos(angle),driftZ:d.drift*s*Math.sin(angle),bounce,movementScale:1-(1-(d.slow??1))*s,requiresHostCollision:true});
}
