import {worldTree10,auditWorldTree10} from './world-trees-ten.mjs';
import {PEACEFUL_ROLES,RAIDER_ROLES} from './civilization-ten.mjs';
const sk=(x,y,z)=>[x,y,z].join(',');
export function guardedTree11(b){
 const old=worldTree10(b),r=old.route[0].x,H=old.deckY,cells=new Map(old.cells.map(v=>[sk(v.x,v.y,v.z),v])),guards=[];
 const put=(x,y,z,material='aw:canopy-deck')=>cells.set(sk(x,y,z),Object.freeze({x,y,z,material}));
 for(const v of old.route){if(v.y===H)continue;
 const directions=[];if(Math.abs(v.x)===r)directions.push([Math.sign(v.x),0]);if(Math.abs(v.z)===r)directions.push([0,Math.sign(v.z)]);
 for(const [dx,dz] of directions){const x=v.x+dx,z=v.z+dz;put(x,v.y,z);put(x,v.y+1,z,'aw:worldwood-heart');guards.push(Object.freeze({x,y:v.y+1,z}));}
 }
 // Broader communal platform with two additional enclosed dwellings.
 for(let x=r+1;x<=r+27;x++)for(let z=-12;z<=12;z++)put(x,H,z);
 for(const z0 of [-8,8])for(let x=r+20;x<=r+26;x++)for(let z=z0-3;z<=z0+3;z++){
 if(x===r+20||x===r+26||Math.abs(z-z0)===3)for(let y=H+1;y<=H+4;y++)if(!(x===r+20&&z===z0&&y<=H+3))put(x,y,z,'aw:worldwood-heart');
 put(x,H+5,z,'aw:worldwood-leaf');
 }
 for(let x=r+1;x<=r+27;x++)for(const z of [-12,12])put(x,H+1,z,'aw:worldwood-heart');
 for(let z=-12;z<=12;z++)put(r+27,H+1,z,'aw:worldwood-heart');
 for(let z=-11;z<=11;z++)if(z!==0)put(r+1,H+1,z,'aw:worldwood-heart');
 const homes=Object.freeze([...old.homes,...[-8,8].map(z=>Object.freeze({x:r+22,y:H+1,z}))]);
 return Object.freeze({...old,cells:Object.freeze([...cells.values()]),guards:Object.freeze(guards),homes});
}
const siteHash=(s,i,j)=>{let n=Math.imul(s^Math.imul(i,0x61c88647)^Math.imul(j,0x3c6ef35f),0x85ebca6b);return(n^(n>>>16))>>>0;};
export function planTreeSite11(world,i,j,{experimental=false}={}){
 if(experimental!==true||!Number.isSafeInteger(i)||!Number.isSafeInteger(j)||Math.abs(i)>100000||Math.abs(j)>100000||world?.metadata?.compositionRevision!==11)return null;
 const hash=siteHash(world.metadata.seed,i,j);if(hash%7!==0)return null;
 const x=i*192+64,z=j*192+64,b=(hash>>>9)%6,r=[7,8,9,7,8,9][b];
 let low=Infinity,high=-Infinity;
 for(let dz=-r-7;dz<=r+7;dz++)for(let dx=-r-7;dx<=r+28;dx++){const p=world.surface(x+dx,z+dz);if(p.biome!=='elderwood')return null;low=Math.min(low,p.height);high=Math.max(high,p.height);}
 if(high-low>12||high+1+[76,85,94,107,120,133][b]>254)return null;
 // Exclude every intersecting shallow access corridor and aerial lattice site in bounding envelope.
 for(let j0=Math.floor((z-r-7)/256);j0<=Math.floor((z+r+7)/256);j0++)for(let i0=Math.floor((x-r-7)/256);i0<=Math.floor((x+r+28)/256);i0++){const e=world.entrance(i0,j0);if(e&&e.start<=x+r+28&&e.end+3>=x-r-7&&e.z+2>=z-r-7&&e.z-2<=z+r+7)return null;}
 for(let j0=Math.floor((z-r-7)/192);j0<=Math.floor((z+r+7)/192);j0++)for(let i0=Math.floor((x-r-7)/192);i0<=Math.floor((x+r+28)/192);i0++)if(world.aerialSite(i0,j0)||world.wonderSite(i0,j0))return null;
 const tree=guardedTree11(b),baseY=high+1,feet=tree.route[0];
 // Terrain-adapted foundation fills only the gap above existing supported surface.
 const foot=tree.cells.filter(v=>v.y===0);
 for(const v of foot){const p=world.surface(x+v.x,z+v.z);if(world.cell(x+v.x,p.height,z+v.z)==='aw:air')return null;}
 const ground=world.surface(x+feet.x+1,z+feet.z);if(baseY-ground.height>1)return null;
 return Object.freeze({id:'aw:tree-site:'+world.metadata.seed+':'+i+':'+j,variant:b,x,y:baseY,z,low,high,foundationColumns:foot.length,tree});
}
// Original citizen and raider body foundations; never create actors.
const part11=(x,y,z,w,h,d)=>Object.freeze({x,y,z,w,h,d});
export const CULTURE_MODELS11=Object.freeze([...PEACEFUL_ROLES,...RAIDER_ROLES].map((role,i)=>{
 const peace=role.kind==='peaceful',a=i%6;
 return Object.freeze({id:role.id,kind:role.kind,palette:Object.freeze(peace?['#799768','#cbb78e']:['#b58b57','#77533c']),body:Object.freeze([
 part11(0,.9,0,peace?.5:.68,.75,.38),part11(0,1.52,0,.42,.45,.4),part11(-.36,.92,0,.18,.65,.22),part11(.36,.92,0,.18,.65,.22),part11(-.15,.29,0,.22,.58,.25),part11(.15,.29,0,.22,.58,.25),
 part11((a%2?.32:-.32),1.78+a*.035,0,.17,.25+a*.03,.22),part11(0,.75,-.26,.3+a*.025,.35,.16)
 ])});
}));
