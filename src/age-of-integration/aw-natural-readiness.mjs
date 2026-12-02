// S91 read-only natural-source readiness. Never issues an owner command.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const point=p=>p&&[p.x,p.y,p.z].every(Number.isSafeInteger)&&Math.abs(p.x)<2**30-8&&Math.abs(p.z)<2**30-8&&p.y>=-209&&p.y<=250;
export function inspectNaturalAWSource(world,{source,point:at,seed,sourceCommit,proposals}={}){
 if(world?.metadata?.dimension!=='aetherwilds_v1'||world.metadata.seed!==seed||world.metadata.compositionRevision!==11||world.metadata.expandedMorphology!==true||!point(at)||!/^aw:[a-z0-9-]+$/.test(source??'')||!/^[a-f0-9]{40}$/.test(sourceCommit??'')||!Array.isArray(proposals))return null;
 const d=proposals.find(d=>d.source===source);if(!d)return null;
 const first=world.cell(at.x,at.y,at.z),p=world.surface(at.x,at.z);if(first!==source)return null;
 if(world.cell(at.x,at.y,at.z)!==first||!same(p,world.surface(at.x,at.z)))return null;
 return Object.freeze({kind:'natural-source-readback-only',source,item:d.item,method:d.method,seed,sourceCommit,point:Object.freeze({...at}),biome:p.biome,material:first,surfaceHeight:p.height,maturityVerified:false,canonicalAuthority:false,eligibleToSettle:false});
}
export function inspectAWArrival(world){
 if(world?.metadata?.dimension!=='aetherwilds_v1'||world.metadata.compositionRevision!==11)return null;
 const a=world.arrival(),x=Math.floor(a.x),z=Math.floor(a.z),y=a.feet;
 if(!point({x,y,z})||a.rod?.dimension!=='aetherwilds_v1'||!point(a.rod)||a.rod.x!==x+1||a.rod.y!==y||a.rod.z!==z)return null;
 const cells=[];for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,zz=z+dz,p=world.surface(xx,zz),fy=p.height+1,material=[world.cell(xx,fy-1,zz),world.cell(xx,fy,zz),world.cell(xx,fy+1,zz)];if(p.biome!=='verdant-highlands'||Math.abs(fy-y)>1||material[0]==='aw:air'||material[1]!=='aw:air'||material[2]!=='aw:air')return null;cells.push({x:xx,y:fy,z:zz,material});}
 if(world.cell(a.rod.x,a.rod.y,a.rod.z)!=='aw:air')return null;
 return Object.freeze({kind:'natural-landing-readback-only',arrival:a,cells:Object.freeze(cells),rodSiteEmpty:true,placedRod:false,ownerApproved:false,crossingReady:false});
}
