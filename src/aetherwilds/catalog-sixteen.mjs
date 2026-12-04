import {reinforce8,architecture9} from './architecture-nine.mjs';
import {architecture10} from './architecture-ten.mjs';
import {architecture11,skullRuin11,raiderCamp11} from './architecture-eleven.mjs';
import {architecture12} from './architecture-twelve.mjs';
import {architecture13} from './architecture-thirteen.mjs';
import {architecture14} from './architecture-fourteen.mjs';
import {architecture15} from './architecture-fifteen.mjs';
import {architecture16} from './architecture-sixteen.mjs';
export function catalog16(){const a=[];for(let b=0;b<6;b++){a.push(reinforce8(b));for(const f of [architecture9,architecture10,architecture11,architecture12])for(const below of [false,true])a.push(f(b,below));for(const [f,n] of [[architecture13,4],[architecture14,4],[architecture15,6],[architecture16,5]])for(let k=0;k<n;k++)a.push(f(b,k));}for(let v=0;v<3;v++)a.push(skullRuin11(v),raiderCamp11(v));return a;}
export function normalizedShape16(a){let best=null;for(let flip of [-1,1])for(let rot=0;rot<4;rot++){let lx=Infinity,lz=Infinity,ly=Infinity;const pts=a.cells.map(c=>{let x=c.x*flip,z=c.z;for(let n=0;n<rot;n++)[x,z]=[-z,x];lx=Math.min(lx,x);lz=Math.min(lz,z);ly=Math.min(ly,c.y);return [x,c.y,z];});const key=pts.map(([x,y,z])=>((x-lx)*65536+(y-ly)*256+(z-lz))).sort((a,b)=>a-b).join(',');if(best===null||key<best)best=key;}return best;}
export function auditCatalog16(rows){const groups=new Map();for(const a of rows){const key=normalizedShape16(a);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(a.id);}return Object.freeze({total:rows.length,unique:groups.size,duplicates:Object.freeze([...groups.values()].filter(g=>g.length>1).map(Object.freeze))});}
