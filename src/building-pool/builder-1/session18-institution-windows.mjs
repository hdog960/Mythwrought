// S18 isolated physical candidate: inset clear-window liner. No live registration, save ABI or load approval.
import {windowShape,windowSaveState,restoreWindowSaveState,windowPreviewMesh} from '../../block-packs/pack-4/windows.mjs';
import {furnishingShape} from '../../block-packs/pack-4/furnishings.mjs';
const rot={north:0,east:1,south:2,west:3},dir={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]},K=p=>p.join(','),eps=1e-8;
const over=(a,b)=>[0,1,2].every(i=>a[i]<b[i+3]-eps&&a[i+3]>b[i]+eps);
const contact=(a,b,axis)=> (Math.abs(a[axis+3]-b[axis])<eps||Math.abs(b[axis+3]-a[axis])<eps)&&[0,1,2].filter(i=>i!==axis).every(i=>Math.min(a[i+3],b[i+3])-Math.max(a[i],b[i])>eps);
const translate=(b,p)=>b.map((v,i)=>v+p[i%3]);
function turn(b,r){let [x,y,z,X,Y,Z]=b;for(let i=0;i<r;i++)[x,z,X,Z]=[1-Z,x,1-z,X];return [x,y,z,X,Y,Z].map(x=>Math.round(x*1e6)/1e6);}
const raw=[[0,0,.477,.045,1,.523],[.955,0,.477,1,1,.523],[.045,0,.477,.955,.045,.523],[.045,.955,.477,.955,1,.523]];
function boxes(c){if(c.asset.startsWith('live:'))return [translate([0,0,0,1,1,1],c.at)];if(c.asset==='pack4:030')return windowShape(159,rot[c.facing]).collision.map(b=>translate(b,c.at));const id={'pack4:058':171,'pack4:059':172,'pack4:057':170}[c.asset];if(id)return furnishingShape(id,rot[c.facing]).collision.map(b=>translate(b,c.at));throw Error('unknown source asset '+c.asset);}
export function qualifyInstitutionWindows(b){
 const map=new Map(b.cells.map(c=>[K(c.at),c])),nav=new Set(b.navigation.map(n=>K(n.at))),opening=new Map(b.openings.filter(o=>o.kind==='window').map(o=>[K(o.at),o])),issues=[],records=[],counts={collision:0,selection:0,meshVertices:0,linerBoxes:0,linerPane:0,linerInternal:0,linerAdjacent:0,backing:0,state:0,approach:0};
 for(const c of b.cells.filter(c=>c.role==='window')){const [x,y,z]=c.at,r=rot[c.facing],o=opening.get(K(c.at));if(c.asset!=='pack4:030'||r===undefined||o?.facing!==c.facing)throw Error('unsupported aperture');const shape=windowShape(159,r),pane=shape.collision.map(v=>translate(v,c.at)),liner=raw.map(v=>translate(turn(v,r),c.at)),selection=shape.selection.map(v=>translate(v,c.at));counts.collision+=pane.length;counts.selection+=selection.length;counts.linerBoxes+=liner.length;
 const mesh=windowPreviewMesh(159,r);counts.meshVertices+=(mesh.opaque.length+mesh.translucent.length)/mesh.stride;if(![...mesh.opaque,...mesh.translucent].every(Number.isFinite))issues.push({at:c.at,reason:'mesh finite'});
 const state=windowSaveState(159,r);counts.state++;if(JSON.stringify(restoreWindowSaveState(state))!==JSON.stringify(state))issues.push({at:c.at,reason:'state'});
 for(const a of liner)for(const q of pane){counts.linerPane++;if(over(a,q))issues.push({at:c.at,reason:'pane overlap'});}
 for(let i=0;i<liner.length;i++)for(let j=i+1;j<liner.length;j++){counts.linerInternal++;if(over(liner[i],liner[j]))issues.push({at:c.at,reason:'liner overlap'});}
 const lower=map.get(K([x,y-1,z])),upper=map.get(K([x,y+1,z]));for(const [neighbor,a] of [[lower,liner[2]],[upper,liner[3]]]){counts.backing++;if(!neighbor||!neighbor.asset.startsWith('live:')||!boxes(neighbor).some(q=>contact(a,q,1)))issues.push({at:c.at,reason:'no grounded sill/lintel contact'});}
 for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){if(!dx&&!dy&&!dz)continue;const q=map.get(K([x+dx,y+dy,z+dz]));if(!q)continue;for(const a of [...liner,...pane])for(const v of boxes(q)){counts.linerAdjacent++;if(over(a,v))issues.push({at:c.at,other:q.at,reason:'adjacent collision'});}}
 const [dx,dz]=dir[c.facing];counts.approach++;if(!nav.has(K([x-dx,2,z-dz]))||[0,1,2,3,4,5,6,7].some(j=>map.has(K([x+dx,j,z+dz]))))issues.push({at:c.at,reason:'source approach'});records.push({at:c.at,facing:c.facing,state,liner});
 }
 return {id:b.id,cells:b.cells.length,windows:records.length,counts,records,issues,scope:'Actual Pack4 collision/selection/preview/state and isolated four-box liner with positive sill/lintel contact; no live mesh for liner, structural/weather or native claim.'};
}
