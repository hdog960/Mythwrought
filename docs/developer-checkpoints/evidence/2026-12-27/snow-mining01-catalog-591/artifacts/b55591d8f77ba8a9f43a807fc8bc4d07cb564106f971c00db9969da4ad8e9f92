import {frontierFormationMapName} from '../veilreach-expansion/frontier-formations.mjs';
import {frontierRarePlantName} from '../veilreach-expansion/frontier-archipelago-flora-catalog.mjs';
import {frontierMajorLandmarkMapName} from '../veilreach-expansion/frontier-major-landmarks.mjs';

import {frontierDungeonMapName} from '../veilreach-expansion/frontier-dungeon-catalog.mjs';
import {frontierCavernName} from '../veilreach-expansion/frontier-cavern-catalog.mjs';
import {isNavigationLandmarkId} from './navigation-observed-landmarks.mjs';

// Persistent, bounded observations; painting never invokes world generation.
export const OBSERVATION_LIMIT=32768, LANDMARK_LIMIT=128, SAMPLE_LIMIT=6;
const OBSERVATION_BYTE_LIMIT=2500000;
const LANDMARK_BYTE_LIMIT=65536;
export const NAVIGATION_LANDMARK_STORAGE_PREFIX='mythwrought-navigation00-landmarks-v1-';
const keyOf=(x,z)=>x+','+z;
const coord=n=>Number.isSafeInteger(n)&&Math.abs(n)<=10000000;
const tile=t=>Array.isArray(t)&&t.length===4&&coord(t[0])&&coord(t[1])&&/^#[0-9a-f]{6}$/i.test(t[2])&&Number.isInteger(t[3])&&t[3]>=-210&&t[3]<=257;
const landmarkTitles=Object.freeze({cave:'Observed natural cave passage',alpine:'Observed alpine rock',
 botany:'Observed rare plant','underworld-lowest':'Lowest Underworld Landing'});
const namedNaturalLandmarks=new Map([
 ['needlewalk-survey-vault','Needlewalk Survey Vault'],
 ['windcut-gate','Windcut Gate'],['windcut-hollow','Windcut Hollow'],['needlewalk','Needlewalk'],['needlewatch-relay','Needlewatch Relay'],['gleamstep-ravine','Gleamstep Ravine'],['gleamstep-lens','Gleamstep Lens'],['windcut-updraft','Windcut Updraft'],
 ['lee-root-gallery','Lee-root Gallery'],['cloudwell-tube','Cloudwell Tube'],['steps-fault','Obsidian Steps Fault'],['harbors-underquay','Harbors Underquay'],['gleamstep-north-updraft','Gleamstep Updraft North'],['gleamstep-south-updraft','Gleamstep Updraft South'],['frontier-archipelago-updraft','Archipelago Updraft']
]);
const institutionLabel=label=>typeof label==='string'&&label.length>0&&label.length<=64&&label.trim()===label&&!/[\x00-\x1f\x7f]/.test(label);
const mark=p=>p&&isNavigationLandmarkId(p.id)&&
 (p.kind==='botany'?frontierRarePlantName(p.id)!==undefined:
   Object.hasOwn(landmarkTitles,p.kind)||p.kind==='institution'&&institutionLabel(p.label))&&
 [p.x,p.y,p.z].every(Number.isFinite)&&Math.abs(p.x)<=40000000&&Math.abs(p.z)<=40000000&&p.y>=-210&&p.y<=257;
