import {BIOMES} from './provider.mjs';
import {terrain11} from './dungeon-morphology-eleven.mjs';
export const FORMS14=Object.freeze([['petal drumlins','wind-cut saddles'],['root terraces','canopy bowls'],['cap ridges','spore kettles'],['mist ravines','eclipse hummocks'],['facet fans','rainbow steps'],['sun dunes','titan mesas']].map(Object.freeze));
export function terrain14(b,k,x,z){if(!Number.isInteger(b)||b<0||b>5||![0,1].includes(k))return 0;const r=Math.hypot(x,z);if(r>=48)return 0;const f=(1-r/48)**2;const u=x/8,v=z/8;const q=[
 [Math.cos(u)*Math.exp(-v*v/5),Math.sin(u)*Math.sin(v)],
 [Math.floor(Math.max(0,32-r)/8)/4,-Math.exp(-(u*u+v*v)/5)],
 [Math.cos(r/5),-Math.exp(-((r-12)**2)/90)],
 [-Math.exp(-((u-v*.4)**2)),Math.sin(u)*Math.cos(v)],
 [Math.sin(Math.atan2(z,x)*5)*Math.min(1,r/10),Math.floor(Math.max(0,36-r)/6)/6],
 [Math.sin(u+v*.3),Math.min(1,Math.max(0,(35-r)/8))]
 ][b][k];return 14*f*q;}
export const CAVES14=Object.freeze([['petal rotunda','wind fork'],['root arch','sap gallery'],['cap hollow','spore spiral'],['mist hall','shadow cleft'],['facet prism','lumen grotto'],['titan rib hall','sun slot']].map(Object.freeze));
export function cave14(b,k,x,y,z){if(!Number.isInteger(b)||b<0||b>5||![0,1].includes(k)||Math.abs(x)>29||Math.abs(z)>29||Math.abs(y)>16)return false;
 const a=Math.abs(x),c=Math.abs(z),d=Math.abs(y);
 if(k===0)switch(b){case 0:return (x/26)**2+(z/22)**2+(y/10)**2<1;case 1:return a<22&&c<18&&y>-10&&y<12-Math.floor(a/4);case 2:return (x/25)**2+(z/18)**2+(y/15)**2<1&&y<10;case 3:return a<24&&c<12&&d<11;case 4:return a/28+c/20+d/15<1;case 5:return a<26&&c<18&&d<10&&!(a>5&&a%9<2&&c>4&&c<12);}
 switch(b){case 0:return a<24&&d<9&&(c<6||Math.abs(z-x*.5)<6);case 1:return a<24&&d<12&&Math.abs(z-6*Math.sin(x/8))<9;case 2:return a<23&&d<10&&Math.abs(z-8*Math.sin(x/9))<10;case 3:return a<25&&Math.abs(z+x*.5)<6&&d<13;case 4:return (x/24)**2+(z/25)**2+(y/8)**2<1&&!(a>7&&c>7&&a+c>24);case 5:return a<27&&c<8&&d<14;}return false;}
const mix14=v=>{v=Math.imul(v^(v>>>16),0x7feb352d);v=Math.imul(v^(v>>>15),0x846ca68b);return(v^(v>>>16))>>>0;};
export function morphologyExperiment14(world,{experimental=false}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||world.metadata.expandedMorphology!==true||world.metadata.caveExperiment12||world.metadata.deepAnomalyExperiment||world.metadata.treeExperiment||world.metadata.structureExperiment)throw Error('compatible isolated world required');
 const seed=world.metadata.seed,cache=new Map(),surfaceCache=new Map();
 function protectedColumn(x,z){const e=world.entrance(Math.floor(x/256),Math.floor(z/256));if(e&&x>=e.start-1&&x<=e.end+4&&Math.abs(z-e.z)<=3)return true;
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const xx=x+dx,zz=z+dz,i=Math.floor(xx/128),j=Math.floor(zz/128);if((world.deepRoute(i,j)??[]).some(v=>v.x===xx&&v.z===zz)||world.endpointPads(i,j).some(v=>v.x===xx&&v.z===zz))return true;}return false;}
 const arrival=world.arrival();
 function surface(x,z){const key=x+','+z;if(surfaceCache.has(key))return surfaceCache.get(key);const p=world.surface(x,z),i=Math.floor(x/112),j=Math.floor(z/112),u=x-i*112-56,v=z-j*112-56,h=mix14(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)),d=p.biomeWeights.reduce((sum,w,b)=>sum+w*(h%3===0?terrain11(b,u,v):terrain14(b,h%2,u,v)),0);
 // Only raise terrain. Do not bury existing surface flora, sky geometry, spawn, or access columns.
 const dy=Math.max(0,Math.min(5,Math.floor(d)));
 const safe=dy>0&&p.height+dy<110&&Math.max(Math.abs(x-Math.floor(arrival.x)),Math.abs(z-Math.floor(arrival.z)))>4&&!protectedColumn(x,z)&&Array.from({length:dy+2},(_,k)=>world.cell(x,p.height+1+k,z)).every(v=>v==='aw:air');
 const q=safe?Object.freeze({...p,height:p.height+dy}):p;if(surfaceCache.size>=2048)surfaceCache.delete(surfaceCache.keys().next().value);surfaceCache.set(key,q);return q;}
 function site(i,j){const key=i+','+j;if(cache.has(key))return cache.get(key);const x=i*64+32,z=j*64+32,h=mix14(seed^Math.imul(i,0x9e3779b1)^Math.imul(j,0x85ebca77)^0x52),s=Object.freeze({x,z,y:-57+h%25,b:BIOMES.indexOf(world.surface(x,z).biome),k:(h>>>12)%2});if(cache.size>=64)cache.delete(cache.keys().next().value);cache.set(key,s);return s;}
 function cell(x,y,z){const p=world.surface(x,z),q=surface(x,z),old=world.cell(x,y,z);if(q.height>p.height&&y>=p.height&&y<=q.height)return y===q.height?p.top:'aw:subsoil';
 if(old==='aw:air'||y>=-20||y<=-80||y>=p.height-10)return old;const s=site(Math.floor(x/64),Math.floor(z/64));return cave14(s.b,s.k,x-s.x,y-s.y,z-s.z)&&!protectedColumn(x,z)?'aw:air':old;}
 return Object.freeze({...world,metadata:Object.freeze({...world.metadata,morphologyExperiment14:1}),surface,cell,site,protectedColumn});
}
