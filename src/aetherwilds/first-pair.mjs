import {DIMENSION,BOUNDS} from './provider.mjs';
// First pair reservation request, no generated rod write or claim store.
export function planFirstPair({state,request,world,observe}={}){
 const deny=reason=>({ok:false,reason});
 const validId=s=>typeof s==='string'&&/^[A-Za-z0-9:_-]{1,100}$/.test(s);
 const bounded=q=>q&&[q.x,q.y,q.z].every(Number.isSafeInteger)&&Math.abs(q.x)<2**30&&Math.abs(q.z)<2**30&&q.y>=BOUNDS.minY&&q.y<=BOUNDS.maxY-2;
 const p=state?.player,rod=request?.rod;
 if(!bounded(p)||!bounded(rod)||p.dimension!=='main'||rod.dimension!=='main'||![p.x,p.y,p.z,rod.x,rod.y,rod.z].every(Number.isSafeInteger)||Math.abs(p.x-rod.x)+Math.abs(p.y-rod.y)+Math.abs(p.z-rod.z)>4||!Number.isSafeInteger(state.revision)||state.revision<0||state.revision>=Number.MAX_SAFE_INTEGER-1||state.lastCrossingId===request.id||request.expectedRevision!==state.revision||!validId(request.id)||state.pending||typeof observe!=='function')return deny('invalid-source');
 const source=Object.freeze({dimension:'main',x:rod.x,y:rod.y,z:rod.z});
 const a=observe(source);
 if(!a||a.revision!==state.revision||a.loaded!==true||a.rod!==true||a.pairId!==null||a.firstPairEligible!==true)return deny('not-unpaired-authorized');
 let site;try{site=world.arrival();}catch{return deny('no-arrival');}
 const landing={dimension:DIMENSION,x:Math.floor(site?.x),y:site?.feet,z:Math.floor(site?.z)};
 if(!site||site.dimension!==DIMENSION||site.rod?.dimension!==DIMENSION||!bounded(landing)||!bounded(site.rod)||Math.abs(landing.x-site.rod.x)+Math.abs(landing.y-site.rod.y)+Math.abs(landing.z-site.rod.z)!==1)return deny('invalid-arrival');
 const counterpart=Object.freeze({dimension:DIMENSION,x:site.rod.x,y:site.rod.y,z:site.rod.z});
 const b=observe(counterpart);
 if(!b||b.revision!==state.revision||b.loaded!==true||b.unedited!==true||b.placementSafe!==true||b.pairId!==null)return deny('target-not-reservable');
 return Object.freeze({ok:true,command:Object.freeze({type:'reserve-first-dimensional-pair',expectedRevision:state.revision,id:request.id,source,counterpart,arrival:Object.freeze(landing)})});
}
