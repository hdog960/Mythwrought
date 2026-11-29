import {DIMENSION} from './provider.mjs';
// First pair reservation request, no generated rod write or claim store.
export function planFirstPair({state,request,world,observe}={}){
 const deny=reason=>({ok:false,reason});
 const validId=s=>typeof s==='string'&&/^[A-Za-z0-9:_-]{1,100}$/.test(s);
 const p=state?.player,rod=request?.rod;
 if(!p||!rod||p.dimension!=='main'||rod.dimension!=='main'||![p.x,p.y,p.z,rod.x,rod.y,rod.z].every(Number.isSafeInteger)||Math.abs(p.x-rod.x)+Math.abs(p.y-rod.y)+Math.abs(p.z-rod.z)>4||!Number.isSafeInteger(state.revision)||state.revision<0||request.expectedRevision!==state.revision||!validId(request.id)||state.pending||typeof observe!=='function')return deny('invalid-source');
 const a=observe(rod);
 if(!a||a.revision!==state.revision||a.loaded!==true||a.rod!==true||a.pairId!==null||a.firstPairEligible!==true)return deny('not-unpaired-authorized');
 let site;try{site=world.arrival();}catch{return deny('no-arrival');}
 if(!site||site.dimension!==DIMENSION||site.rod?.dimension!==DIMENSION)return deny('invalid-arrival');
 const b=observe(site.rod);
 if(!b||b.revision!==state.revision||b.loaded!==true||b.unedited!==true||b.placementSafe!==true||b.pairId!==null)return deny('target-not-reservable');
 return Object.freeze({ok:true,command:Object.freeze({type:'reserve-first-dimensional-pair',expectedRevision:state.revision,id:request.id,source:Object.freeze({...rod}),counterpart:site.rod,arrival:Object.freeze({dimension:DIMENSION,x:Math.floor(site.x),y:site.feet,z:Math.floor(site.z)})})});
}
