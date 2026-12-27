// FD7 physical expedition shelter observations, not a construction, healing, respawn or storage engine.
export function campSites(base,furnished){
 const view=furnished.view(),sites=[];
 for(const q of base.rooms){
  if(!["gallery","sanctuary","guardroom","hub","workshop"].includes(q.role))continue;
  let chosen=null;
  // A suggested site, never a reservation or mandatory building exclusion.
  for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]]){
   for(let u=3;u<=q.half-3&&!chosen;u++)for(let v=3;v<=q.half-3&&!chosen;v++){
    const x=q.x+sx*u,z=q.z+sz*v,y=q.y+1,free=[];
    for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)for(let dy=0;dy<=3;dy++)free.push([x+dx,y+dy,z+dz]);
    const support=Array.from({length:9},(_,i)=>[x+i%3-1,y-1,z+Math.floor(i/3)-1]);
    const approach=[[x-2*sx,y,z],[x-2*sx,y+1,z],[x-sx,y,z],[x-sx,y+1,z]];
    if(free.every(p=>view.cell(...p)===2&&view.edit(...p,"place")==="delegate")&&support.every(p=>view.cell(...p)===1)&&approach.every(p=>view.cell(...p)===2)){
     const roof=Array.from({length:9},(_,i)=>[x+i%3-1,y+3,z+Math.floor(i/3)-1]),posts=[[x+sx,y,z-1],[x+sx,y,z+1],[x+sx,y+1,z-1],[x+sx,y+1,z+1],[x+sx,y+2,z-1],[x+sx,y+2,z+1]],rest=[[x,y,z],[x,y+1,z],[x,y+2,z]];
     const freeze=a=>Object.freeze(a.map(p=>Object.freeze(p)));
     chosen=Object.freeze({id:`camp:${q.id}`,roomId:q.id,center:Object.freeze([x,y,z]),roof:freeze(roof),posts:freeze(posts),support:freeze(support),approach:freeze(approach),rest:freeze(rest)});
    }
   }
   if(chosen)break;
  }
  if(chosen)sites.push(chosen);
 }return Object.freeze(sites);
}

export function assessCamp(site,readCell){
 if(!site||typeof readCell!=="function")throw Error("invalid camp observation");
 // Conservative existing full cubes; unknown/shaped materials require owner qualification.
 const solid=id=>[3,4,8].includes(id),all=([...site.support,...site.roof,...site.posts,...site.approach,...site.rest]).map(p=>[p,readCell(...p)]);
 if(all.some(([,id])=>id!==0&&!solid(id)))return Object.freeze({status:"unknown",sheltered:false});
 const every=(cells,predicate)=>cells.every(p=>predicate(readCell(...p)));
 if(!every(site.support,solid))return Object.freeze({status:"unsupported",sheltered:false});
 if(!every([...site.approach,...site.rest],id=>id===0))return Object.freeze({status:"obstructed",sheltered:false});
 const sheltered=every([...site.roof,...site.posts],solid);
 return Object.freeze({status:sheltered?"sheltered":"unfinished",sheltered});
}
