// Detached no-overwrite alternative. Original surface21 remains authoritative
// and unchanged. This is a review-only span/support candidate, not live placement.
const air='aw:air',key=(x,y,z)=>[x,y,z].join(','),deny=reason=>({reason,plan:null});
export function reviewOrientedRaisedSurface({world:w,building,x,z,solid,rotation=0,experimental=false}={}){
 if(experimental!==true||w?.metadata?.compositionRevision!==11||['deepAnomalyExperiment','caveExperiment12','morphologyExperiment14','morphologyExperiment16','structureExperiment','treeExperiment'].some(k=>Object.hasOwn(w.metadata,k))||!building||!Number.isInteger(rotation)||rotation<0||rotation>3||typeof solid!=='function'||![x,z].every(Number.isSafeInteger)||Math.abs(x)>1e7||Math.abs(z)>1e7)return deny('boundary');
 const original=building,turn=c=>{let {x,z}=c;for(let n=0;n<rotation;n++)[x,z]=[-z,x];return {...c,x,z};};
 building={...original,cells:original.cells.map(turn),entrances:original.entrances.map(turn),stations:(original.stations??[]).map(s=>({...s,fixture:turn(s.fixture),approach:turn(s.approach)}))};
 const floor=building.cells.filter(c=>c.y===0),a=w.arrival(),biome=building.biome,heights=new Map(),m=new Map(),support=new Set(),maxY=Math.max(...building.cells.map(c=>c.y));
 const protectedAt=(xx,zz)=>{if(Math.max(Math.abs(xx-Math.floor(a.x)),Math.abs(zz-Math.floor(a.z)))<=8)return true;const e=w.entrance(Math.floor(xx/256),Math.floor(zz/256));return !!(e&&xx>=e.start-2&&xx<=e.end+5&&Math.abs(zz-e.z)<=4||w.aerialSite(Math.floor(xx/192),Math.floor(zz/192))||w.wonderSite(Math.floor(xx/192),Math.floor(zz/192)));};
 let high=-Infinity,low=Infinity;
 for(const c of floor){const xx=x+c.x,zz=z+c.z,p=w.surface(xx,zz);if(p.biome!==biome||protectedAt(xx,zz)||!solid(w.cell(xx,p.height,zz)))return deny('floor-terrain');heights.set(key(c.x,0,c.z),p.height);high=Math.max(high,p.height);low=Math.min(low,p.height);}
 // Keep original relief and upper height caps. One additional block of
 // clearance leaves existing ground flora untouched; no new excavation.
 const y=high+2;if(high-low>5||y+maxY>110)return deny('relief');
 const put=(xx,yy,zz,material)=>{if(!solid(material)||w.cell(xx,yy,zz)!==air)return false;const k=key(xx,yy,zz);if(m.has(k)&&m.get(k).material!==material)return false;m.set(k,{x:xx,y:yy,z:zz,material});return true;};
 for(const c of building.cells)if(!put(x+c.x,y+c.y,z+c.z,c.material))return deny('building-obstruction');
 let preserved=0;
 for(const c of floor){const xx=x+c.x,zz=z+c.z,h=heights.get(key(c.x,0,c.z));let clear=true;for(let q=h+1;q<y;q++)if(w.cell(xx,q,zz)!==air){clear=false;preserved++;}
  if(clear){for(let q=h+1;q<y;q++)if(!put(xx,q,zz,c.material))return deny('foundation-obstruction');support.add(key(c.x,0,c.z));}}
 // Conservative review criterion: every authored floor cell directly
 // supported or one horizontal face from a grounded supporting column.
 // Does not claim the original continuous-foundation predicate passed.
 const offsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
 for(const c of floor)if(!offsets.some(([u,v])=>support.has(key(c.x+u,0,c.z+v))))return deny('unsupported-span');
 const cell=(xx,yy,zz)=>m.get(key(xx,yy,zz))?.material??w.cell(xx,yy,zz),solids=new Set(building.cells.map(c=>key(c.x,c.y,c.z)));
 for(const c of floor)if(!solids.has(key(c.x,1,c.z))&&!solids.has(key(c.x,2,c.z))&&(cell(x+c.x,y+1,z+c.z)!==air||cell(x+c.x,y+2,z+c.z)!==air))return deny('interior-obstruction');
 const routes=[];
 for(const e of building.entrances){let last=y;const route=[];for(let d=0;d<=8;d++){
  const xx=x+e.x+Math.sign(e.x)*d,zz=z+e.z+Math.sign(e.z)*d,p=w.surface(xx,zz),h=d===0?y:Math.max(p.height,last-1);
  if(protectedAt(xx,zz)||p.biome!==biome||Math.abs(h-last)>1||!solid(w.cell(xx,p.height,zz)))return deny('approach-terrain');
  if(d)for(let q=p.height+1;q<=h;q++)if(!put(xx,q,zz,floor[0].material))return deny('approach-obstruction');
  if(!solid(cell(xx,h,zz))||cell(xx,h+1,zz)!==air||cell(xx,h+2,zz)!==air)return deny('approach-clearance');route.push({x:xx,y:h+1,z:zz});last=h;if(d>=2&&h===p.height)break;
 }const end=route.at(-1);if(end.y!==w.surface(end.x,end.z).height+1)return deny('approach-length');routes.push(route);}
 // Connectivity from exact grounded support feet, not from all authored floors.
 const connected=new Set(),queue=[],steps=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 for(const c of m.values()){const h=w.surface(c.x,c.z).height;if(c.y===h+1&&solid(w.cell(c.x,h,c.z))){const k=key(c.x,c.y,c.z);connected.add(k);queue.push([c.x,c.y,c.z]);}}
 for(let i=0;i<queue.length;i++){const p=queue[i];for(const d of steps){const q=p.map((v,j)=>v+d[j]),k=key(...q);if(m.has(k)&&!connected.has(k)){connected.add(k);queue.push(q);}}}
 if(connected.size!==m.size)return deny('disconnected-geometry');
 const safe=new Set(floor.filter(c=>cell(x+c.x,y+1,z+c.z)===air&&cell(x+c.x,y+2,z+c.z)===air).map(c=>key(c.x,1,c.z))),reachable=new Set(),walk=[];
 const e=building.entrances[0],start=key(e.x,1,e.z);if(!safe.has(start))return deny('entrance');
 reachable.add(start);walk.push([e.x,1,e.z]);for(let i=0;i<walk.length;i++){const [u,v,w]=walk[i];for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=[u+dx,v,w+dz],k=key(...p);if(safe.has(k)&&!reachable.has(k)){reachable.add(k);walk.push(p);}}}
 if(reachable.size!==safe.size||!building.entrances.every(e=>reachable.has(key(e.x,e.y,e.z))))return deny('interior-connectivity');
 for(const s of building.stations){const a=s.approach,f=s.fixture;if(!reachable.has(key(a.x,a.y,a.z))||!solids.has(key(f.x,f.y,f.z))||Math.abs(a.x-f.x)+Math.abs(a.y-f.y)+Math.abs(a.z-f.z)!==1)return deny('station-access');}
 return {reason:'review-only',plan:{building:building.id,biome,x,y,z,rotation,cells:[...m.values()],supportColumns:[...support],preserved,floorCount:floor.length,routes,connected:connected.size,reachable:reachable.size,stations:building.stations.length,originalAccepted:false,placementAuthorized:false}};
}
