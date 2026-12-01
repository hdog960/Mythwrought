import {BIOMES,createAetherwildsProvider} from './provider.mjs';
import {createComposedWorld} from './composed-world.mjs';
import {caveVoid} from './native-geometry.mjs';
import {regionalCave} from './regional-geometry.mjs';
import {mountedCave9} from './content-nine.mjs';
import {diagnoseCompact33} from './compact-spine-thirtythree.mjs';
import {reserveCompactApproach33} from './compact-approach-thirtythree.mjs';
import {roomCatalog19} from './functionality-nineteen.mjs';
import {deviceTrial23} from './puzzle-devices-twentythree.mjs';
const AIR='aw:air',mix=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export function naturalCaveCenter51(seed,i,j){if(![seed,i,j].every(Number.isSafeInteger))return null;return Object.freeze({x:i*64+32,z:j*64+32,y:-57+mix(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^0x52)%25});}
// Derived from mounted cave sources; validate the actual composed material before using any anchor.
const profiles=new Map();
function profile(b){if(profiles.has(b))return profiles.get(b);const rows=roomCatalog19(b);rows[1]=deviceTrial23(b);let B=0,R=0,rooms=[];for(let index=0;index<4;index++){const t=rows[index],rx=Math.max(...t.cells.map(c=>Math.abs(c.x)))+1,rz=Math.max(...t.cells.map(c=>Math.abs(c.z)))+1,H=Math.max(...t.cells.map(c=>c.y))+1,offset=index===0?rz+1:B+5+rz;rooms.push({rx,rz,H,offset});B=offset+rz;R=Math.max(R,rx);}const q={B,R,rows:Array.from({length:B},(_,i)=>rooms.find(r=>Math.abs(i+1-r.offset)<=r.rz)??{rx:2,H:4})};profiles.set(b,q);return q;}
export function screenProfile52(w,biome,x,y,z,rotation){const b=BIOMES.indexOf(biome);if(b<0||![x,y,z,rotation].every(Number.isSafeInteger)||rotation<0||rotation>3||y< -150||y> -25)return {reason:'boundary',columns:0};const q=profile(b),[fx,fz]=[[0,1],[-1,0],[0,-1],[1,0]][rotation],world=(u,v)=>[x+fz*u+fx*v,z-fx*u+fz*v],pts=[world(-q.R,1),world(q.R,1),world(-q.R,q.B),world(q.R,q.B)],L=Math.min(...pts.map(v=>v[0])),R=Math.max(...pts.map(v=>v[0])),F=Math.min(...pts.map(v=>v[1])),B=Math.max(...pts.map(v=>v[1]));let columns=0;const fail=reason=>({reason,columns});
 const ar=w.arrival();if(Math.floor(ar.x)+8>=L&&Math.floor(ar.x)-8<=R&&Math.floor(ar.z)+8>=F&&Math.floor(ar.z)-8<=B)return fail('arrival');
 for(let j=Math.floor((F-2)/256);j<=Math.floor((B+2)/256);j++)for(let i=Math.floor((L-2)/256);i<=Math.floor((R+2)/256);i++){const e=w.entrance(i,j);if(e&&e.start-2<=R&&e.end+5>=L&&e.z-4<=B&&e.z+4>=F-1)return fail('ramp');}
 for(let j=Math.floor((F-2)/128);j<=Math.floor((B+2)/128);j++)for(let i=Math.floor((L-2)/128);i<=Math.floor((R+2)/128);i++)for(const v of [...(w.deepRoute(i,j)??[]),...w.endpointPads(i,j)])if(v.x>=L-2&&v.x<=R+2&&v.z>=F-2&&v.z<=B+2)return fail('deep-route');
 for(let j=Math.floor(F/192);j<=Math.floor(B/192);j++)for(let i=Math.floor(L/192);i<=Math.floor(R/192);i++)if(w.wonderSite(i,j))return fail('wonder');
 // Exact original per-row envelope, edge and center columns first to reject early.
 for(let v=1;v<=q.B;v++){const a=q.rows[v-1],us=[-a.rx,a.rx,0];for(let u=-a.rx+1;u<a.rx;u++)if(u!==0)us.push(u);for(const u of us){const [X,Z]=world(u,v),s=w.surface(X,Z);columns++;if(s.biome!==biome)return fail('mixed-biome');if(s.height<y-1+a.H+8)return fail('cover');if(w.cell(X,y+a.H,Z)===AIR)return fail('roof-void');if(w.cell(X,y-2,Z)===AIR)return fail('floor-void');}}
 return fail('clear');}
