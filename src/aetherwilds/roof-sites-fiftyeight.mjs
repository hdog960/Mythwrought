import {BIOMES,createAetherwildsProvider} from './provider.mjs';
import {createComposedWorld} from './composed-world.mjs';
import {deepAnomaly} from './regional-content.mjs';
import {foldedPrimaryLayout57,diagnoseFoldedPrimary57,foldedPrimaryOverlay57} from './folded-primary-fiftyseven.mjs';
const AIR='aw:air',freeze=Object.freeze,mix=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;},hash=(s,i,j)=>mix(s^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^0xa991),orders=new Map(),key=(x,z)=>x+','+z;
function rotate(x,z,r){for(let i=0;i<r;i++)[x,z]=[-z,x];return [x,z];}
function profile(side){
 if(orders.has(side))return orders.get(side);const q=foldedPrimaryLayout57(side);if(!q)return null;
 const seen=new Set(),order=[],push=v=>{const k=key(v.x,v.z);if(!seen.has(k)){seen.add(k);order.push(v);}};
 [...q.columns].sort((a,b)=>Math.abs(a.x)+Math.abs(a.z)-Math.abs(b.x)-Math.abs(b.z)).slice(0,20).forEach(push);
 for(const a of q.anchors){const list=q.columns.filter(v=>Math.abs(v.x-a.x)<=16&&Math.abs(v.z-a.z)<=20);for(const score of [v=>v.x,v=>-v.x,v=>v.z,v=>-v.z,v=>v.x+v.z,v=>-v.x-v.z]){const v=list.reduce((best,u)=>!best||score(u)>score(best)?u:best,null);if(v)push(v);}}
 const prefix=order.length;for(const v of q.columns)push(v);const p=freeze({order:freeze(order),prefix});orders.set(side,p);return p;
}
export function roofProfile58(w,x,y,z,rotation,side,{experimental=false,prefixOnly=false}={}){
 const p=profile(side);if(experimental!==true||!p||![x,y,z,rotation].every(Number.isSafeInteger)||rotation<0||rotation>3||y<-150||y>-25||Math.abs(x)>1e7||Math.abs(z)>1e7||typeof prefixOnly!=='boolean')return null;
 let columns=0;for(const v of p.order.slice(0,prefixOnly?p.prefix:p.order.length)){const [dx,dz]=rotate(v.x,v.z,rotation),X=x+dx,Z=z+dz,s=w.surface(X,Z);columns++;let reason=null;
 if(s.biome!==BIOMES[1])reason='mixed-biome';else if(s.height<y-1+v.H+8)reason='cover';else if(w.cell(X,y+v.H,Z)===AIR)reason='roof-void';else if(w.cell(X,y-2,Z)===AIR)reason='floor-void';
 if(reason)return freeze({reason,columns});}
 return freeze({reason:prefixOnly?'prefix-clear':'profile-clear',columns});
}
function approach(w,x,y,z,rotation,side){
 const footprint=new Set(profile(side).order.map(v=>{const [dx,dz]=rotate(v.x,v.z,rotation);return key(x+dx,z+dz);}));
 const walk=(X,Z)=>!footprint.has(key(X,Z))&&w.cell(X,y-1,Z)!==AIR&&w.cell(X,y,Z)===AIR&&w.cell(X,y+1,Z)===AIR;
 if(!walk(x,z))return false;const queue=[{x,z}],seen=new Set([key(x,z)]);
 for(let i=0;i<queue.length;i++){const v=queue[i];if(Math.abs(v.x-x)+Math.abs(v.z-z)>=4)return true;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=v.x+dx,Z=v.z+dz,k=key(X,Z);if(Math.abs(X-x)>12||Math.abs(Z-z)>12||seen.has(k)||!walk(X,Z))continue;seen.add(k);queue.push({x:X,z:Z});}}return false;
}
// Independent, exact early rejection of all protected horizontal regions in the
// actual folded footprint. No bypass: final authority remains original S57.
function protectedFootprint(w,x,z,rotation,side){
 for(const v of profile(side).order){const [dx,dz]=rotate(v.x,v.z,rotation),X=x+dx,Z=z+dz;
 for(let j=Math.floor((Z-4)/256);j<=Math.floor((Z+4)/256);j++)for(let i=Math.floor((X-5)/256);i<=Math.floor((X+5)/256);i++){const e=w.entrance(i,j);if(e&&X>=e.start-2&&X<=e.end+5&&Z>=e.z-4&&Z<=e.z+4)return 'ramp';}
 for(let j=Math.floor((Z-2)/128);j<=Math.floor((Z+2)/128);j++)for(let i=Math.floor((X-2)/128);i<=Math.floor((X+2)/128);i++)for(const u of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(Math.abs(u.x-X)<=2&&Math.abs(u.z-Z)<=2)return 'deep-route';
 if(w.wonderSite(Math.floor(X/192),Math.floor(Z/192)))return 'wonder';}return null;
}
export function surveyDeepRoof58({experimental=false,maxSites=48,maxProfiles=4800,maxFull=16}={}){
 if(experimental!==true||![maxSites,maxProfiles,maxFull].every(Number.isSafeInteger)||maxSites<1||maxSites>48||maxProfiles<1||maxProfiles>4800||maxFull<1||maxFull>16)return null;
 const stats={centers:0,anomalies:0,biomeSites:0,floorCandidates:0,profiles:0,prefixColumns:0,prefixClear:0,approachClear:0,protectedClear:0,profileColumns:0,profileClear:0,full:0,reasons:{},fullReasons:{}},records=[];
 const note=(map,k)=>map[k]=(map[k]??0)+1;
 outer:for(const seed of [3911,3912,3913]){const w=createComposedWorld(createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),{expandedMorphology:true}),s=w.metadata.seed;
 for(let radius=0;radius<=28;radius++)for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;stats.centers++;const h=hash(s,i,j);if(h%13!==0)continue;stats.anomalies++;
 const cx=i*128+64,cz=j*128+64;if(w.surface(cx,cz).biome!==BIOMES[1])continue;if(stats.biomeSites>=maxSites)break outer;stats.biomeSites++;
 const coords=[];for(let u=-22;u<=22;u+=2)for(let v=-22;v<=22;v+=2){if(Math.max(Math.abs(u),Math.abs(v))<8)continue;coords.push([u,v]);}coords.sort((a,b)=>Math.hypot(...b)-Math.hypot(...a));
 for(const [u,v] of coords){const x=cx+u,z=cz+v;if(w.surface(x,z).biome!==BIOMES[1])continue;
 for(let y=-150;y<=-80;y++){if(deepAnomaly(s,x,y-1,z)||!deepAnomaly(s,x,y,z)||!deepAnomaly(s,x,y+1,z)||w.cell(x,y-1,z)===AIR||w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR)continue;stats.floorCandidates++;
 const dirs=[[0,1],[-1,0],[0,-1],[1,0]],rot=[0,1,2,3].sort((a,b)=>u*dirs[b][0]+v*dirs[b][1]-u*dirs[a][0]-v*dirs[a][1]);
 for(const rotation of rot)for(const side of [1,-1]){if(stats.profiles>=maxProfiles||stats.full>=maxFull)break outer;stats.profiles++;
 const a=roofProfile58(w,x,y,z,rotation,side,{experimental:true,prefixOnly:true});stats.prefixColumns+=a.columns;if(a.reason!=='prefix-clear'){note(stats.reasons,a.reason);continue;}stats.prefixClear++;
 if(!approach(w,x,y,z,rotation,side)){note(stats.reasons,'approach');continue;}stats.approachClear++;
 const conflict=protectedFootprint(w,x,z,rotation,side);if(conflict){note(stats.reasons,conflict);continue;}stats.protectedClear++;
 const b=roofProfile58(w,x,y,z,rotation,side,{experimental:true});stats.profileColumns+=b.columns;if(b.reason!=='profile-clear'){note(stats.reasons,b.reason);continue;}stats.profileClear++;stats.full++;
 const d=diagnoseFoldedPrimary57(w,x,y,z,{experimental:true,rotation,side});note(stats.fullReasons,d.reason);if(!d.plan)continue;
 const open=foldedPrimaryOverlay57(w,d.plan,{experimental:true,open:[0,1,2]});if(!open){note(stats.fullReasons,'overlay-invalid');continue;}
 records.push(freeze({seed,x,y,z,rotation,side,w,plan:d.plan}));break outer;
 }}}}}
 return freeze({stats:freeze(stats),records:freeze(records)});
}