const landmarkData=({id,kind,x,y,z,label})=>Object.freeze({id,kind,x,y,z,...(kind==='institution'?{label}:{})});
const legacyLandmark=({kind})=>kind==='cave'||kind==='alpine';
export function createObservationCatalog({seed,discovery,storage=null}){
 if(!Number.isSafeInteger(seed)||!(discovery?.seen instanceof Set)||typeof discovery.has!=='function')throw Error('Real discovery required');
 const key='mythwrought-navigation00-observations-v1-'+seed;
 const landmarkKey=NAVIGATION_LANDMARK_STORAGE_PREFIX+seed;
 let tiles=new Map(),marks=new Map(),rawBefore=null,landmarksBefore=null,dirty=false,readOnly=false,warning='';
 try{
  if(storage&&(rawBefore=storage.getItem(key))!==null){
   if(rawBefore.length>OBSERVATION_BYTE_LIMIT)throw Error('Observation record too large');
   const v=JSON.parse(rawBefore);
   if(v.version!==1||v.seed!==seed||!Array.isArray(v.tiles)||v.tiles.length>OBSERVATION_LIMIT||!v.tiles.every(tile)||!Array.isArray(v.marks)||v.marks.length>LANDMARK_LIMIT||!v.marks.every(mark))throw Error('Invalid observation record');
   tiles=new Map(v.tiles.map(t=>[keyOf(t[0],t[1]),Object.freeze([...t])]));
   marks=new Map(v.marks.map(p=>[p.id,landmarkData(p)]));
   if(tiles.size!==v.tiles.length||marks.size!==v.marks.length)throw Error('Duplicate observation record');
   dirty=v.marks.some(p=>!legacyLandmark(p));
  }
  if(storage&&(landmarksBefore=storage.getItem(landmarkKey))!==null){
   if(landmarksBefore.length>LANDMARK_BYTE_LIMIT)throw Error('Landmark record too large');
   const v=JSON.parse(landmarksBefore);
   if(v.version!==1||v.seed!==seed||!Array.isArray(v.marks)||v.marks.length>LANDMARK_LIMIT||
     !v.marks.every(p=>mark(p)&&!legacyLandmark(p))||new Set(v.marks.map(p=>p.id)).size!==v.marks.length)
    throw Error('Invalid extended landmark record');
   for(const entry of v.marks){
    const normalized=landmarkData(entry),previous=marks.get(entry.id);
    if(previous&&JSON.stringify(previous)!==JSON.stringify(normalized))throw Error('Conflicting landmark record');
    marks.set(entry.id,normalized);
   }
   if(marks.size>LANDMARK_LIMIT)throw Error('Landmark capacity exceeded');
  }
 }catch(e){tiles.clear();marks.clear();readOnly=true;warning=String(e);}
 function writeRecord(slot,raw,previous){
  if(raw!==previous)storage.setItem(slot,raw);
  if(storage.getItem(slot)!==raw){readOnly=true;throw Error('Observation readback mismatch');}
  return raw;
 }
 return Object.freeze({
  key,landmarkKey,get warning(){return warning;},get readOnly(){return readOnly;},get tileCount(){return tiles.size;},
  ink(x,z){const k=keyOf(x,z);return discovery.seen.has(k)?tiles.get(k)?.[2]||'#35464a':'#122126';},
  height(x,z){const k=keyOf(x,z);return discovery.seen.has(k)?tiles.get(k)?.[3]??null:null;},
  has(x,z){return tiles.has(keyOf(x,z));},
  observeTile(x,z,ink,y,{witnessed=false}={}){
   const t=[x,z,ink,y],k=keyOf(x,z);
   if(readOnly||!witnessed||!tile(t)||!discovery.seen.has(k))return false;
   const prior=tiles.get(k);
   if(prior?.[2]===ink&&prior[3]===y)return true;
   if(!prior&&tiles.size>=OBSERVATION_LIMIT){warning='Observation capacity reached';return false;}
   tiles.set(k,Object.freeze(t));dirty=true;return true;
  },
  observeLandmark(p,{witnessed=false}={}){
   if(readOnly||!witnessed||!mark(p)||!discovery.has(p.x,p.z))return false;
   if(marks.has(p.id))return true;
   if(marks.size>=LANDMARK_LIMIT){warning='Landmark capacity reached';return false;}
   marks.set(p.id,landmarkData(p));dirty=true;return true;
  },
  visible(){return [...marks.values()].filter(p=>discovery.has(p.x,p.z)).map(p=>({...p,
   label:p.label??(legacyLandmark(p)?namedNaturalLandmarks.get(p.id)??frontierFormationMapName(p.id)??frontierMajorLandmarkMapName(p.id)??frontierCavernName(p.id)??frontierDungeonMapName(p.id):undefined)??
     (p.kind==='botany'?frontierRarePlantName(p.id):undefined)??landmarkTitles[p.kind]}));},
  flush(){
   if(readOnly)return false;
   if(!dirty)return true;
   if(!storage){dirty=false;return true;}
   try{
    if(storage.getItem(key)!==rawBefore||storage.getItem(landmarkKey)!==landmarksBefore){
     readOnly=true;throw Error('Observation record changed in another session');
    }
    const legacy=[],extended=[];
    for(const p of marks.values())(legacyLandmark(p)?legacy:extended).push(p);
    const raw=JSON.stringify({version:1,seed,tiles:[...tiles.values()],marks:legacy});
    const extra=JSON.stringify({version:1,seed,marks:extended});
    if(raw.length>OBSERVATION_BYTE_LIMIT||extra.length>LANDMARK_BYTE_LIMIT)throw Error('Observation storage budget exceeded');
    // Persist the new kinds before cleaning an older mixed record. An
    // interrupted cleanup can reopen both exact copies of a landmark safely.
    if(extended.length||landmarksBefore!==null)landmarksBefore=writeRecord(landmarkKey,extra,landmarksBefore);
    rawBefore=writeRecord(key,raw,rawBefore);
    dirty=false;warning='';return true;
   }catch(e){warning=String(e);return false;}
  }
 });
}
export function sampleNearbyObservations({catalog,discovery,player,residentAt,sample,refreshIndex=0,admit=null,radius=3,sampleLimit=SAMPLE_LIMIT}){
 if(![player.x,player.z].every(Number.isFinite)||!Number.isInteger(radius)||radius<1||radius>8||!Number.isInteger(sampleLimit)||sampleLimit<1||sampleLimit>SAMPLE_LIMIT)return 0;
 const cx=Math.floor(player.x/4),cz=Math.floor(player.z/4),candidates=[];
 for(let dz=-radius;dz<=radius;dz++)for(let dx=-radius;dx<=radius;dx++){
  if(dx*dx+dz*dz>radius*radius)continue;
  const x=cx+dx,z=cz+dz;
  if(admit||discovery.seen.has(keyOf(x,z)))candidates.push({x,z,d:dx*dx+dz*dz});
 }
 candidates.sort((a,b)=>a.d-b.d||a.z-b.z||a.x-b.x);
 const missing=candidates.filter(t=>!catalog.has(t.x,t.z)),known=candidates.filter(t=>catalog.has(t.x,t.z));
 const rotate=known.length?Math.abs(refreshIndex)%known.length:0;
 // Nearest unobserved tile gets first opportunity; rotate the remainder so
 // obstructed nearby tiles cannot permanently starve the outer flight radius.
 const first=missing.slice(0,1),rest=missing.slice(1);
 const shift=rest.length?Math.abs(refreshIndex*sampleLimit)%rest.length:0;
 let sampled=0;
 for(const t of [...first,...rest.slice(shift),...rest.slice(0,shift),...known.slice(rotate),...known.slice(0,rotate)]){
  if(sampled>=sampleLimit)break;
  const x=t.x*4+2,z=t.z*4+2;
  if(!residentAt(x,z))continue;
  sampled++;const observed=sample(x,z);
  if(observed&&(!admit||admit(t.x,t.z)))catalog.observeTile(t.x,t.z,observed.ink,observed.y,{witnessed:true});
 }
 return sampled;
}