export function surveyProfileSites52(biome,{experimental=false,maxCenters=512,maxFull=64,maxRecords=4}={}){
 if(experimental!==true||![BIOMES[1],BIOMES[2]].includes(biome)||!Number.isSafeInteger(maxCenters)||maxCenters<1||maxCenters>512||!Number.isSafeInteger(maxFull)||maxFull<1||maxFull>64||!Number.isSafeInteger(maxRecords)||maxRecords<1||maxRecords>4)return null;
 const records=[],reasons={},stats={centers:0,biomeMatches:0,columns:0,shapeFloors:0,actualFloors:0,sparseRejects:0,screened:0,screenColumns:0,profileRejects:{},full:0,approachRejects:0},seeds=biome===BIOMES[1]?[3710,3711]:[3720,3721],offsets=[[0,0],[8,0],[-8,0],[0,8],[0,-8],[16,0],[-16,0],[0,16],[0,-16],[8,8],[-8,-8],[8,-8],[-8,8],[24,-8],[-24,8]];
 outer:for(const seed of seeds){const base=createAetherwildsProvider({worldSeed:seed,isolatedCandidate:true}),w=createComposedWorld(base,{expandedMorphology:true}),s=w.metadata.seed;for(let radius=0;radius<=16;radius++)for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){if(Math.max(Math.abs(i),Math.abs(j))!==radius)continue;if(stats.centers>=maxCenters||stats.full>=maxFull)break outer;stats.centers++;const c=naturalCaveCenter51(s,i,j);if(w.surface(c.x,c.z).biome!==biome)continue;stats.biomeMatches++;
 for(const [u,v] of offsets){const x=c.x+u,z=c.z+v,p=w.surface(x,z);if(p.biome!==biome)continue;stats.columns++;const shape=y=>caveVoid(s,x,y,z,p.height)||regionalCave(s,x,y,z,biome,p.height)||mountedCave9(s,x,y,z,p.height,base.surface);
 for(let y=c.y-18;y<=c.y+3;y++){if(shape(y-1)||!shape(y)||!shape(y+1))continue;stats.shapeFloors++;if(w.cell(x,y-1,z)===AIR||w.cell(x,y,z)!==AIR||w.cell(x,y+1,z)!==AIR)continue;stats.actualFloors++;
 for(let rotation=0;rotation<4;rotation++){const [fx,fz]=[[0,1],[-1,0],[0,-1],[1,0]][rotation];let good=true;for(const t of [7,22,39,56,73,90]){const X=x+fx*t,Z=z+fz*t;if(w.surface(X,Z).biome!==biome||w.cell(X,y-2,Z)===AIR||w.cell(X,y+10,Z)===AIR){good=false;break;}}if(!good){stats.sparseRejects++;continue;}const screen=screenProfile52(w,biome,x,y,z,rotation);stats.screened++;stats.screenColumns+=screen.columns;if(screen.reason!=='clear'){stats.profileRejects[screen.reason]=(stats.profileRejects[screen.reason]??0)+1;continue;}if(stats.full>=maxFull)break outer;stats.full++;const d=diagnoseCompact33(w,x,y,z,{experimental:true,kind:'four',rotation});reasons[d.reason]=(reasons[d.reason]??0)+1;if(!d.plan)continue;const a=reserveCompactApproach33(w,d.plan,{experimental:true});if(!a){stats.approachRejects++;continue;}if(records.some(v=>v.seed===seed&&Math.abs(v.x-x)+Math.abs(v.z-z)<64))continue;records.push(Object.freeze({w,p:d.plan,approach:a,seed,x,y,z,rotation,center:c}));if(records.length>=maxRecords)break outer;}
 }}}}
 return Object.freeze({biome,stats:Object.freeze(stats),reasons:Object.freeze(reasons),records:Object.freeze(records)});
}
