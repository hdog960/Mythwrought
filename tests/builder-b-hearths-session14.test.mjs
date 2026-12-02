import test from 'node:test';
import assert from 'node:assert/strict';
import {getHearthsSession14Houses} from '../src/building-pool/builder-b-hearths/session14-houses.mjs';
import {validateBlueprint,structuralFingerprint} from '../src/building-pool/roadmap-1a/legacy-schema.mjs';
const check=(b,ok)=>{
const v=new Map(b.placements.map(p=>[p.at.join(','),p])),walk=new Set(b.walkable.map(p=>p.join(','))),rooms=new Map(b.rooms.map(r=>[r.id,r])),{width:w,height:h,depth:d}=b.footprint;
const dirs=[[1,0],[-1,0],[0,1],[0,-1]],yaw={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]},inside=(r,x,z)=>r&&x>=r.min[0]&&x<r.max[0]&&z>=r.min[2]&&z<r.max[2],cuts=b.architecturalIdentity.exteriorNotches,absent=(x,z)=>cuts.some(([a,t,c,q])=>x>=a&&x<=c&&z>=t&&z<=q);
ok(validateBlueprint(b)===true,'schema');ok(v.size===b.placements.length&&!b.worldPlacement&&!b.liveIntegration,'scope/unique coordinates');
ok((b.index-1+['temperate','desert','snow','enchanted-forest','mountain'].indexOf(b.biome)+['small','medium','large'].indexOf(b.size))%4===1,'exclusive ownership');
const entry=b.portals.find(p=>p.from==='outside').at;
for(const p of b.portals){const [x,y,z]=p.at;ok(y===1&&walk.has(p.at.join(','))&&!v.has(p.at.join(','))&&!v.has([x,2,z].join(',')),'blocked portal '+p.at);ok(dirs.some(([dx,dz])=>{const a=[x-dx,z-dz],c=[x+dx,z+dz];return(p.from==='outside'?a[0]===entry[0]&&a[1]===0:inside(rooms.get(p.from),...a))&&walk.has([a[0],1,a[1]].join(','))&&inside(rooms.get(p.to),...c)&&walk.has([c[0],1,c[1]].join(','))}), 'portal adjacency '+JSON.stringify(p));}
const visited=new Set(),queue=[entry.join(',')];while(queue.length){const k=queue.pop();if(visited.has(k)||!walk.has(k))continue;visited.add(k);const [x,y,z]=k.split(',').map(Number);for(const [dx,dz] of dirs)queue.push([x+dx,y,z+dz].join(','));}ok(visited.size===walk.size,'all walkable connected '+visited.size+'/'+walk.size);
for(const room of b.rooms)ok(b.walkable.some(([x,y,z])=>inside(room,x,z)),'room reachable '+room.id);
for(const p of b.placements){const [x,y,z]=p.at;if(p.role==='roof')ok(v.has([x,y-1,z].join(',')),'roof backing');if(p.role==='window'){const [dx,dz]=yaw[p.orientation],ox=x+dx,oz=z+dz;ok(p.asset==='pack4:030'&&walk.has([x-dx,1,z-dz].join(','))&&(absent(ox,oz)||ox===0||oz===0||ox===w-1||oz===d-1)&&!v.has([ox,2,oz].join(','))&&!v.has([ox,3,oz].join(',')),'window aperture '+p.at);}}
for(let x=0;x<w;x++)for(let z=0;z<d;z++){if(absent(x,z)){for(let y=0;y<h;y++)ok(!v.has([x,y,z].join(',')),'notch occupied');}else ok(v.get([x,0,z].join(','))?.role==='foundation','foundation');}
if(b.architecturalIdentity.outdoorCourtyard){const [a,t,c,q]=b.architecturalIdentity.outdoorCourtyard;for(let x=a;x<=c;x++)for(let z=t;z<=q;z++){ok(walk.has([x,1,z].join(',')),'court walk');for(let y=1;y<h;y++)ok(!v.has([x,y,z].join(',')),'court covered');}}
for(const r of b.footprintReservations)for(const f of r.extraCells)ok(!v.has(f.join(','))&&!walk.has(f.join(','))&&!v.has([f[0],f[1]+1,f[2]].join(',')),'bed clearance');
};
const points=(bp,t=0)=>{const o=bp.placements.filter(p=>p.role==='foundation').map(p=>{let [x,,z]=p.at;if(t&1)x=-x;if(t&2)[x,z]=[z,x];if(t&4)z=-z;return [x,z];});const mx=Math.min(...o.map(p=>p[0])),mz=Math.min(...o.map(p=>p[1]));return new Set(o.map(([x,z])=>(x-mx)+','+(z-mz)));};
const iou=(a,c)=>{let n=0;for(const p of a)if(c.has(p))n++;return n/(a.size+c.size-n||1);};
const silhouette=bp=>{const w=bp.footprint.width,d=bp.footprint.depth,notches=bp.architecturalIdentity.exteriorNotches??[],s=new Set();for(let x=0;x<16;x++)for(let z=0;z<16;z++){const a=Math.min(w-1,Math.floor((x+.5)*w/16)),q=Math.min(d-1,Math.floor((z+.5)*d/16));if(notches.every(n=>a<n[0]||a>n[2]||q<n[1]||q>n[3]))s.add(x+','+z);}return s;};
const partitions=bp=>new Set(bp.placements.filter(p=>p.role==='partition'&&p.at[1]===1).map(p=>Math.floor(16*p.at[0]/bp.footprint.width)+','+Math.floor(16*p.at[2]/bp.footprint.depth)));
const compare=(a,b,ok)=>{const d4=Math.max(...Array.from({length:8},(_,j)=>iou(points(a,j),points(b)))),s=iou(silhouette(a),silhouette(b)),p=iou(partitions(a),partitions(b));ok(a.id!==b.id&&structuralFingerprint(a)!==structuralFingerprint(b),'identity/fingerprint');ok(d4<.89,'D4 '+d4+' '+a.id+' '+b.id);ok(s<.975,'silhouette '+s);ok(p<.88,'partition '+p);return [d4,s,p];};
import {getHearthsSession02Houses} from '../src/building-pool/builder-b-hearths/session02-houses.mjs';
import {getHearthsSession03Houses} from '../src/building-pool/builder-b-hearths/session03-houses.mjs';
import {getHearthsSession04Houses} from '../src/building-pool/builder-b-hearths/session04-houses.mjs';
import {getHearthsSession05Houses} from '../src/building-pool/builder-b-hearths/session05-houses.mjs';
import {getHearthsSession06Buildings} from '../src/building-pool/builder-b-hearths/session06-buildings.mjs';
import {getHearthsSession07Houses} from '../src/building-pool/builder-b-hearths/session07-houses.mjs';
import {getHearthsSession09Houses} from '../src/building-pool/builder-b-hearths/session09-houses.mjs';
import {getHearthsSession10Houses} from '../src/building-pool/builder-b-hearths/session10-houses.mjs';
import {getHearthsSession11Houses} from '../src/building-pool/builder-b-hearths/session11-houses.mjs';
import {getHearthsSession12Houses} from '../src/building-pool/builder-b-hearths/session12-houses.mjs';
import {getHearthsSession13Houses} from '../src/building-pool/builder-b-hearths/session13-houses.mjs';
const batch=getHearthsSession14Houses();
for(const b of batch)test('Hearths S14 physical-source geometry '+b.id,()=>check(b,assert.ok));
test('Hearths S14 candidate sibling strict original thresholds',()=>compare(batch[0],batch[1],assert.ok));

test('Hearths S14 new candidates against S02–S13 only',()=>{for(const b of batch)for(const old of [...getHearthsSession02Houses(),...getHearthsSession03Houses(),...getHearthsSession04Houses(),...getHearthsSession05Houses(),...getHearthsSession06Buildings(),...getHearthsSession07Houses(),...getHearthsSession09Houses(),...getHearthsSession10Houses(),...getHearthsSession11Houses(),...getHearthsSession12Houses(),...getHearthsSession13Houses()])compare(b,old,assert.ok);});
