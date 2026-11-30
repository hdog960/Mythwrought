import {hasOverlay16} from './experimental-boundary-sixteen.mjs';
import {guardedTree11,CULTURE_MODELS11} from './settlement-eleven.mjs';
const k12=(x,y,z)=>[x,y,z].join(',');
const hash12=(s,i,j)=>{let n=Math.imul(s^Math.imul(i,0x61c88647)^Math.imul(j,0x3c6ef35f),0x85ebca6b);return(n^(n>>>16))>>>0;};
const cache12=new Map(),plans12=new WeakMap();
function tree12(b){if(!cache12.has(b)){const a=guardedTree11(b),r=a.route[0].x;cache12.set(b,Object.freeze({...a,cells:Object.freeze(a.cells.filter(v=>!(v.x===r+1&&v.z===0&&(v.y===1||v.y===2))))}));}return cache12.get(b);}
export function planAdaptiveTree12(world,i,j,{experimental=false}={}){
 if(experimental!==true||world?.metadata?.compositionRevision!==11||hasOverlay16(world.metadata)||![i,j].every(Number.isSafeInteger)||Math.abs(i)>100000||Math.abs(j)>100000)return null;
 const h=hash12(world.metadata.seed,i,j);if(h%7!==0)return null;const b=(h>>>9)%6,r=[7,8,9,7,8,9][b];
 for(const [ox,oz] of [[0,0],[-32,0],[32,0],[0,-32],[0,32],[-32,-32],[32,32],[-32,32],[32,-32]]){
 const x=i*192+64+ox,z=j*192+64+oz,L=x-r-Math.max(7,5+b),R=x+r+28,F=z-r-Math.max(7,5+b),B=z+r+Math.max(7,5+b);if(world.surface(x,z).biome!=='elderwood')continue;
 let low=Infinity,high=-Infinity,ok=true;
 for(let zz=F;zz<=B&&ok;zz+=4)for(let xx=L;xx<=R;xx+=4){const p=world.surface(xx,zz);if(p.biome!=='elderwood'){ok=false;break;}low=Math.min(low,p.height);high=Math.max(high,p.height);}
 if(!ok||high-low>12)continue;
 for(let zz=F;zz<=B&&ok;zz++)for(let xx=L;xx<=R;xx++){const p=world.surface(xx,zz);if(p.biome!=='elderwood'){ok=false;break;}low=Math.min(low,p.height);high=Math.max(high,p.height);}
 const y=high+1;if(!ok||high-low>12||y+[76,85,94,107,120,133][b]>254)continue;
 for(let jj=Math.floor(F/256);jj<=Math.floor(B/256)&&ok;jj++)for(let ii=Math.floor(L/256);ii<=Math.floor(R/256);ii++){const e=world.entrance(ii,jj);if(e&&e.start<=R&&e.end+3>=L&&e.z+2>=F&&e.z-2<=B){ok=false;break;}}
 for(let jj=Math.floor(F/192);jj<=Math.floor(B/192)&&ok;jj++)for(let ii=Math.floor(L/192);ii<=Math.floor(R/192);ii++)if(world.aerialSite(ii,jj)||world.wonderSite(ii,jj)){ok=false;break;}
 if(!ok)continue;
 const tree=tree12(b),approach=[];
 for(const v of tree.cells.filter(v=>v.y===0)){const p=world.surface(x+v.x,z+v.z);if(world.cell(x+v.x,p.height,z+v.z)==='aw:air'){ok=false;break;}}
 if(!ok)continue;
 let prev=y;for(let d=1;d<=26;d++){const xx=x+r+d,p=world.surface(xx,z),fy=d<=5+b?y:Math.max(p.height,prev-1);
 if(Math.abs(fy-prev)>1||world.cell(xx,p.height,z)==='aw:air'||world.cell(xx,fy+1,z)!=='aw:air'||world.cell(xx,fy+2,z)!=='aw:air'){ok=false;break;}approach.push(Object.freeze({x:xx,y:fy,z,natural:p.height}));prev=fy;}
 if(!ok||approach.at(-1).y!==approach.at(-1).natural)continue;
 const end=approach.at(-1),next=world.surface(end.x+1,z);if(Math.abs(next.height-end.y)>1||world.cell(end.x+1,next.height,z)==='aw:air'||world.cell(end.x+1,next.height+1,z)!=='aw:air'||world.cell(end.x+1,next.height+2,z)!=='aw:air')continue;
 const plan=Object.freeze({id:'aw:tree-site12:'+world.metadata.seed+':'+i+':'+j,variant:b,x,y,z,low,high,tree,approach:Object.freeze(approach),bounds:Object.freeze({L,R,F,B})});plans12.set(plan,world);return plan;
 }return null;
}
export function treeOverlay12(world,plan,{experimental=false}={}){
 if(experimental!==true||!plan||plans12.get(plan)!==world)throw Error('exact candidate plan required');
 const cells=new Map(),put=(x,y,z,v)=>cells.set(k12(x,y,z),v);
 for(const v of plan.tree.cells){const x=plan.x+v.x,y=plan.y+v.y,z=plan.z+v.z;put(x,y,z,v.material);if(v.y===0){const h=world.surface(x,z).height;for(let q=h+1;q<y;q++)put(x,q,z,'aw:worldwood-heart');}}
 for(const v of plan.approach)for(let y=v.natural+1;y<=v.y;y++)put(v.x,y,v.z,'aw:canopy-deck');
 const cell=(x,y,z)=>cells.get(k12(x,y,z))??world.cell(x,y,z);
 for(const v of [...plan.tree.route.map(v=>({x:plan.x+v.x,y:plan.y+v.y,z:plan.z+v.z})),...plan.approach])if(cell(v.x,v.y,v.z)==='aw:air'||cell(v.x,v.y+1,v.z)!=='aw:air'||cell(v.x,v.y+2,v.z)!=='aw:air')return null;
 return Object.freeze({metadata:Object.freeze({...world.metadata,treeExperiment:1}),cell,cellCount:cells.size,site:plan.id});
}
const accessories12=[[.6,.3,.2],[.32,.65,.18],[.45,.2,.4],[.22,.7,.28],[.55,.32,.3],[.2,.9,.2],[.7,.36,.35],[.36,.45,.48],[.18,.8,.18],[.42,.5,.22],[.28,.52,.32],[.65,.26,.4],[.24,.6,.2],[.8,.65,.24],[.17,1.2,.18],[.62,.28,.18],[.55,.75,.4],[.7,.4,.3]];
export const CULTURE_MODELS12=Object.freeze(CULTURE_MODELS11.map((c,i)=>Object.freeze({...c,palette:Object.freeze([...c.palette,['#d4ba73','#9ac4a3','#a6a0d8','#dd9b6e','#86bc81','#e0d0a9'][i%6]]),body:Object.freeze([...c.body,Object.freeze({x:.48,y:1,z:.18,w:accessories12[i][0],h:accessories12[i][1],d:accessories12[i][2]})])})));
